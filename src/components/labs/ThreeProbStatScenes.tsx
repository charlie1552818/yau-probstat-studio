import { useCallback, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import type * as ThreeNS from 'three';
import {
  ThreeViewport,
  addCoordinateAxes3D,
  buildParametricSurface,
  makeSpriteLabel,
  viridisRgb01,
} from './ThreeViewport';
import type { ThreeModule } from './ThreeViewport';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '∞';
  return (Math.abs(v) < 1e-9 ? 0 : v).toFixed(digits);
}

/* ============================================================================
 * Pure Mathematical Helpers (Normal / Student-t / PRNG / 3x3 Linear Algebra)
 * ========================================================================== */

/** Standard normal quantile Phi^{-1}(p) via Acklam rational approximation. */
function normInv(pRaw: number): number {
  const p = clamp(pRaw, 1e-9, 1 - 1e-9);
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/** Log-Gamma via Lanczos approximation (g = 7). */
function logGamma(z: number): number {
  const coeffs = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm = z - 1;
  let x = coeffs[0];
  for (let i = 1; i < coeffs.length; i += 1) {
    x += coeffs[i] / (zm + i);
  }
  const t = zm + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Continued fraction for regularized incomplete beta I_x(a, b). */
function betaCf(x: number, a: number, b: number): number {
  const fpMin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 120; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-11) break;
  }
  return h;
}

function regBetaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaCf(x, a, b)) / a;
  }
  return 1 - (bt * betaCf(1 - x, b, a)) / b;
}

function studentTCdf(x: number, nu: number): number {
  const w = nu / (nu + x * x);
  const ib = regBetaInc(w, 0.5 * nu, 0.5);
  return x >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

function studentTInv(uRaw: number, nu: number): number {
  const u = clamp(uRaw, 1e-5, 1 - 1e-5);
  if (u === 0.5) return 0;
  if (u < 0.5) return -studentTInv(1 - u, nu);
  let lo = 0;
  let hi = 2;
  for (let i = 0; i < 28; i += 1) {
    if (studentTCdf(hi, nu) >= u) break;
    hi *= 2;
  }
  for (let iter = 0; iter < 44; iter += 1) {
    const mid = 0.5 * (lo + hi);
    if (studentTCdf(mid, nu) < u) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/** Deterministic Mulberry32 PRNG for reproducible MCMC & Kalman samples. */
function makeMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNormalSampler(seed: number): () => number {
  const rand = makeMulberry32(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const out = spare;
      spare = null;
      return out;
    }
    const u1 = Math.max(1e-12, rand());
    const u2 = rand();
    const r = Math.sqrt(-2 * Math.log(u1));
    const th = 2 * Math.PI * u2;
    spare = r * Math.sin(th);
    return r * Math.cos(th);
  };
}

type Mat3 = [number, number, number, number, number, number, number, number, number];
type Vec3 = [number, number, number];

function mat3Mul(A: Mat3, B: Mat3): Mat3 {
  const C: Mat3 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      C[r * 3 + c] =
        A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
    }
  }
  return C;
}

function mat3T(A: Mat3): Mat3 {
  return [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
}

function mat3Add(A: Mat3, B: Mat3): Mat3 {
  return [
    A[0] + B[0], A[1] + B[1], A[2] + B[2],
    A[3] + B[3], A[4] + B[4], A[5] + B[5],
    A[6] + B[6], A[7] + B[7], A[8] + B[8],
  ];
}

function mat3Sub(A: Mat3, B: Mat3): Mat3 {
  return [
    A[0] - B[0], A[1] - B[1], A[2] - B[2],
    A[3] - B[3], A[4] - B[4], A[5] - B[5],
    A[6] - B[6], A[7] - B[7], A[8] - B[8],
  ];
}

function mat3Inv(A: Mat3): Mat3 {
  const a00 = A[0], a01 = A[1], a02 = A[2];
  const a10 = A[3], a11 = A[4], a12 = A[5];
  const a20 = A[6], a21 = A[7], a22 = A[8];
  const c00 = a11 * a22 - a12 * a21;
  const c01 = -(a10 * a22 - a12 * a20);
  const c02 = a10 * a21 - a11 * a20;
  const c10 = -(a01 * a22 - a02 * a21);
  const c11 = a00 * a22 - a02 * a20;
  const c12 = -(a00 * a21 - a01 * a20);
  const c20 = a01 * a12 - a02 * a11;
  const c21 = -(a00 * a12 - a02 * a10);
  const c22 = a00 * a11 - a01 * a10;
  const det = a00 * c00 + a01 * c01 + a02 * c02;
  const invDet = Math.abs(det) > 1e-12 ? 1 / det : 1;
  return [
    c00 * invDet, c10 * invDet, c20 * invDet,
    c01 * invDet, c11 * invDet, c21 * invDet,
    c02 * invDet, c12 * invDet, c22 * invDet,
  ];
}

function mat3MulVec(A: Mat3, v: Vec3): Vec3 {
  return [
    A[0] * v[0] + A[1] * v[1] + A[2] * v[2],
    A[3] * v[0] + A[4] * v[1] + A[5] * v[2],
    A[6] * v[0] + A[7] * v[1] + A[8] * v[2],
  ];
}

/** Lower-triangular Cholesky factor L of symmetric positive-definite 3x3 matrix P = L L^T. */
function mat3Cholesky(P: Mat3): Mat3 {
  const l00 = Math.sqrt(Math.max(1e-6, P[0]));
  const l10 = P[3] / l00;
  const l20 = P[6] / l00;
  const l11 = Math.sqrt(Math.max(1e-6, P[4] - l10 * l10));
  const l21 = (P[7] - l20 * l10) / l11;
  const l22 = Math.sqrt(Math.max(1e-6, P[8] - l20 * l20 - l21 * l21));
  return [l00, 0, 0, l10, l11, 0, l20, l21, l22];
}

/** Helper to draw clean gridlines directly over a 3D height surface. */
function addSurfaceGridLines(
  THREE: ThreeModule,
  parent: ThreeNS.Object3D,
  uSteps: number,
  vSteps: number,
  stride: number,
  evalPos: (u: number, v: number) => ThreeNS.Vector3,
  color: number,
  opacity: number,
): void {
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  for (let iu = 0; iu <= uSteps; iu += stride) {
    const u = iu / uSteps;
    const pts: ThreeNS.Vector3[] = [];
    for (let iv = 0; iv <= vSteps; iv += 1) {
      pts.push(evalPos(u, iv / vSteps));
    }
    parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  }
  for (let iv = 0; iv <= vSteps; iv += stride) {
    const v = iv / vSteps;
    const pts: ThreeNS.Vector3[] = [];
    for (let iu = 0; iu <= uSteps; iu += 1) {
      pts.push(evalPos(iu / uSteps, v));
    }
    parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  }
}

/* ============================================================================
 * 1. ps-copula-tail — 3D Bivariate Copula Density Surface c(u, v) on [0, 1]^2
 * ========================================================================== */
type CopulaFamily = 'gaussian' | 'student-t' | 'clayton';

function Copula3DScene() {
  const [family, setFamily] = useState<CopulaFamily>('student-t');
  const [tau, setTau] = useState(0.55);
  const [nu, setNu] = useState(2.5);

  const rho = Math.sin((Math.PI * 0.5) * tau);
  const claytonTheta = (2 * tau) / Math.max(0.05, 1 - tau);

  const { lambdaL, lambdaU } = useMemo(() => {
    if (family === 'gaussian') return { lambdaL: 0, lambdaU: 0 };
    if (family === 'clayton') {
      return { lambdaL: Math.pow(2, -1 / claytonTheta), lambdaU: 0 };
    }
    const arg = -Math.sqrt(((nu + 1) * (1 - rho)) / Math.max(1e-6, 1 + rho));
    const tail = 2 * studentTCdf(arg, nu + 1);
    return { lambdaL: tail, lambdaU: tail };
  }, [family, rho, nu, claytonTheta]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const steps = 54;
      const uMin = 0.014;
      const uMax = 0.986;
      const span = 3.3;
      const halfSpan = span * 0.5;
      const densityCap = 42;
      const logScale = 0.42;
      const maxVisualH = 2.6;

      // Precompute 1D quantiles along grid so Student-t rebuild stays instant
      const qArr = new Float64Array(steps + 1);
      for (let i = 0; i <= steps; i += 1) {
        const u = uMin + (i / steps) * (uMax - uMin);
        if (family === 'gaussian') qArr[i] = normInv(u);
        else if (family === 'student-t') qArr[i] = studentTInv(u, nu);
        else qArr[i] = u;
      }

      const tPrefactor =
        family === 'student-t'
          ? Math.exp(
              logGamma(0.5 * (nu + 2)) +
                logGamma(0.5 * nu) -
                2 * logGamma(0.5 * (nu + 1)),
            ) / Math.sqrt(Math.max(1e-6, 1 - rho * rho))
          : 1;

      const evalDensityIdx = (iu: number, iv: number): number => {
        if (family === 'gaussian') {
          const x = qArr[iu];
          const y = qArr[iv];
          const denom = Math.max(1e-5, 1 - rho * rho);
          const expo = -(rho * rho * (x * x + y * y) - 2 * rho * x * y) / (2 * denom);
          return Math.exp(clamp(expo, -40, 10)) / Math.sqrt(denom);
        }
        if (family === 'student-t') {
          const x = qArr[iu];
          const y = qArr[iv];
          const denom = Math.max(1e-5, 1 - rho * rho);
          const quad = (x * x - 2 * rho * x * y + y * y) / (nu * denom);
          const numLog =
            0.5 * (nu + 1) * (Math.log(1 + (x * x) / nu) + Math.log(1 + (y * y) / nu));
          const denLog = 0.5 * (nu + 2) * Math.log(1 + quad);
          return tPrefactor * Math.exp(clamp(numLog - denLog, -40, 10));
        }
        const u = qArr[iu];
        const v = qArr[iv];
        const th = claytonTheta;
        const base = Math.pow(u, -th) + Math.pow(v, -th) - 1;
        if (base <= 0) return densityCap;
        const logVal =
          Math.log(1 + th) -
          (1 + th) * (Math.log(u) + Math.log(v)) -
          (2 + 1 / th) * Math.log(base);
        return Math.exp(clamp(logVal, -40, 10));
      };

      const densityToY = (c: number): number => {
        const cc = clamp(c, 0, densityCap);
        return (
          maxVisualH *
          (Math.log(1 + logScale * cc) / Math.log(1 + logScale * densityCap))
        );
      };

      const evalSurfacePt = (u01: number, v01: number) => {
        const iu = Math.round(u01 * steps);
        const iv = Math.round(v01 * steps);
        const c = evalDensityIdx(iu, iv);
        const y = densityToY(c);
        const x = (u01 - 0.5) * span;
        const z = (v01 - 0.5) * span;
        const colorT = clamp(y / maxVisualH, 0, 1);
        const [r, g, b] = viridisRgb01(colorT);
        return { x, y, z, r, g, b };
      };

      const surfGeo = buildParametricSurface(THREE, steps, steps, evalSurfacePt);
      const surfMat = new THREE.MeshPhongMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        shininess: 55,
        specular: 0x333333,
      });
      scene.add(new THREE.Mesh(surfGeo, surfMat));

      // Crisp wireframe contour grid on surface
      addSurfaceGridLines(
        THREE,
        scene,
        steps,
        steps,
        6,
        (u01, v01) => {
          const p = evalSurfacePt(u01, v01);
          return new THREE.Vector3(p.x, p.y + 0.012, p.z);
        },
        0x1d2636,
        0.26,
      );

      // Base [0,1]^2 unit square floor & reference grid
      const baseGrid = new THREE.GridHelper(span, 10, 0x8f8878, 0xc9c0ae);
      baseGrid.position.y = -0.01;
      scene.add(baseGrid);

      // Independence reference plane frame at c(u, v) = 1
      const yIndep = densityToY(1.0);
      const framePts = [
        new THREE.Vector3(-halfSpan, yIndep, -halfSpan),
        new THREE.Vector3(halfSpan, yIndep, -halfSpan),
        new THREE.Vector3(halfSpan, yIndep, halfSpan),
        new THREE.Vector3(-halfSpan, yIndep, halfSpan),
        new THREE.Vector3(-halfSpan, yIndep, -halfSpan),
      ];
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(framePts),
          new THREE.LineBasicMaterial({ color: 0x265c8f, transparent: true, opacity: 0.55 }),
        ),
      );
      const indepLbl = makeSpriteLabel(THREE, '独立参考面 c=1', '#1B4974', 0.36);
      indepLbl.position.set(-halfSpan - 0.55, yIndep + 0.14, halfSpan);
      scene.add(indepLbl);

      // Labeled axes starting from corner (u=0, v=0)
      const origin = new THREE.Vector3(-halfSpan, 0, -halfSpan);
      const uArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, span + 0.35, 0xb84a27, 0.16, 0.08);
      const vArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), origin, span + 0.35, 0x265c8f, 0.16, 0.08);
      const cArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), origin, maxVisualH + 0.4, 0x2e6f40, 0.16, 0.08);
      scene.add(uArrow, vArrow, cArrow);

      const uLbl = makeSpriteLabel(THREE, 'u ∈ [0,1]', '#9B3628', 0.42);
      uLbl.position.set(halfSpan + 0.52, 0.1, -halfSpan);
      const vLbl = makeSpriteLabel(THREE, 'v ∈ [0,1]', '#1B4974', 0.42);
      vLbl.position.set(-halfSpan, 0.1, halfSpan + 0.52);
      const cLbl = makeSpriteLabel(THREE, 'c(u, v)', '#225A34', 0.42);
      cLbl.position.set(-halfSpan, maxVisualH + 0.65, -halfSpan);
      scene.add(uLbl, vLbl, cLbl);

      // Lower-tail (0,0) and upper-tail (1,1) corner markers & animated highlight rings
      const yLower = densityToY(evalDensityIdx(0, 0));
      const yUpper = densityToY(evalDensityIdx(steps, steps));

      const lowerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.025, 10, 48),
        new THREE.MeshBasicMaterial({
          color: lambdaL > 0.001 ? 0xc0392b : 0x7a766c,
          transparent: true,
          opacity: lambdaL > 0.001 ? 0.9 : 0.38,
        }),
      );
      lowerRing.rotation.x = Math.PI / 2;
      lowerRing.position.set(-halfSpan, Math.max(0.12, yLower), -halfSpan);
      scene.add(lowerRing);

      const upperRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.025, 10, 48),
        new THREE.MeshBasicMaterial({
          color: lambdaU > 0.001 ? 0xc0392b : 0x7a766c,
          transparent: true,
          opacity: lambdaU > 0.001 ? 0.9 : 0.38,
        }),
      );
      upperRing.rotation.x = Math.PI / 2;
      upperRing.position.set(halfSpan, Math.max(0.12, yUpper), halfSpan);
      scene.add(upperRing);

      const lowLbl = makeSpriteLabel(
        THREE,
        `(0,0) λ_L=${fmt(lambdaL, 2)}`,
        lambdaL > 0.001 ? '#A93226' : '#524F48',
        0.4,
      );
      lowLbl.position.set(-halfSpan - 0.15, Math.max(0.45, yLower + 0.36), -halfSpan - 0.2);
      scene.add(lowLbl);

      const upLbl = makeSpriteLabel(
        THREE,
        `(1,1) λ_U=${fmt(lambdaU, 2)}`,
        lambdaU > 0.001 ? '#A93226' : '#524F48',
        0.4,
      );
      upLbl.position.set(halfSpan + 0.15, Math.max(0.45, yUpper + 0.36), halfSpan + 0.2);
      scene.add(upLbl);

      return {
        onFrame: (elapsed: number) => {
          const pulse = 1 + 0.16 * Math.sin(elapsed * 3.1);
          if (lambdaL > 0.001) {
            lowerRing.scale.set(pulse, pulse, 1);
          }
          if (lambdaU > 0.001) {
            upperRing.scale.set(pulse, pulse, 1);
          }
        },
      };
    },
    [family, nu, rho, claytonTheta, lambdaL, lambdaU],
  );

  const familyTitle =
    family === 'gaussian'
      ? 'Gaussian 高斯 Copula'
      : family === 'student-t'
        ? `Student-t (ν=${fmt(nu, 1)}) Copula`
        : `Clayton (θ=${fmt(claytonTheta, 2)}) Copula`;

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`copula-${family}-${tau.toFixed(2)}-${nu.toFixed(1)}`}
        height={360}
        cameraPos={[4.1, 3.3, 4.4]}
        cameraTarget={[0, 0.85, 0]}
        backdrop="paper"
        badge={`3D ${familyTitle} · τ = ${fmt(tau, 2)} · λ_L = ${fmt(lambdaL, 3)} · λ_U = ${fmt(lambdaU, 3)}`}
        ariaLabel="3D 二元 Copula 联合密度曲面与上下尾部相依尖峰交互模型"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row" role="group" aria-label="切换 Copula 族">
          <button
            type="button"
            className={family === 'gaussian' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setFamily('gaussian')}
          >
            Gaussian Copula · 上下尾相依为 0
          </button>
          <button
            type="button"
            className={family === 'student-t' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setFamily('student-t')}
          >
            Student-t Copula · 对称双尾尖峰
          </button>
          <button
            type="button"
            className={family === 'clayton' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setFamily('clayton')}
          >
            Clayton Copula · 下尾非对称尖峰
          </button>
        </div>
        <label className="three-slider">
          <span>
            Kendall 秩相关 τ = <strong>{fmt(tau, 2)}</strong>
          </span>
          <input
            type="range"
            min={0.15}
            max={0.78}
            step={0.01}
            value={tau}
            onChange={(e) => setTau(parseFloat(e.target.value))}
          />
        </label>
        {family === 'student-t' && (
          <label className="three-slider">
            <span>
              自由度 ν = <strong>{fmt(nu, 1)}</strong>
            </span>
            <input
              type="range"
              min={1.5}
              max={12}
              step={0.5}
              value={nu}
              onChange={(e) => setNu(parseFloat(e.target.value))}
            />
          </label>
        )}
        <span className="three-metric num">
          {family === 'clayton'
            ? `θ = ${fmt(claytonTheta, 2)} · λ_L = ${fmt(lambdaL, 3)} · λ_U = 0.000`
            : `ρ = ${fmt(rho, 3)} · λ_L = ${fmt(lambdaL, 3)} · λ_U = ${fmt(lambdaU, 3)}`}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ps-mcmc-metropolis — 3D Bimodal Posterior Landscape + Animated 3D RWMH
 * ========================================================================== */
interface McmcStepRecord {
  t1: number;
  t2: number;
  prop1: number;
  prop2: number;
  accepted: boolean;
  mode: 0 | 1;
}

function McmcMetropolis3DScene() {
  const [stepSigma, setStepSigma] = useState(0.8);
  const [peakSep, setPeakSep] = useState(1.9);

  const m1x = -0.5 * peakSep;
  const m1z = -0.32 * peakSep;
  const m2x = 0.5 * peakSep;
  const m2z = 0.32 * peakSep;
  const s1 = 0.36;
  const s2 = 0.42;

  const evalTarget = useCallback(
    (t1: number, t2: number): number => {
      const d1 =
        ((t1 - m1x) * (t1 - m1x)) / (2 * s1 * s1) +
        ((t2 - m1z) * (t2 - m1z)) / (2 * s2 * s2);
      const d2 =
        ((t1 - m2x) * (t1 - m2x)) / (2 * s1 * s1) +
        ((t2 - m2z) * (t2 - m2z)) / (2 * s2 * s2);
      return 0.5 * Math.exp(-d1) + 0.5 * Math.exp(-d2);
    },
    [m1x, m1z, m2x, m2z],
  );

  // Run deterministic 2D Random-Walk Metropolis-Hastings chain
  const chainData = useMemo(() => {
    const N = 520;
    const randN = makeNormalSampler(20260419);
    const randU = makeMulberry32(9917321);
    const steps: McmcStepRecord[] = [];
    let cur1 = m1x;
    let cur2 = m1z;
    let curPi = evalTarget(cur1, cur2);
    let accepts = 0;
    let mode0Cnt = 0;
    let switches = 0;
    let prevMode: 0 | 1 = 0;

    for (let i = 0; i < N; i += 1) {
      const prop1 = cur1 + stepSigma * randN();
      const prop2 = cur2 + stepSigma * randN();
      const propPi = evalTarget(prop1, prop2);
      const alpha = curPi > 1e-18 ? Math.min(1, propPi / curPi) : 1;
      const accepted = randU() < alpha;
      if (accepted) {
        cur1 = prop1;
        cur2 = prop2;
        curPi = propPi;
        accepts += 1;
      }
      const dist1 = Math.hypot(cur1 - m1x, cur2 - m1z);
      const dist2 = Math.hypot(cur1 - m2x, cur2 - m2z);
      const mode: 0 | 1 = dist1 <= dist2 ? 0 : 1;
      if (mode === 0) mode0Cnt += 1;
      if (i > 0 && mode !== prevMode) switches += 1;
      prevMode = mode;
      steps.push({ t1: cur1, t2: cur2, prop1, prop2, accepted, mode });
    }
    return {
      steps,
      accRate: (accepts / N) * 100,
      mode0Pct: (mode0Cnt / N) * 100,
      mode1Pct: ((N - mode0Cnt) / N) * 100,
      switches,
    };
  }, [stepSigma, evalTarget, m1x, m1z, m2x, m2z]);

  const regimeLabel =
    chainData.switches <= 2 && chainData.accRate > 55
      ? '步长过小 · 滞留单峰'
      : chainData.accRate < 16
        ? '步长过大 · 频繁拒绝'
        : chainData.switches >= 6 && chainData.mode0Pct > 25 && chainData.mode0Pct < 75
          ? '步长均衡 · 跨峰混合良好'
          : '跨峰跳跃偏慢';

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const bound = 2.6;
      const scaleXZ = 1.05;
      const heightScale = 3.2;

      const toWorld = (t1: number, t2: number, lift = 0): ThreeNS.Vector3 => {
        const y = evalTarget(t1, t2) * heightScale + lift;
        return new THREE.Vector3(
          clamp(t1, -bound * 1.15, bound * 1.15) * scaleXZ,
          y,
          clamp(t2, -bound * 1.15, bound * 1.15) * scaleXZ,
        );
      };

      // Smooth bimodal posterior density surface
      const surfGeo = buildParametricSurface(THREE, 56, 56, (u, v) => {
        const t1 = (u * 2 - 1) * bound;
        const t2 = (v * 2 - 1) * bound;
        const piVal = evalTarget(t1, t2);
        const y = piVal * heightScale;
        const [r, g, b] = viridisRgb01(clamp(piVal / 0.52, 0, 1));
        return { x: t1 * scaleXZ, y, z: t2 * scaleXZ, r, g, b };
      });
      const surfMat = new THREE.MeshPhongMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.74,
        shininess: 65,
      });
      scene.add(new THREE.Mesh(surfGeo, surfMat));

      // Subtle luminous contour wireframe over posterior surface
      addSurfaceGridLines(
        THREE,
        scene,
        48,
        48,
        8,
        (u, v) => {
          const t1 = (u * 2 - 1) * bound;
          const t2 = (v * 2 - 1) * bound;
          return new THREE.Vector3(t1 * scaleXZ, evalTarget(t1, t2) * heightScale + 0.012, t2 * scaleXZ);
        },
        0x9ec5fe,
        0.18,
      );

      // Floor grid & labeled axes
      const floorGrid = new THREE.GridHelper(bound * 2 * scaleXZ, 10, 0x3b4d6b, 0x1e293d);
      floorGrid.position.y = -0.02;
      scene.add(floorGrid);
      addCoordinateAxes3D(THREE, scene, 2.55, ['θ₁', 'π(θ)', 'θ₂'], true);

      // Mode center markers
      const m1Lbl = makeSpriteLabel(THREE, '峰 1', '#FFD275', 0.38);
      m1Lbl.position.copy(toWorld(m1x, m1z, 0.36));
      const m2Lbl = makeSpriteLabel(THREE, '峰 2', '#7CE6B0', 0.38);
      m2Lbl.position.copy(toWorld(m2x, m2z, 0.36));
      scene.add(m1Lbl, m2Lbl);

      // Build trailing chain polyline geometry for all steps
      const chainSteps = chainData.steps;
      const trailPositions = new Float32Array(chainSteps.length * 3);
      const trailColors = new Float32Array(chainSteps.length * 3);
      for (let i = 0; i < chainSteps.length; i += 1) {
        const s = chainSteps[i];
        const pt = toWorld(s.t1, s.t2, 0.055);
        trailPositions[i * 3] = pt.x;
        trailPositions[i * 3 + 1] = pt.y;
        trailPositions[i * 3 + 2] = pt.z;
        if (s.mode === 0) {
          trailColors[i * 3] = 1.0;
          trailColors[i * 3 + 1] = 0.78;
          trailColors[i * 3 + 2] = 0.3;
        } else {
          trailColors[i * 3] = 0.36;
          trailColors[i * 3 + 1] = 0.92;
          trailColors[i * 3 + 2] = 0.64;
        }
      }
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
      trailGeo.setDrawRange(0, 2);
      const trailLine = new THREE.Line(
        trailGeo,
        new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }),
      );
      scene.add(trailLine);

      // Sampled point cloud breadcrumbs
      const cloudGeo = new THREE.BufferGeometry();
      cloudGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      cloudGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
      cloudGeo.setDrawRange(0, 1);
      const cloudPts = new THREE.Points(
        cloudGeo,
        new THREE.PointsMaterial({ size: 0.08, vertexColors: true, transparent: true, opacity: 0.85 }),
      );
      scene.add(cloudPts);

      // Active glowing walker particle + halo
      const walker = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x52e08e,
        transparent: true,
        opacity: 0.48,
      });
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), haloMat);
      scene.add(walker, halo);

      // Proposal jump segment (shows where MH proposed next)
      const propArr = new Float32Array(6);
      const propGeo = new THREE.BufferGeometry();
      propGeo.setAttribute('position', new THREE.BufferAttribute(propArr, 3));
      const propMat = new THREE.LineBasicMaterial({ color: 0xff7070, transparent: true, opacity: 0.85 });
      const propLine = new THREE.Line(propGeo, propMat);
      scene.add(propLine);

      return {
        onFrame: (elapsed: number) => {
          const stepsPerSec = 14;
          const total = chainSteps.length;
          const floatIdx = (elapsed * stepsPerSec) % total;
          const idx = Math.floor(floatIdx);
          const frac = floatIdx - idx;
          const cur = chainSteps[idx];
          const prev = chainSteps[Math.max(0, idx - 1)];

          // Show progressive trail (sliding window of up to 180 steps)
          const windowStart = Math.max(0, idx - 180);
          trailGeo.setDrawRange(windowStart, Math.max(2, idx - windowStart + 1));
          cloudGeo.setDrawRange(0, idx + 1);

          // Smooth hop between prev and cur
          const p0 = toWorld(prev.t1, prev.t2, 0.08);
          const p1 = toWorld(cur.t1, cur.t2, 0.08);
          const hopY = cur.accepted ? Math.sin(frac * Math.PI) * 0.24 : 0;
          walker.position.lerpVectors(p0, p1, frac);
          walker.position.y += hopY;
          halo.position.copy(walker.position);
          const s = cur.accepted ? 1.0 + 0.35 * Math.sin(frac * Math.PI) : 1.35 - 0.35 * frac;
          halo.scale.setScalar(s);
          haloMat.color.setHex(cur.accepted ? 0x52e08e : 0xff5f5f);

          // Draw proposal vector from current position to proposed point
          const pProp = toWorld(cur.prop1, cur.prop2, 0.08);
          const attr = propGeo.getAttribute('position') as ThreeNS.BufferAttribute;
          attr.setXYZ(0, p0.x, p0.y, p0.z);
          attr.setXYZ(1, pProp.x, pProp.y, pProp.z);
          attr.needsUpdate = true;
          propMat.color.setHex(cur.accepted ? 0x52e08e : 0xff6b6b);
        },
      };
    },
    [chainData, evalTarget, m1x, m1z, m2x, m2z],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`mcmc-${stepSigma.toFixed(2)}-${peakSep.toFixed(1)}`}
        height={360}
        cameraPos={[4.4, 3.2, 4.5]}
        cameraTarget={[0, 0.55, 0]}
        backdrop="space"
        badge={`3D 双峰后验 MCMC · 接受率 ${fmt(chainData.accRate, 1)}% · 峰1/峰2占比 ${fmt(chainData.mode0Pct, 0)}% / ${fmt(chainData.mode1Pct, 0)}% · ${regimeLabel}`}
        ariaLabel="3D 双峰高斯混合后验曲面与随机游走 Metropolis-Hastings 实时采样轨迹"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row" role="group" aria-label="快捷步长预设">
          <button
            type="button"
            className={stepSigma <= 0.2 ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStepSigma(0.14)}
          >
            过小步长 σ=0.14 · 滞留单峰
          </button>
          <button
            type="button"
            className={stepSigma > 0.5 && stepSigma < 1.2 ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStepSigma(0.84)}
          >
            均衡步长 σ=0.84 · 双峰穿梭
          </button>
          <button
            type="button"
            className={stepSigma >= 2.4 ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStepSigma(2.8)}
          >
            过大步长 σ=2.80 · 频繁拒绝
          </button>
        </div>
        <label className="three-slider">
          <span>
            提案步长 σ = <strong>{fmt(stepSigma, 2)}</strong>
          </span>
          <input
            type="range"
            min={0.08}
            max={3.2}
            step={0.04}
            value={stepSigma}
            onChange={(e) => setStepSigma(parseFloat(e.target.value))}
          />
        </label>
        <label className="three-slider">
          <span>
            双峰间距 d = <strong>{fmt(peakSep, 1)}</strong>
          </span>
          <input
            type="range"
            min={1.0}
            max={2.8}
            step={0.1}
            value={peakSep}
            onChange={(e) => setPeakSep(parseFloat(e.target.value))}
          />
        </label>
        <span className="three-metric num">
          跨峰切换 {chainData.switches} 次 · 绿闪表示接受提案，红闪表示拒绝提案
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ps-cr-mle — 3D Normal Log-Likelihood Surface l(mu, sigma) + Fisher Info
 * ========================================================================== */
function FisherMle3DScene() {
  const [sampleN, setSampleN] = useState(24);
  const [sigma0, setSigma0] = useState(1.15);
  const [showQuad, setShowQuad] = useState(true);

  const infoMu = sampleN / (sigma0 * sigma0);
  const infoSig = (2 * sampleN) / (sigma0 * sigma0);
  const chi95 = 5.9915;
  const semiMu = sigma0 * Math.sqrt(chi95 / sampleN);
  const semiSig = sigma0 * Math.sqrt(chi95 / (2 * sampleN));

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const muMin = -1.7;
      const muMax = 1.7;
      const sigMin = 0.38;
      const sigMax = 2.68;
      const spanX = 3.5;
      const spanZ = 3.5;
      const yPeak = 2.25;
      const floorDrop = 14.0;

      const muToX = (mu: number) => ((mu - muMin) / (muMax - muMin) - 0.5) * spanX;
      const sigToZ = (sig: number) => ((sig - sigMin) / (sigMax - sigMin) - 0.5) * spanZ;

      const evalDeltaLL = (mu: number, sig: number): number => {
        // Exact shifted joint normal log-likelihood: l(mu, sigma) - l(0, sigma0)
        return (
          -sampleN * Math.log(sig / sigma0) -
          (sampleN / (2 * sig * sig)) * (mu * mu + sigma0 * sigma0) +
          0.5 * sampleN
        );
      };

      const dropToY = (deltaLL: number): number => {
        const clipped = clamp(deltaLL, -floorDrop, 0);
        return yPeak * (1 + clipped / floorDrop);
      };

      // Exact log-likelihood bowl surface
      const surfGeo = buildParametricSurface(THREE, 52, 52, (u, v) => {
        const mu = muMin + u * (muMax - muMin);
        const sig = sigMin + v * (sigMax - sigMin);
        const dll = evalDeltaLL(mu, sig);
        const y = dropToY(dll);
        const [r, g, b] = viridisRgb01(clamp(y / yPeak, 0, 1));
        return { x: muToX(mu), y, z: sigToZ(sig), r, g, b };
      });
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            shininess: 50,
            transparent: true,
            opacity: 0.9,
          }),
        ),
      );

      // Subtle grid on log-likelihood surface
      addSurfaceGridLines(
        THREE,
        scene,
        48,
        48,
        8,
        (u, v) => {
          const mu = muMin + u * (muMax - muMin);
          const sig = sigMin + v * (sigMax - sigMin);
          return new THREE.Vector3(muToX(mu), dropToY(evalDeltaLL(mu, sig)) + 0.012, sigToZ(sig));
        },
        0x1d2636,
        0.22,
      );

      // Optional tangent Fisher Information quadratic paraboloid around MLE
      if (showQuad) {
        const qRadiusMu = Math.min(1.3, semiMu * 1.65);
        const qRadiusSig = Math.min(0.95, semiSig * 1.65);
        const quadGeo = buildParametricSurface(THREE, 24, 24, (u, v) => {
          const mu = (u * 2 - 1) * qRadiusMu;
          const sig = clamp(sigma0 + (v * 2 - 1) * qRadiusSig, sigMin, sigMax);
          const dQuad = -0.5 * (infoMu * mu * mu + infoSig * (sig - sigma0) * (sig - sigma0));
          const y = dropToY(dQuad) + 0.03;
          return { x: muToX(mu), y, z: sigToZ(sig), r: 0.78, g: 0.22, b: 0.16 };
        });
        scene.add(
          new THREE.Mesh(
            quadGeo,
            new THREE.MeshBasicMaterial({
              color: 0xc0392b,
              wireframe: true,
              transparent: true,
              opacity: 0.42,
            }),
          ),
        );
      }

      // Base parameter plane grid & axes
      const baseGrid = new THREE.GridHelper(spanX, 10, 0x8f8878, 0xc9c0ae);
      baseGrid.position.y = -0.01;
      scene.add(baseGrid);

      const xPeak = muToX(0);
      const zPeak = sigToZ(sigma0);

      // MLE Pin + Glowing Peak Beacon
      const pinLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(xPeak, 0, zPeak),
          new THREE.Vector3(xPeak, yPeak + 0.24, zPeak),
        ]),
        new THREE.LineBasicMaterial({ color: 0xb84a27 }),
      );
      scene.add(pinLine);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 20, 20),
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0xb45309,
          emissiveIntensity: 0.4,
          roughness: 0.25,
        }),
      );
      beacon.position.set(xPeak, yPeak + 0.04, zPeak);
      scene.add(beacon);

      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.018, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xc0392b, transparent: true, opacity: 0.78 }),
      );
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.set(xPeak, yPeak + 0.06, zPeak);
      scene.add(haloRing);

      const mleLbl = makeSpriteLabel(THREE, `MLE (0, ${fmt(sigma0, 2)})`, '#9B3628', 0.42);
      mleLbl.position.set(xPeak, yPeak + 0.48, zPeak);
      scene.add(mleLbl);

      // 95% Fisher Confidence Ellipse on BOTH surface level and base plane
      const ellipseSegs = 80;
      const baseEllipsePts: ThreeNS.Vector3[] = [];
      const surfEllipsePts: ThreeNS.Vector3[] = [];
      const yConf = dropToY(-0.5 * chi95);
      for (let i = 0; i <= ellipseSegs; i += 1) {
        const ang = (i / ellipseSegs) * Math.PI * 2;
        const mu = clamp(semiMu * Math.cos(ang), muMin, muMax);
        const sig = clamp(sigma0 + semiSig * Math.sin(ang), sigMin, sigMax);
        const wx = muToX(mu);
        const wz = sigToZ(sig);
        baseEllipsePts.push(new THREE.Vector3(wx, 0.025, wz));
        surfEllipsePts.push(new THREE.Vector3(wx, yConf + 0.035, wz));
      }
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(baseEllipsePts),
          new THREE.LineBasicMaterial({ color: 0x1b4974 }),
        ),
      );
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(surfEllipsePts),
          new THREE.LineBasicMaterial({ color: 0xc0392b }),
        ),
      );

      // Vertical projection struts connecting surface confidence ring to base ellipse
      const strutMat = new THREE.LineBasicMaterial({ color: 0x265c8f, transparent: true, opacity: 0.32 });
      for (let k = 0; k < 8; k += 1) {
        const idx = Math.floor((k / 8) * ellipseSegs);
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([baseEllipsePts[idx], surfEllipsePts[idx]]),
            strutMat,
          ),
        );
      }

      // Axis arrows and labels
      const corner = new THREE.Vector3(-spanX * 0.5, 0, -spanZ * 0.5);
      scene.add(
        new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), corner, spanX + 0.35, 0xb84a27, 0.16, 0.08),
        new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), corner, spanZ + 0.35, 0x265c8f, 0.16, 0.08),
        new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), corner, yPeak + 0.45, 0x2e6f40, 0.16, 0.08),
      );
      const muLbl = makeSpriteLabel(THREE, 'μ', '#9B3628', 0.44);
      muLbl.position.set(spanX * 0.5 + 0.52, 0.08, -spanZ * 0.5);
      const sigLbl = makeSpriteLabel(THREE, 'σ', '#1B4974', 0.44);
      sigLbl.position.set(-spanX * 0.5, 0.08, spanZ * 0.5 + 0.52);
      const llLbl = makeSpriteLabel(THREE, 'ℓ(μ, σ)', '#225A34', 0.42);
      llLbl.position.set(-spanX * 0.5, yPeak + 0.65, -spanZ * 0.5);
      scene.add(muLbl, sigLbl, llLbl);

      return {
        onFrame: (elapsed: number) => {
          const pulse = 1 + 0.18 * Math.sin(elapsed * 2.8);
          haloRing.scale.set(pulse, pulse, 1);
        },
      };
    },
    [sampleN, sigma0, showQuad, infoMu, infoSig, semiMu, semiSig],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`mle-${sampleN}-${sigma0.toFixed(2)}-${showQuad}`}
        height={360}
        cameraPos={[4.1, 3.2, 4.4]}
        cameraTarget={[0, 0.85, 0]}
        backdrop="paper"
        badge={`3D 正态对数似然 ℓ(μ,σ) · n = ${sampleN} · I_n = diag(${fmt(infoMu, 1)}, ${fmt(infoSig, 1)})`}
        ariaLabel="3D 正态分布联合对数似然曲面、Fisher 信息切抛物面与 95% 置信椭圆模型"
      />
      <div className="three-lab-controls">
        <label className="three-slider">
          <span>
            样本量 n = <strong>{sampleN}</strong>
          </span>
          <input
            type="range"
            min={5}
            max={80}
            step={1}
            value={sampleN}
            onChange={(e) => setSampleN(parseInt(e.target.value, 10))}
          />
        </label>
        <label className="three-slider">
          <span>
            样本标准差 σ₀ = <strong>{fmt(sigma0, 2)}</strong>
          </span>
          <input
            type="range"
            min={0.6}
            max={2.2}
            step={0.05}
            value={sigma0}
            onChange={(e) => setSigma0(parseFloat(e.target.value))}
          />
        </label>
        <button
          type="button"
          className={showQuad ? 'three-pill three-pill--active' : 'three-pill'}
          onClick={() => setShowQuad((v) => !v)}
        >
          {showQuad ? '已叠加 Fisher 信息切抛物面' : '叠加 Fisher 信息切抛物面'}
        </button>
        <span className="three-metric num">
          95% 置信椭圆半轴：Δμ = ±{fmt(semiMu, 2)} · Δσ = ±{fmt(semiSig, 2)}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. ps-james-stein-shrink — 3D James-Stein Risk Surface & Spherical Shrinkage
 * ========================================================================== */
function evalInverseChiSqMean(p: number, normSq: number): number {
  // Exact E[1 / ||X||^2] for X ~ N(theta, I_p) via Poisson mixture of central chi^2_{p+2k}
  const halfLam = 0.5 * normSq;
  let weight = Math.exp(-halfLam);
  let sum = 0;
  for (let k = 0; k <= 55; k += 1) {
    const denom = p + 2 * k - 2;
    // Regularize p=2, k=0 singularity smoothly so risk blow-up above plane is legible
    const inv = denom > 0.2 ? 1 / denom : 1 / 0.24;
    sum += weight * inv;
    weight *= halfLam / (k + 1);
    if (weight < 1e-12 && k > halfLam) break;
  }
  return sum;
}

function JamesStein3DScene() {
  const [dimP, setDimP] = useState(5);
  const [shrinkC, setShrinkC] = useState(3.0);
  const [viewType, setViewType] = useState<'risk' | 'vectors'>('risk');

  const optC = Math.max(0, dimP - 2);
  const upperC = Math.max(0, 2 * (dimP - 2));
  const riskCoeff = shrinkC * shrinkC - 2 * shrinkC * (dimP - 2);
  const dominatesEverywhere = dimP >= 3 && shrinkC > 0 && shrinkC < upperC;
  const riskAtZero = dimP + riskCoeff * evalInverseChiSqMean(dimP, 0);

  // Precompute deterministic 3D spherical observation cloud for Mode B
  const sphereCloud = useMemo(() => {
    const randN = makeNormalSampler(31415926);
    const theta: Vec3 = [1.2, 0.75, 0.55];
    const samples: Vec3[] = [];
    for (let i = 0; i < 38; i += 1) {
      samples.push([
        theta[0] + 0.72 * randN(),
        theta[1] + 0.72 * randN(),
        theta[2] + 0.72 * randN(),
      ]);
    }
    return { theta, samples };
  }, []);

  // Compute empirical MSE comparison in 3D cloud mode (scaled to unit variance 0.72^2)
  const cloudStats = useMemo(() => {
    const { theta, samples } = sphereCloud;
    const sigma2 = 0.72 * 0.72;
    const effC = clamp(shrinkC, 0, 4) * sigma2 * 0.45;
    let mleSq = 0;
    let jsSq = 0;
    for (const x of samples) {
      const r2 = x[0] * x[0] + x[1] * x[1] + x[2] * x[2];
      const factor = Math.max(0, 1 - effC / Math.max(0.08, r2));
      const jx = x[0] * factor;
      const jy = x[1] * factor;
      const jz = x[2] * factor;
      mleSq +=
        (x[0] - theta[0]) ** 2 + (x[1] - theta[1]) ** 2 + (x[2] - theta[2]) ** 2;
      jsSq +=
        (jx - theta[0]) ** 2 + (jy - theta[1]) ** 2 + (jz - theta[2]) ** 2;
    }
    return {
      mleMse: mleSq / samples.length,
      jsMse: jsSq / samples.length,
      effC,
    };
  }, [sphereCloud, shrinkC]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      if (viewType === 'risk') {
        const thMax = 4.2;
        const span = 3.8;
        const mleY = 1.65;
        const riskToY = (r: number) => mleY + ((r - dimP) / Math.max(2.5, dimP * 0.65)) * 1.65;

        // Horizontal translucent MLE constant-risk reference plane R = p
        const planeGeo = new THREE.PlaneGeometry(span, span, 12, 12);
        const planeMat = new THREE.MeshPhongMaterial({
          color: 0x5da9e9,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const planeMesh = new THREE.Mesh(planeGeo, planeMat);
        planeMesh.rotation.x = -Math.PI / 2;
        planeMesh.position.y = mleY;
        scene.add(planeMesh);

        // Glowing MLE reference border frame
        const hs = span * 0.5;
        const framePts = [
          new THREE.Vector3(-hs, mleY, -hs),
          new THREE.Vector3(hs, mleY, -hs),
          new THREE.Vector3(hs, mleY, hs),
          new THREE.Vector3(-hs, mleY, hs),
          new THREE.Vector3(-hs, mleY, -hs),
        ];
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(framePts),
            new THREE.LineBasicMaterial({ color: 0x7cc4ff }),
          ),
        );
        const mleLbl = makeSpriteLabel(THREE, `MLE 风险平面 R = ${dimP}`, '#9AD0FF', 0.42);
        mleLbl.position.set(hs + 0.55, mleY + 0.16, -hs + 0.3);
        scene.add(mleLbl);

        // Curved James-Stein Risk Surface R(theta_JS, theta)
        const surfGeo = buildParametricSurface(THREE, 52, 52, (u, v) => {
          const t1 = (u * 2 - 1) * thMax;
          const t2 = (v * 2 - 1) * thMax;
          const normSq = t1 * t1 + t2 * t2;
          const invMean = evalInverseChiSqMean(dimP, normSq);
          const risk = dimP + riskCoeff * invMean;
          const y = clamp(riskToY(risk), -0.45, 3.2);
          const x = (u - 0.5) * span;
          const z = (v - 0.5) * span;
          if (risk <= dimP + 1e-4) {
            const gain = clamp((dimP - risk) / Math.max(1, dimP - 1.8), 0, 1);
            const [r, g, b] = viridisRgb01(0.32 + 0.62 * gain);
            return { x, y, z, r, g, b };
          }
          const over = clamp((risk - dimP) / Math.max(1, dimP * 0.8), 0, 1);
          return { x, y, z, r: 0.96, g: 0.42 - 0.22 * over, b: 0.28 - 0.12 * over };
        });
        scene.add(
          new THREE.Mesh(
            surfGeo,
            new THREE.MeshPhongMaterial({
              vertexColors: true,
              side: THREE.DoubleSide,
              shininess: 60,
              transparent: true,
              opacity: 0.9,
            }),
          ),
        );

        addSurfaceGridLines(
          THREE,
          scene,
          48,
          48,
          8,
          (u, v) => {
            const t1 = (u * 2 - 1) * thMax;
            const t2 = (v * 2 - 1) * thMax;
            const risk = dimP + riskCoeff * evalInverseChiSqMean(dimP, t1 * t1 + t2 * t2);
            return new THREE.Vector3((u - 0.5) * span, clamp(riskToY(risk), -0.45, 3.2) + 0.015, (v - 0.5) * span);
          },
          0xd8e6ff,
          0.16,
        );

        // Origin gap pillar showing R_JS(0) vs R_MLE = p
        const yZero = clamp(riskToY(riskAtZero), -0.45, 3.2);
        const gapColor = riskAtZero <= dimP ? 0x52e08e : 0xff6b57;
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, mleY, 0),
              new THREE.Vector3(0, yZero, 0),
            ]),
            new THREE.LineBasicMaterial({ color: gapColor }),
          ),
        );
        const zeroDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 18, 18),
          new THREE.MeshBasicMaterial({ color: gapColor }),
        );
        zeroDot.position.set(0, yZero, 0);
        scene.add(zeroDot);

        const zeroLbl = makeSpriteLabel(
          THREE,
          `R_JS(0) = ${fmt(riskAtZero, 2)}`,
          riskAtZero <= dimP ? '#7CE6B0' : '#FF9A8B',
          0.42,
        );
        zeroLbl.position.set(0.75, yZero + (riskAtZero <= dimP ? -0.25 : 0.3), 0);
        scene.add(zeroLbl);

        // Animated orbital marker dot along constant ||theta|| ring on risk surface
        const orbitDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 16, 16),
          new THREE.MeshBasicMaterial({ color: 0xf4b942 }),
        );
        scene.add(orbitDot);

        const floorGrid = new THREE.GridHelper(span, 10, 0x3b4d6b, 0x1e293d);
        floorGrid.position.y = -0.48;
        scene.add(floorGrid);
        addCoordinateAxes3D(THREE, scene, 2.35, ['θ₁', '风险 R', 'θ₂'], true);

        return {
          onFrame: (elapsed: number) => {
            const ang = elapsed * 1.1;
            const rNorm = 1.65;
            const t1 = rNorm * Math.cos(ang);
            const t2 = rNorm * Math.sin(ang);
            const rVal = dimP + riskCoeff * evalInverseChiSqMean(dimP, rNorm * rNorm);
            orbitDot.position.set(
              (t1 / thMax) * (span * 0.5),
              clamp(riskToY(rVal), -0.45, 3.2) + 0.06,
              (t2 / thMax) * (span * 0.5),
            );
          },
        };
      }

      // Mode B: 3D Spherical Observation Cloud & Radial Shrinkage Vector Field
      const { theta, samples } = sphereCloud;
      const thVec = new THREE.Vector3(theta[0], theta[1], theta[2]);
      const thNorm = thVec.length();

      addCoordinateAxes3D(THREE, scene, 2.6, ['X₁', 'X₂', 'X₃'], true);

      // Origin sphere of radius ||theta|| showing why noisy points expand outward
      scene.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(thNorm, 32, 24),
          new THREE.MeshBasicMaterial({
            color: 0x5da9e9,
            wireframe: true,
            transparent: true,
            opacity: 0.22,
          }),
        ),
      );

      // True parameter vector theta
      scene.add(
        new THREE.ArrowHelper(thVec.clone().normalize(), new THREE.Vector3(0, 0, 0), thNorm, 0xf4b942, 0.2, 0.1),
      );
      const thSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshBasicMaterial({ color: 0xf4b942 }),
      );
      thSphere.position.copy(thVec);
      scene.add(thSphere);
      const thLbl = makeSpriteLabel(THREE, '真参数 θ', '#FFD275', 0.44);
      thLbl.position.copy(thVec).add(new THREE.Vector3(0.3, 0.3, 0));
      scene.add(thLbl);

      // Translucent noise dispersion sphere centered at theta
      const noiseSphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 28, 20),
        new THREE.MeshPhongMaterial({
          color: 0xff8a65,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        }),
      );
      noiseSphere.position.copy(thVec);
      scene.add(noiseSphere);

      // Build static observation points, shrinkage arrows, and animated contracting points
      const nPts = samples.length;
      const origPositions = new Float32Array(nPts * 3);
      const animPositions = new Float32Array(nPts * 3);
      const shrunkTargets: ThreeNS.Vector3[] = [];
      const origVecs: ThreeNS.Vector3[] = [];

      const linePts: ThreeNS.Vector3[] = [];
      for (let i = 0; i < nPts; i += 1) {
        const x = samples[i];
        const vOrig = new THREE.Vector3(x[0], x[1], x[2]);
        const r2 = vOrig.lengthSq();
        const factor = Math.max(0, 1 - cloudStats.effC / Math.max(0.08, r2));
        const vShrunk = vOrig.clone().multiplyScalar(factor);
        origVecs.push(vOrig);
        shrunkTargets.push(vShrunk);

        origPositions[i * 3] = vOrig.x;
        origPositions[i * 3 + 1] = vOrig.y;
        origPositions[i * 3 + 2] = vOrig.z;
        animPositions[i * 3] = vShrunk.x;
        animPositions[i * 3 + 1] = vShrunk.y;
        animPositions[i * 3 + 2] = vShrunk.z;

        linePts.push(vOrig, vShrunk);
      }

      const rawGeo = new THREE.BufferGeometry();
      rawGeo.setAttribute('position', new THREE.BufferAttribute(origPositions, 3));
      scene.add(
        new THREE.Points(
          rawGeo,
          new THREE.PointsMaterial({ color: 0xff7b6b, size: 0.11, transparent: true, opacity: 0.65 }),
        ),
      );

      const segGeo = new THREE.BufferGeometry().setFromPoints(linePts);
      scene.add(
        new THREE.LineSegments(
          segGeo,
          new THREE.LineBasicMaterial({ color: 0x52e08e, transparent: true, opacity: 0.65 }),
        ),
      );

      const animGeo = new THREE.BufferGeometry();
      animGeo.setAttribute('position', new THREE.BufferAttribute(animPositions, 3));
      scene.add(
        new THREE.Points(
          animGeo,
          new THREE.PointsMaterial({ color: 0x52e08e, size: 0.14 }),
        ),
      );

      return {
        onFrame: (elapsed: number) => {
          // Smooth breathing contraction between raw X (t=0) and James-Stein estimate (t=1)
          const t = 0.5 - 0.5 * Math.cos(elapsed * 1.45);
          const posAttr = animGeo.getAttribute('position') as ThreeNS.BufferAttribute;
          for (let i = 0; i < nPts; i += 1) {
            const a = origVecs[i];
            const b = shrunkTargets[i];
            posAttr.setXYZ(
              i,
              a.x + (b.x - a.x) * t,
              a.y + (b.y - a.y) * t,
              a.z + (b.z - a.z) * t,
            );
          }
          posAttr.needsUpdate = true;
        },
      };
    },
    [viewType, dimP, riskCoeff, riskAtZero, sphereCloud, cloudStats],
  );

  const badgeText =
    viewType === 'risk'
      ? `3D James–Stein 风险曲面 · p = ${dimP} · c = ${fmt(shrinkC, 1)} · ${
          dominatesEverywhere
            ? `处处严格低于 MLE 平面 R=${dimP}`
            : dimP <= 2
              ? 'p = 2 时 MLE 容许，收缩曲面高于平面'
              : '过度收缩 c > 2(p−2)，风险反超 MLE'
        }`
      : `3D 球面外胀与向心收缩场 · MLE 均方误差 ${fmt(cloudStats.mleMse, 2)} · JS 均方误差 ${fmt(cloudStats.jsMse, 2)}`;

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`js-${viewType}-${dimP}-${shrinkC.toFixed(1)}`}
        height={360}
        cameraPos={viewType === 'risk' ? [4.3, 3.3, 4.5] : [3.8, 2.7, 4.1]}
        cameraTarget={viewType === 'risk' ? [0, 1.15, 0] : [0.5, 0.35, 0.25]}
        backdrop="space"
        badge={badgeText}
        ariaLabel="3D James-Stein 收缩风险支配曲面与高维球面观测外胀收缩矢量场"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row" role="group" aria-label="切换 James-Stein 视图">
          <button
            type="button"
            className={viewType === 'risk' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setViewType('risk')}
          >
            3D 风险支配曲面对比
          </button>
          <button
            type="button"
            className={viewType === 'vectors' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setViewType('vectors')}
          >
            3D 球面外胀与向心收缩场
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => setShrinkC(Math.max(0.2, optC))}
          >
            设为最优收缩 c = p − 2 = {optC}
          </button>
        </div>
        <label className="three-slider">
          <span>
            维数 p = <strong>{dimP}</strong>
          </span>
          <input
            type="range"
            min={2}
            max={12}
            step={1}
            value={dimP}
            onChange={(e) => setDimP(parseInt(e.target.value, 10))}
          />
        </label>
        <label className="three-slider">
          <span>
            收缩常数 c = <strong>{fmt(shrinkC, 1)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={14}
            step={0.2}
            value={shrinkC}
            onChange={(e) => setShrinkC(parseFloat(e.target.value))}
          />
        </label>
        <span className="three-metric num">
          支配区间 0 &lt; c &lt; 2(p−2) = {upperC} · R_JS(0) = {fmt(riskAtZero, 2)} vs R_MLE = {dimP}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. ps-glrt-wilks — 3D Bivariate Log-Likelihood Bowl & Wilks Chi^2 Drop
 * ========================================================================== */
function GlrtWilks3DScene() {
  const [delta, setDelta] = useState(1.1);
  const [sampleN, setSampleN] = useState(20);
  const [nullMode, setNullMode] = useState<'line' | 'point'>('line');

  // Correlated unit Fisher matrix I_1 = [[1.0, 0.35], [0.35, 1.25]]
  const I11 = 1.0;
  const I12 = 0.35;
  const I22 = 1.25;

  // Unconstrained MLE thetaHat = (delta, -0.45 * delta)
  const hat1 = delta;
  const hat2 = -0.45 * delta;

  const { tilde1, tilde2, wilksStat, df, chiCrit } = useMemo(() => {
    const quad = (a1: number, a2: number) =>
      sampleN * (I11 * a1 * a1 + 2 * I12 * a1 * a2 + I22 * a2 * a2);
    if (nullMode === 'point') {
      return {
        tilde1: 0,
        tilde2: 0,
        wilksStat: quad(hat1, hat2),
        df: 2,
        chiCrit: 5.9915,
      };
    }
    // Constrained MLE along H_0: theta_1 = theta_2 = t
    const num = (I11 + I12) * hat1 + (I12 + I22) * hat2;
    const den = I11 + 2 * I12 + I22;
    const tStar = num / den;
    return {
      tilde1: tStar,
      tilde2: tStar,
      wilksStat: quad(hat1 - tStar, hat2 - tStar),
      df: 1,
      chiCrit: 3.8415,
    };
  }, [hat1, hat2, sampleN, nullMode]);

  const rejected = wilksStat > chiCrit;

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const bound = 2.4;
      const span = 3.7;
      const toW = (th: number) => (th / bound) * (span * 0.5);
      const yTop = 2.45;
      const maxDrop = Math.max(18, wilksStat * 1.45, 24);

      const evalTwoDiff = (t1: number, t2: number): number => {
        const d1 = t1 - hat1;
        const d2 = t2 - hat2;
        return sampleN * (I11 * d1 * d1 + 2 * I12 * d1 * d2 + I22 * d2 * d2);
      };

      const dropToY = (w: number): number => {
        return yTop * (1 - clamp(w / maxDrop, 0, 1));
      };

      // Concave 3D log-likelihood surface whose peak sits at thetaHat
      const surfGeo = buildParametricSurface(THREE, 52, 52, (u, v) => {
        const t1 = (u * 2 - 1) * bound;
        const t2 = (v * 2 - 1) * bound;
        const w = evalTwoDiff(t1, t2);
        const y = dropToY(w);
        const [r, g, b] = viridisRgb01(clamp(y / yTop, 0, 1));
        return { x: toW(t1), y, z: toW(t2), r, g, b };
      });
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.86,
            shininess: 50,
          }),
        ),
      );

      addSurfaceGridLines(
        THREE,
        scene,
        48,
        48,
        8,
        (u, v) => {
          const t1 = (u * 2 - 1) * bound;
          const t2 = (v * 2 - 1) * bound;
          return new THREE.Vector3(toW(t1), dropToY(evalTwoDiff(t1, t2)) + 0.012, toW(t2));
        },
        0x1d2636,
        0.2,
      );

      // Base parameter plane grid & axes
      const baseGrid = new THREE.GridHelper(span, 10, 0x8f8878, 0xc9c0ae);
      baseGrid.position.y = -0.01;
      scene.add(baseGrid);
      const corner = new THREE.Vector3(-span * 0.5, 0, -span * 0.5);
      scene.add(
        new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), corner, span + 0.35, 0xb84a27, 0.16, 0.08),
        new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), corner, span + 0.35, 0x265c8f, 0.16, 0.08),
        new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), corner, yTop + 0.4, 0x2e6f40, 0.16, 0.08),
      );
      const t1Lbl = makeSpriteLabel(THREE, 'θ₁', '#9B3628', 0.42);
      t1Lbl.position.set(span * 0.5 + 0.45, 0.08, -span * 0.5);
      const t2Lbl = makeSpriteLabel(THREE, 'θ₂', '#1B4974', 0.42);
      t2Lbl.position.set(-span * 0.5, 0.08, span * 0.5 + 0.45);
      const yLbl = makeSpriteLabel(THREE, '2ℓ(θ)', '#225A34', 0.42);
      yLbl.position.set(-span * 0.5, yTop + 0.62, -span * 0.5);
      scene.add(t1Lbl, t2Lbl, yLbl);

      // Draw chi^2 level-set ellipses around thetaHat on the base plane
      // Eigendecomposition of 2x2 symmetric I_1 for exact ellipse drawing
      const tr = I11 + I22;
      const diff = I11 - I22;
      const disc = Math.sqrt(diff * diff + 4 * I12 * I12);
      const lam1 = 0.5 * (tr + disc);
      const lam2 = 0.5 * (tr - disc);
      const phi = 0.5 * Math.atan2(2 * I12, I11 - I22);
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const addChiEllipse = (level: number, yLevel: number, color: number) => {
        const a = Math.sqrt(level / (sampleN * lam1));
        const b = Math.sqrt(level / (sampleN * lam2));
        const pts: ThreeNS.Vector3[] = [];
        for (let i = 0; i <= 72; i += 1) {
          const ang = (i / 72) * Math.PI * 2;
          const u1 = a * Math.cos(ang);
          const u2 = b * Math.sin(ang);
          const th1 = clamp(hat1 + cosP * u1 - sinP * u2, -bound, bound);
          const th2 = clamp(hat2 + sinP * u1 + cosP * u2, -bound, bound);
          pts.push(new THREE.Vector3(toW(th1), yLevel, toW(th2)));
        }
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color }),
          ),
        );
      };
      addChiEllipse(chiCrit, 0.025, rejected ? 0xc0392b : 0x2e6f40);
      addChiEllipse(chiCrit, dropToY(chiCrit) + 0.025, rejected ? 0xc0392b : 0x2e6f40);
      addChiEllipse(chiCrit * 2.2, 0.022, 0x6b7280);

      // Unconstrained peak marker at thetaHat
      const xHat = toW(hat1);
      const zHat = toW(hat2);
      const hatDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0xd97706 }),
      );
      hatDot.position.set(xHat, yTop + 0.04, zHat);
      scene.add(hatDot);
      const hatLbl = makeSpriteLabel(THREE, '无约束峰 θ̂', '#B45309', 0.4);
      hatLbl.position.set(xHat, yTop + 0.36, zHat);
      scene.add(hatLbl);

      // Null hypothesis H_0 slicing geometry
      const xTilde = toW(tilde1);
      const zTilde = toW(tilde2);
      const yTilde = dropToY(wilksStat);

      if (nullMode === 'line') {
        // Vertical translucent hyperplane H_0: theta_1 = theta_2
        const diagLen = span * Math.SQRT2;
        const slicePlane = new THREE.Mesh(
          new THREE.PlaneGeometry(diagLen, yTop + 0.25),
          new THREE.MeshBasicMaterial({
            color: 0x265c8f,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        slicePlane.position.set(0, (yTop + 0.25) * 0.5, 0);
        slicePlane.rotation.y = -Math.PI / 4;
        scene.add(slicePlane);

        // Parabolic intersection ridge curve along theta_1 = theta_2
        const ridgePts: ThreeNS.Vector3[] = [];
        for (let i = 0; i <= 64; i += 1) {
          const t = (i / 64) * 2 * bound - bound;
          ridgePts.push(new THREE.Vector3(toW(t), dropToY(evalTwoDiff(t, t)) + 0.035, toW(t)));
        }
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(ridgePts),
            new THREE.LineBasicMaterial({ color: 0xc0392b }),
          ),
        );
        const h0Lbl = makeSpriteLabel(THREE, 'H₀: θ₁ = θ₂', '#1B4974', 0.4);
        h0Lbl.position.set(-span * 0.36, yTop + 0.18, -span * 0.36);
        scene.add(h0Lbl);
      } else {
        // Vertical line at point null H_0: theta = (0, 0)
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0, yTop + 0.2, 0),
            ]),
            new THREE.LineBasicMaterial({ color: 0x1b4974 }),
          ),
        );
      }

      // Constrained MLE peak marker at thetaTilde
      const tildeDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0xc0392b }),
      );
      tildeDot.position.set(xTilde, yTilde + 0.03, zTilde);
      scene.add(tildeDot);

      // Horizontal ceiling dashed-like guide from thetaHat peak over to xTilde, zTilde
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(xHat, yTop, zHat),
            new THREE.Vector3(xTilde, yTop, zTilde),
          ]),
          new THREE.LineBasicMaterial({ color: 0xb45309, transparent: true, opacity: 0.65 }),
        ),
      );

      // Vertical Wilks drop cylinder representing -2 ln Lambda
      const dropH = Math.max(0.04, yTop - yTilde);
      const dropBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, dropH, 16),
        new THREE.MeshBasicMaterial({
          color: rejected ? 0xc0392b : 0x2e6f40,
          transparent: true,
          opacity: 0.9,
        }),
      );
      dropBar.position.set(xTilde, yTilde + dropH * 0.5, zTilde);
      scene.add(dropBar);

      const dropLbl = makeSpriteLabel(
        THREE,
        `-2lnΛ = ${fmt(wilksStat, 2)}`,
        rejected ? '#A93226' : '#225A34',
        0.42,
      );
      dropLbl.position.set(xTilde + 0.68, yTilde + dropH * 0.5 + 0.14, zTilde);
      scene.add(dropLbl);

      return {
        onFrame: (elapsed: number) => {
          const s = 1 + 0.16 * Math.sin(elapsed * 3.0);
          dropBar.scale.set(s, 1, s);
        },
      };
    },
    [hat1, hat2, tilde1, tilde2, sampleN, nullMode, wilksStat, chiCrit, rejected],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`glrt-${nullMode}-${delta.toFixed(2)}-${sampleN}`}
        height={360}
        cameraPos={[4.2, 3.2, 4.3]}
        cameraTarget={[0, 0.9, 0]}
        backdrop="paper"
        badge={`3D GLRT Wilks 落差 · −2lnΛ = ${fmt(wilksStat, 2)} · χ²_${df}(0.95) = ${fmt(chiCrit, 2)} · ${
          rejected ? '拒绝 H₀' : '保留 H₀'
        }`}
        ariaLabel="3D 二元对数似然曲面、原假设约束切面与 Wilks 统计量垂直落差模型"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row" role="group" aria-label="选择原假设约束">
          <button
            type="button"
            className={nullMode === 'line' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setNullMode('line')}
          >
            线性约束 H₀: θ₁ = θ₂ · 自由度 r = 1
          </button>
          <button
            type="button"
            className={nullMode === 'point' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setNullMode('point')}
          >
            点原假设 H₀: θ = (0, 0) · 自由度 r = 2
          </button>
        </div>
        <label className="three-slider">
          <span>
            备择偏移 δ = <strong>{fmt(delta, 2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={2.0}
            step={0.05}
            value={delta}
            onChange={(e) => setDelta(parseFloat(e.target.value))}
          />
        </label>
        <label className="three-slider">
          <span>
            样本量 n = <strong>{sampleN}</strong>
          </span>
          <input
            type="range"
            min={6}
            max={60}
            step={2}
            value={sampleN}
            onChange={(e) => setSampleN(parseInt(e.target.value, 10))}
          />
        </label>
        <span className="three-metric num">
          −2lnΛ = {fmt(wilksStat, 2)} · 临界值 χ²_{df},0.95 = {fmt(chiCrit, 2)}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. ps-bayes-kalman — 3D Conjugate Posterior Mountain + 3D Kalman Ellipsoids
 * ========================================================================== */
interface KalmanSnapshot {
  truePos: Vec3;
  obsPos: Vec3;
  estPos: Vec3;
  cholL: Mat3;
  traceP: number;
  gainNorm: number;
}

function BayesKalman3DScene() {
  const [mode, setMode] = useState<'bvm' | 'kalman'>('bvm');
  // Mode A: Conjugate Bivariate Normal Prior x Likelihood -> Posterior
  const [sampleN, setSampleN] = useState(8);
  const [priorPrec, setPriorPrec] = useState(1.0);
  // Mode B: 3D State-Space Kalman Ellipsoid Filter
  const [obsNoiseR, setObsNoiseR] = useState(0.75);
  const [procNoiseQ, setProcNoiseQ] = useState(0.1);

  // Exact conjugate bivariate normal posterior parameters
  const bvmParams = useMemo(() => {
    const mu0: [number, number] = [-0.95, -0.55];
    const xBar: [number, number] = [0.95, 0.6];
    // Prior precision Lambda_0 = priorPrec * diag(1/0.75^2, 1/0.9^2)
    const L0_11 = priorPrec / (0.75 * 0.75);
    const L0_22 = priorPrec / (0.9 * 0.9);
    // Likelihood covariance Sigma = [[1.2, 0.45], [0.45, 1.0]]
    const detS = 1.2 * 1.0 - 0.45 * 0.45;
    const Sinv11 = 1.0 / detS;
    const Sinv12 = -0.45 / detS;
    const Sinv22 = 1.2 / detS;

    // Posterior precision Lambda_n = Lambda_0 + n * Sigma^{-1}
    const Ln11 = L0_11 + sampleN * Sinv11;
    const Ln12 = sampleN * Sinv12;
    const Ln22 = L0_22 + sampleN * Sinv22;
    const detLn = Ln11 * Ln22 - Ln12 * Ln12;
    const Sn11 = Ln22 / detLn;
    const Sn12 = -Ln12 / detLn;
    const Sn22 = Ln11 / detLn;

    const rhs1 = L0_11 * mu0[0] + sampleN * (Sinv11 * xBar[0] + Sinv12 * xBar[1]);
    const rhs2 = L0_22 * mu0[1] + sampleN * (Sinv12 * xBar[0] + Sinv22 * xBar[1]);
    const mun1 = Sn11 * rhs1 + Sn12 * rhs2;
    const mun2 = Sn12 * rhs1 + Sn22 * rhs2;

    return {
      mu0,
      xBar,
      L0_11,
      L0_22,
      Sinv11,
      Sinv12,
      Sinv22,
      Ln11,
      Ln12,
      Ln22,
      detLn,
      mun: [mun1, mun2] as [number, number],
      postStd: Math.sqrt(0.5 * (Sn11 + Sn22)),
    };
  }, [sampleN, priorPrec]);

  // Exact 3x3 Kalman filter run over 30 steps along a curved 3D helical trajectory
  const kalmanRun = useMemo(() => {
    const steps = 30;
    const randN = makeNormalSampler(8842107);
    const snapshots: KalmanSnapshot[] = [];

    const truePath = (k: number): Vec3 => {
      const t = (k / (steps - 1)) * Math.PI * 1.65;
      const rad = 1.7 - 0.015 * k;
      return [rad * Math.cos(t), -0.95 + 0.072 * k, rad * Math.sin(t)];
    };

    const F: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const I3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const Qm: Mat3 = [
      procNoiseQ, 0.012 * procNoiseQ, 0,
      0.012 * procNoiseQ, procNoiseQ * 0.85, 0,
      0, 0, procNoiseQ * 1.15,
    ];
    // Anisotropic 3D observation noise covariance R so ellipsoids rotate & squash
    const Rm: Mat3 = [
      obsNoiseR * 1.15, 0.22 * obsNoiseR, 0.08 * obsNoiseR,
      0.22 * obsNoiseR, obsNoiseR * 0.72, -0.14 * obsNoiseR,
      0.08 * obsNoiseR, -0.14 * obsNoiseR, obsNoiseR * 1.05,
    ];
    const cholR = mat3Cholesky(Rm);

    let est: Vec3 = [truePath(0)[0] + 0.65, truePath(0)[1] - 0.45, truePath(0)[2] + 0.55];
    let P: Mat3 = [
      1.35, 0.18, -0.12,
      0.18, 1.05, 0.15,
      -0.12, 0.15, 1.25,
    ];

    for (let k = 0; k < steps; k += 1) {
      const truth = truePath(k);
      const prevTruth = k > 0 ? truePath(k - 1) : truth;
      const ctrl: Vec3 = [
        truth[0] - prevTruth[0],
        truth[1] - prevTruth[1],
        truth[2] - prevTruth[2],
      ];

      // Predict step
      const pred: Vec3 = [est[0] + ctrl[0], est[1] + ctrl[1], est[2] + ctrl[2]];
      const Ppred = mat3Add(mat3Mul(mat3Mul(F, P), mat3T(F)), Qm);

      // Noisy 3D observation y_k = truth + L_R z
      const zNoise: Vec3 = [randN(), randN(), randN()];
      const vNoise = mat3MulVec(cholR, zNoise);
      const obs: Vec3 = [
        truth[0] + vNoise[0] * 0.55,
        truth[1] + vNoise[1] * 0.55,
        truth[2] + vNoise[2] * 0.55,
      ];

      // Innovation & Kalman Gain K = Ppred (Ppred + R)^{-1}
      const S = mat3Add(Ppred, Rm);
      const K = mat3Mul(Ppred, mat3Inv(S));
      const innov: Vec3 = [obs[0] - pred[0], obs[1] - pred[1], obs[2] - pred[2]];
      const corr = mat3MulVec(K, innov);
      est = [pred[0] + corr[0], pred[1] + corr[1], pred[2] + corr[2]];
      P = mat3Mul(mat3Sub(I3, K), Ppred);
      // Symmetrize P numerically
      P = [
        P[0], 0.5 * (P[1] + P[3]), 0.5 * (P[2] + P[6]),
        0.5 * (P[1] + P[3]), P[4], 0.5 * (P[5] + P[7]),
        0.5 * (P[2] + P[6]), 0.5 * (P[5] + P[7]), P[8],
      ];

      const traceP = P[0] + P[4] + P[8];
      const gainNorm = (K[0] + K[4] + K[8]) / 3;
      snapshots.push({
        truePos: truth,
        obsPos: obs,
        estPos: [...est] as Vec3,
        cholL: mat3Cholesky(P),
        traceP,
        gainNorm,
      });
    }
    return snapshots;
  }, [obsNoiseR, procNoiseQ]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      if (mode === 'bvm') {
        const bound = 2.45;
        const span = 3.8;
        const toW = (v: number) => (v / bound) * (span * 0.5);
        const { mu0, xBar, L0_11, L0_22, Sinv11, Sinv12, Sinv22, Ln11, Ln12, Ln22, detLn, mun } =
          bvmParams;

        // Visual height scales so prior stays legible while posterior rises smoothly with sqrt(det)
        const priorPeakH = 0.92;
        const postPeakH = clamp(0.92 * Math.pow(detLn / (L0_11 * L0_22), 0.24), 0.92, 2.75);

        // 1. Prior Wireframe Mountain (Cool Blue)
        const priorGeo = buildParametricSurface(THREE, 34, 34, (u, v) => {
          const t1 = (u * 2 - 1) * bound;
          const t2 = (v * 2 - 1) * bound;
          const q = 0.5 * (L0_11 * (t1 - mu0[0]) ** 2 + L0_22 * (t2 - mu0[1]) ** 2);
          const y = priorPeakH * Math.exp(-q);
          return { x: toW(t1), y, z: toW(t2), r: 0.38, g: 0.68, b: 0.96 };
        });
        scene.add(
          new THREE.Mesh(
            priorGeo,
            new THREE.MeshBasicMaterial({
              color: 0x5da9e9,
              wireframe: true,
              transparent: true,
              opacity: 0.34,
            }),
          ),
        );

        // 2. Likelihood Wireframe Mountain (Warm Amber, shown for n >= 1)
        if (sampleN >= 1) {
          const effN = Math.min(sampleN, 12);
          const likPeakH = 1.15;
          const likGeo = buildParametricSurface(THREE, 32, 32, (u, v) => {
            const t1 = (u * 2 - 1) * bound;
            const t2 = (v * 2 - 1) * bound;
            const d1 = t1 - xBar[0];
            const d2 = t2 - xBar[1];
            const q = 0.5 * effN * 0.45 * (Sinv11 * d1 * d1 + 2 * Sinv12 * d1 * d2 + Sinv22 * d2 * d2);
            const y = likPeakH * Math.exp(-q);
            return { x: toW(t1), y, z: toW(t2), r: 0.95, g: 0.72, b: 0.25 };
          });
          scene.add(
            new THREE.Mesh(
              likGeo,
              new THREE.MeshBasicMaterial({
                color: 0xf4b942,
                wireframe: true,
                transparent: true,
                opacity: 0.28,
              }),
            ),
          );
        }

        // 3. Conjugate Posterior Solid Viridis Mountain
        const postGeo = buildParametricSurface(THREE, 58, 58, (u, v) => {
          const t1 = (u * 2 - 1) * bound;
          const t2 = (v * 2 - 1) * bound;
          const d1 = t1 - mun[0];
          const d2 = t2 - mun[1];
          const q = 0.5 * (Ln11 * d1 * d1 + 2 * Ln12 * d1 * d2 + Ln22 * d2 * d2);
          const val = Math.exp(-q);
          const y = postPeakH * val;
          const [r, g, b] = viridisRgb01(clamp(val, 0, 1));
          return { x: toW(t1), y, z: toW(t2), r, g, b };
        });
        scene.add(
          new THREE.Mesh(
            postGeo,
            new THREE.MeshPhongMaterial({
              vertexColors: true,
              side: THREE.DoubleSide,
              shininess: 75,
              transparent: true,
              opacity: 0.9,
            }),
          ),
        );

        // Floor grid, axes, and center trajectory from mu_0 to xBar
        const floorGrid = new THREE.GridHelper(span, 10, 0x3b4d6b, 0x1e293d);
        floorGrid.position.y = -0.02;
        scene.add(floorGrid);
        addCoordinateAxes3D(THREE, scene, 2.45, ['θ₁', '密度', 'θ₂'], true);

        // Prior center & MLE center & Posterior center beacons
        const priorLbl = makeSpriteLabel(THREE, '先验 μ₀', '#8CC8FF', 0.38);
        priorLbl.position.set(toW(mu0[0]), priorPeakH + 0.32, toW(mu0[1]));
        const mleLbl = makeSpriteLabel(THREE, '似然 x̄', '#FFD275', 0.38);
        mleLbl.position.set(toW(xBar[0]), 1.38, toW(xBar[1]));
        const postLbl = makeSpriteLabel(THREE, `后验 μ_n (n=${sampleN})`, '#7CE6B0', 0.42);
        postLbl.position.set(toW(mun[0]), postPeakH + 0.38, toW(mun[1]));
        scene.add(priorLbl, mleLbl, postLbl);

        // Glowing posterior summit beacon + pulsing credible ring on base
        const peakRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.02, 10, 48),
          new THREE.MeshBasicMaterial({ color: 0x52e08e, transparent: true, opacity: 0.85 }),
        );
        peakRing.rotation.x = Math.PI / 2;
        peakRing.position.set(toW(mun[0]), postPeakH + 0.04, toW(mun[1]));
        scene.add(peakRing);

        // Draw 95% posterior credible ellipse on base plane
        const tr = Ln11 + Ln22;
        const disc = Math.sqrt((Ln11 - Ln22) ** 2 + 4 * Ln12 * Ln12);
        const lam1 = 0.5 * (tr + disc);
        const lam2 = 0.5 * (tr - disc);
        const phi = 0.5 * Math.atan2(2 * Ln12, Ln11 - Ln22);
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        const ellPts: ThreeNS.Vector3[] = [];
        for (let i = 0; i <= 72; i += 1) {
          const ang = (i / 72) * Math.PI * 2;
          const u1 = Math.sqrt(5.9915 / lam1) * Math.cos(ang);
          const u2 = Math.sqrt(5.9915 / lam2) * Math.sin(ang);
          ellPts.push(
            new THREE.Vector3(
              toW(clamp(mun[0] + cosP * u1 - sinP * u2, -bound, bound)),
              0.03,
              toW(clamp(mun[1] + sinP * u1 + cosP * u2, -bound, bound)),
            ),
          );
        }
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(ellPts),
            new THREE.LineBasicMaterial({ color: 0x52e08e }),
          ),
        );

        return {
          onFrame: (elapsed: number) => {
            const p = 1 + 0.16 * Math.sin(elapsed * 2.8);
            peakRing.scale.set(p, p, 1);
          },
        };
      }

      // Mode B: 3D State-Space Kalman Ellipsoid Filter along Curved 3D Trajectory
      addCoordinateAxes3D(THREE, scene, 2.45, ['状态 x₁', '状态 x₂', '状态 x₃'], true);
      const floorGrid = new THREE.GridHelper(4.4, 10, 0x3b4d6b, 0x1e293d);
      floorGrid.position.y = -1.2;
      scene.add(floorGrid);

      const truePts = kalmanRun.map((s) => new THREE.Vector3(s.truePos[0], s.truePos[1], s.truePos[2]));
      const estPts = kalmanRun.map((s) => new THREE.Vector3(s.estPos[0], s.estPos[1], s.estPos[2]));
      const obsPositions = new Float32Array(kalmanRun.length * 3);
      const residualSegs: ThreeNS.Vector3[] = [];
      kalmanRun.forEach((s, i) => {
        obsPositions[i * 3] = s.obsPos[0];
        obsPositions[i * 3 + 1] = s.obsPos[1];
        obsPositions[i * 3 + 2] = s.obsPos[2];
        residualSegs.push(
          new THREE.Vector3(s.obsPos[0], s.obsPos[1], s.obsPos[2]),
          new THREE.Vector3(s.estPos[0], s.estPos[1], s.estPos[2]),
        );
      });

      // True trajectory (Gold)
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(truePts),
          new THREE.LineBasicMaterial({ color: 0xf4b942 }),
        ),
      );
      // Filtered Kalman trajectory (Cyan)
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(estPts),
          new THREE.LineBasicMaterial({ color: 0x52e08e }),
        ),
      );
      // Noisy measurements (Coral points + faint innovation stems)
      const obsGeo = new THREE.BufferGeometry();
      obsGeo.setAttribute('position', new THREE.BufferAttribute(obsPositions, 3));
      scene.add(
        new THREE.Points(
          obsGeo,
          new THREE.PointsMaterial({ color: 0xff7b6b, size: 0.1, transparent: true, opacity: 0.78 }),
        ),
      );
      scene.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(residualSegs),
          new THREE.LineBasicMaterial({ color: 0xff7b6b, transparent: true, opacity: 0.25 }),
        ),
      );

      // Helper to apply 3x3 Cholesky ellipsoid transform to a mesh
      const ellScale = 1.05;
      const applyEllipsoidMatrix = (mesh: ThreeNS.Object3D, center: Vec3, L: Mat3) => {
        mesh.matrixAutoUpdate = false;
        mesh.matrix.set(
          L[0] * ellScale, L[1] * ellScale, L[2] * ellScale, center[0],
          L[3] * ellScale, L[4] * ellScale, L[5] * ellScale, center[1],
          L[6] * ellScale, L[7] * ellScale, L[8] * ellScale, center[2],
          0, 0, 0, 1,
        );
        mesh.matrixWorldNeedsUpdate = true;
      };

      // Ghost reference ellipsoids at k=0 (initial large) and k=last (steady-state compact)
      const unitSphereGeo = new THREE.SphereGeometry(1, 24, 18);
      const ghostStart = new THREE.Mesh(
        unitSphereGeo,
        new THREE.MeshBasicMaterial({ color: 0x5da9e9, wireframe: true, transparent: true, opacity: 0.22 }),
      );
      applyEllipsoidMatrix(ghostStart, kalmanRun[0].estPos, kalmanRun[0].cholL);
      scene.add(ghostStart);

      const lastSnap = kalmanRun[kalmanRun.length - 1];
      const ghostEnd = new THREE.Mesh(
        unitSphereGeo.clone(),
        new THREE.MeshBasicMaterial({ color: 0x52e08e, wireframe: true, transparent: true, opacity: 0.32 }),
      );
      applyEllipsoidMatrix(ghostEnd, lastSnap.estPos, lastSnap.cholL);
      scene.add(ghostEnd);

      const startLbl = makeSpriteLabel(THREE, '初始大椭球 P₀', '#8CC8FF', 0.38);
      startLbl.position.set(kalmanRun[0].estPos[0], kalmanRun[0].estPos[1] + 0.85, kalmanRun[0].estPos[2]);
      const endLbl = makeSpriteLabel(THREE, '稳态收缩椭球 P_∞', '#7CE6B0', 0.38);
      endLbl.position.set(lastSnap.estPos[0], lastSnap.estPos[1] + 0.52, lastSnap.estPos[2]);
      scene.add(startLbl, endLbl);

      // Active gliding covariance ellipsoid + state estimate dot
      const activeEllipsoid = new THREE.Mesh(
        new THREE.SphereGeometry(1, 28, 20),
        new THREE.MeshPhongMaterial({
          color: 0x52e08e,
          emissive: 0x164e36,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        }),
      );
      const activeWire = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x8ef5be, wireframe: true, transparent: true, opacity: 0.5 }),
      );
      const activeDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      scene.add(activeEllipsoid, activeWire, activeDot);

      return {
        onFrame: (elapsed: number) => {
          const n = kalmanRun.length;
          const posFloat = (elapsed * 3.2) % (n - 1);
          const idx = Math.floor(posFloat);
          const f = posFloat - idx;
          const a = kalmanRun[idx];
          const b = kalmanRun[Math.min(n - 1, idx + 1)];

          const cPos: Vec3 = [
            a.estPos[0] + (b.estPos[0] - a.estPos[0]) * f,
            a.estPos[1] + (b.estPos[1] - a.estPos[1]) * f,
            a.estPos[2] + (b.estPos[2] - a.estPos[2]) * f,
          ];
          const cL = a.cholL.map((val, j) => val + (b.cholL[j] - val) * f) as Mat3;
          applyEllipsoidMatrix(activeEllipsoid, cPos, cL);
          applyEllipsoidMatrix(activeWire, cPos, cL);
          activeDot.position.set(cPos[0], cPos[1], cPos[2]);
        },
      };
    },
    [mode, bvmParams, sampleN, kalmanRun],
  );

  const lastK = kalmanRun[kalmanRun.length - 1];
  const firstK = kalmanRun[0];

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={
          mode === 'bvm'
            ? `bk-bvm-${sampleN}-${priorPrec.toFixed(1)}`
            : `bk-kal-${obsNoiseR.toFixed(2)}-${procNoiseQ.toFixed(2)}`
        }
        height={360}
        cameraPos={mode === 'bvm' ? [4.3, 3.2, 4.4] : [4.2, 2.7, 4.4]}
        cameraTarget={[0, mode === 'bvm' ? 0.7 : 0.1, 0]}
        backdrop="space"
        badge={
          mode === 'bvm'
            ? `3D 共轭后验山峰 · n = ${sampleN} · 后验中心 (${fmt(bvmParams.mun[0], 2)}, ${fmt(bvmParams.mun[1], 2)}) · 后验标准差 ${fmt(bvmParams.postStd, 2)}`
            : `3D Kalman 椭球滤波 · tr(P₀)=${fmt(firstK.traceP, 2)} 缩至 tr(P_∞)=${fmt(lastK.traceP, 2)} · 稳态增益 K≈${fmt(lastK.gainNorm, 2)}`
        }
        ariaLabel="3D 二元共轭后验山峰收缩与三维状态空间 Kalman 协方差椭球滤波模型"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row" role="group" aria-label="切换贝叶斯与滤波模式">
          <button
            type="button"
            className={mode === 'bvm' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setMode('bvm')}
          >
            3D 共轭后验山峰 · Bernstein–von Mises
          </button>
          <button
            type="button"
            className={mode === 'kalman' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setMode('kalman')}
          >
            3D Kalman 状态空间协方差椭球
          </button>
        </div>
        {mode === 'bvm' ? (
          <>
            <label className="three-slider">
              <span>
                样本量 n = <strong>{sampleN}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={sampleN}
                onChange={(e) => setSampleN(parseInt(e.target.value, 10))}
              />
            </label>
            <label className="three-slider">
              <span>
                先验精度倍率 τ₀ = <strong>{fmt(priorPrec, 1)}</strong>
              </span>
              <input
                type="range"
                min={0.4}
                max={3.0}
                step={0.2}
                value={priorPrec}
                onChange={(e) => setPriorPrec(parseFloat(e.target.value))}
              />
            </label>
          </>
        ) : (
          <>
            <label className="three-slider">
              <span>
                观测噪声方差 R = <strong>{fmt(obsNoiseR, 2)}</strong>
              </span>
              <input
                type="range"
                min={0.15}
                max={2.5}
                step={0.05}
                value={obsNoiseR}
                onChange={(e) => setObsNoiseR(parseFloat(e.target.value))}
              />
            </label>
            <label className="three-slider">
              <span>
                过程噪声方差 Q = <strong>{fmt(procNoiseQ, 2)}</strong>
              </span>
              <input
                type="range"
                min={0.02}
                max={0.45}
                step={0.02}
                value={procNoiseQ}
                onChange={(e) => setProcNoiseQ(parseFloat(e.target.value))}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
}

export const THREE_SCENES: Record<string, ComponentType> = {
  'ps-copula-tail': Copula3DScene,
  'ps-mcmc-metropolis': McmcMetropolis3DScene,
  'ps-cr-mle': FisherMle3DScene,
  'ps-james-stein-shrink': JamesStein3DScene,
  'ps-glrt-wilks': GlrtWilks3DScene,
  'ps-bayes-kalman': BayesKalman3DScene,
};
