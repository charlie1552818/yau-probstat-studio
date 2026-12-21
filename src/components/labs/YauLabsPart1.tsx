import { useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { LabShell } from './LabShell';

export interface LabWidgetProps {
  onJumpToExam?: (problemId: string) => void;
}

const PALETTE = {
  bg: '#F8F6F1',
  panel: '#F2EEE5',
  grid: '#E2DACB',
  border: '#C8BFAF',
  ink: '#1C1B18',
  muted: '#6B655B',
  blue: '#265C8F',
  red: '#B84A27',
  green: '#2E6F40',
  amber: '#9A6B16',
  purple: '#6B4C8A',
} as const;

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

function fmt(val: number, digits = 2): string {
  if (!Number.isFinite(val)) return '∞';
  const rounded = Math.abs(val) < Math.pow(10, -(digits + 1)) ? 0 : val;
  return rounded.toFixed(digits);
}

function clamp(val: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, val));
}

function pointsToPath(pts: ReadonlyArray<readonly [number, number]>): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return d;
}

function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x: number): number {
  return 0.5 * (1 + erfApprox(x / Math.SQRT2));
}

function normalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function logGamma(z: number): number {
  const cof = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.001208650973866179,
    -0.000005395239384953,
  ];
  let x = z;
  let y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    y += 1;
    ser += cof[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function logFact(n: number): number {
  return logGamma(n + 1);
}

function binomialPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const lp = logFact(n) - logFact(k) - logFact(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p);
  return Math.exp(lp);
}

// ============================================================================
// LAB 1: ps-clt-conv — Characteristic Functions, CLT & Heavy-Tail Cauchy Probe
// ============================================================================

type CltDist = 'bernoulli' | 'exponential' | 'uniform' | 'cauchy';

function PsCltConvLab({ onJumpToExam }: LabWidgetProps) {
  const [dist, setDist] = useState<CltDist>('exponential');
  const [n, setN] = useState<number>(6);
  const [bernP, setBernP] = useState<number>(0.25);

  const computed = useMemo(() => {
    const xMin = -4.0;
    const xMax = 4.0;
    const tMax = 4.5;

    // Characteristic function modulus |phi_{Z_n}(t)|
    const phiMod = (t: number): number => {
      if (dist === 'bernoulli') {
        const sigma = Math.sqrt(bernP * (1 - bernP));
        const u = t / (Math.sqrt(n) * sigma);
        const re = 1 - bernP + bernP * Math.cos(u);
        const im = bernP * Math.sin(u);
        return Math.pow(Math.hypot(re, im), n);
      }
      if (dist === 'exponential') {
        return Math.pow(1 + (t * t) / n, -n / 2);
      }
      if (dist === 'uniform') {
        const arg = t * Math.sqrt(3 / n);
        const sinc = Math.abs(arg) < 1e-6 ? 1 - (arg * arg) / 6 : Math.sin(arg) / arg;
        return Math.pow(Math.abs(sinc), n);
      }
      // Cauchy: standardized S_n / sqrt(n) has ch.f. exp(-sqrt(n)|t|), whereas sample mean S_n / n stays exp(-|t|)
      return Math.exp(-Math.sqrt(n) * Math.abs(t));
    };

    const gaussPhi = (t: number) => Math.exp(-0.5 * t * t);

    // Density / bar series
    const densityPts: Array<[number, number]> = [];
    const gaussPts: Array<[number, number]> = [];
    const bars: Array<{ x: number; w: number; h: number }> = [];

    const nSamples = 140;
    for (let i = 0; i <= nSamples; i++) {
      const z = xMin + (i / nSamples) * (xMax - xMin);
      gaussPts.push([z, normalPdf(z)]);
      if (dist === 'exponential') {
        const xVal = n + Math.sqrt(n) * z;
        let fz = 0;
        if (xVal > 0) {
          const logF = 0.5 * Math.log(n) + (n - 1) * Math.log(xVal) - xVal - logGamma(n);
          fz = Math.exp(logF);
        }
        densityPts.push([z, clamp(fz, 0, 0.85)]);
      } else if (dist === 'uniform') {
        // Fourier inversion of sinc(t*sqrt(3/n))^n
        let acc = 0;
        const mSteps = 80;
        const dt = 10 / mSteps;
        for (let m = 0; m <= mSteps; m++) {
          const t = m * dt;
          const arg = t * Math.sqrt(3 / n);
          const sinc = Math.abs(arg) < 1e-6 ? 1 : Math.sin(arg) / arg;
          const weight = m === 0 || m === mSteps ? 0.5 : 1;
          acc += weight * Math.cos(t * z) * Math.pow(sinc, n);
        }
        densityPts.push([z, clamp((acc * dt) / Math.PI, 0, 0.85)]);
      } else if (dist === 'cauchy') {
        // Show sample mean Xbar_n ~ Cauchy(0, 1) (never concentrates!)
        const fz = 1 / (Math.PI * (1 + z * z));
        densityPts.push([z, fz]);
      }
    }

    if (dist === 'bernoulli') {
      const sigma = Math.sqrt(bernP * (1 - bernP));
      const stepZ = 1 / (Math.sqrt(n) * sigma);
      for (let k = 0; k <= n; k++) {
        const z = (k - n * bernP) / (Math.sqrt(n) * sigma);
        if (z >= xMin - stepZ && z <= xMax + stepZ) {
          const h = binomialPmf(n, k, bernP) / stepZ;
          bars.push({ x: z, w: stepZ * 0.84, h: clamp(h, 0, 0.85) });
        }
      }
    }

    // Characteristic function curves + sup error on [-4, 4]
    const cfPts: Array<[number, number]> = [];
    const cfGaussPts: Array<[number, number]> = [];
    let supErr = 0;
    for (let i = 0; i <= 120; i++) {
      const t = -tMax + (i / 120) * (2 * tMax);
      const v = phiMod(t);
      const g = gaussPhi(t);
      cfPts.push([t, v]);
      cfGaussPts.push([t, g]);
      if (Math.abs(t) <= 4) {
        supErr = Math.max(supErr, Math.abs(v - g));
      }
    }

    // Berry-Esseen scale
    let rhoOverSigma3 = 0;
    if (dist === 'bernoulli') {
      const q = 1 - bernP;
      rhoOverSigma3 = (bernP * q * (bernP * bernP + q * q)) / Math.pow(bernP * q, 1.5);
    } else if (dist === 'exponential') {
      rhoOverSigma3 = 2.414; // E|Exp(1)-1|^3 = 12/e - 2 ≈ 2.4146
    } else if (dist === 'uniform') {
      rhoOverSigma3 = (3 * Math.sqrt(3)) / 4; // E|U|^3 for U~Unif(-sqrt3,sqrt3)
    }
    const berryEsseen = dist === 'cauchy' ? Infinity : (0.4748 * rhoOverSigma3) / Math.sqrt(n);

    return { densityPts, gaussPts, bars, cfPts, cfGaussPts, supErr, berryEsseen };
  }, [dist, n, bernP]);

  // SVG coordinates
  const L = { x0: 46, x1: 318, y0: 34, y1: 266 };
  const R = { x0: 386, x1: 660, y0: 34, y1: 266 };
  const mapLX = (z: number) => L.x0 + ((z + 4) / 8) * (L.x1 - L.x0);
  const mapLY = (y: number) => L.y1 - (clamp(y, 0, 0.65) / 0.65) * (L.y1 - L.y0);
  const mapRX = (t: number) => R.x0 + ((t + 4.5) / 9) * (R.x1 - R.x0);
  const mapRY = (v: number) => R.y1 - clamp(v, 0, 1.05) * (R.y1 - R.y0);

  const distLabel: Record<CltDist, string> = {
    bernoulli: `Bernoulli(${fmt(bernP, 2)})`,
    exponential: 'Exp(1)（右偏指数）',
    uniform: 'Unif(−√3, √3)（对称有界）',
    cauchy: 'Cauchy(0, 1)（重尾反例 α=1）',
  };

  const stateSummary =
    dist === 'cauchy'
      ? `Cauchy(0,1) 重尾反例（n = ${n}）：样本均值仍严格服从 Cauchy(0,1)，而 S_n/√n 的特征函数 e^(−√n|t|) 在 t≠0 处坍缩为 0，在 t=0 处不连续，CLT 彻底失效。`
      : `分布 ${distLabel[dist]}，n = ${n}：特征函数模最大偏差 sup_{|t|≤4}|φ_n(t)−e^(−t²/2)| = ${fmt(computed.supErr, 4)}，Berry–Esseen 上界 ≈ ${fmt(computed.berryEsseen, 3)}。`;

  const cfFormula =
    dist === 'bernoulli'
      ? `|\\varphi_{Z_n}(t)| = \\left|1-p+p e^{it/\\sqrt{np(1-p)}}\\right|^n,\\quad p=${fmt(bernP, 2)}`
      : dist === 'exponential'
        ? `|\\varphi_{Z_n}(t)| = \\left(1 + \\frac{t^2}{n}\\right)^{-n/2} \\longrightarrow e^{-t^2/2}`
        : dist === 'uniform'
          ? `|\\varphi_{Z_n}(t)| = \\left|\\frac{\\sin(t\\sqrt{3/n})}{t\\sqrt{3/n}}\\right|^n \\longrightarrow e^{-t^2/2}`
          : `\\varphi_{\\bar{X}_n}(t) = e^{-|t|},\\quad \\varphi_{S_n/\\sqrt{n}}(t) = e^{-\\sqrt{n}|t|} \\xrightarrow{n\\to\\infty} \\mathbf{1}_{\\{t=0\\}}`;

  return (
    <LabShell
      labId="ps-clt-conv"
      title="特征函数、中心极限定理与重尾 Cauchy 反例实验台"
      subtitle="同步观察标准化和 $Z_n = (S_n - n\\mu)/(\\sigma\\sqrt{n})$ 的密度函数与特征函数模 $|\\varphi_{Z_n}(t)|$ 随样本量 $n$ 的演化"
      moduleTag="模块 1 · 概率基础与特征函数"
      prediction={{
        question:
          '设 $X_1,\\dots,X_n$ i.i.d. 服从标准 Cauchy 分布（特征函数 $\\varphi(t)=e^{-|t|}$）。当 $n\\to\\infty$ 时，按经典 CLT 尺度构造的 $S_n/\\sqrt{n}$ 的特征函数 $\\varphi_{S_n/\\sqrt{n}}(t)$ 会怎样？',
        options: [
          '逐点收敛到标准高斯特征函数 $e^{-t^2/2}$，只是收敛速度略慢',
          '在 $t=0$ 处恒为 $1$，而在任意 $t\\neq 0$ 处衰减为 $0$，极限在原点不连续，不对应任何概率分布',
          '恒等于 $e^{-|t|}$，因此 $S_n/\\sqrt{n}$ 依分布收敛到 Cauchy$(0,1)$',
          '发散至 $+\\infty$，不再有界',
        ],
        correctIndex: 1,
        explanation:
          '对标准 Cauchy 分布，$\\varphi_{S_n/\\sqrt{n}}(t) = [\\varphi(t/\\sqrt{n})]^n = (e^{-|t|/\\sqrt{n}})^n = e^{-\\sqrt{n}|t|}$。当 $n\\to\\infty$ 时对一切 $t\\neq 0$ 趋于 $0$，而在 $t=0$ 处恒为 $1$——破坏了 Lévy 连续性定理要求的「原点连续性」，概率质量逃逸至无穷；真正保持分布不变的是 $\\bar X_n = S_n/n$（2026 真题第 5 题核心机制）。',
      }}
      experimentPrompt="先在 Exp(1) 下把样本量 $n$ 从 $1$ 拖到 $40$，观察右偏密度如何对称化以及右图特征函数如何紧贴 $e^{-t^2/2}$；随后切换到「Cauchy 重尾反例」，观察特征函数为何向原点尖峰坍缩！"
      equations={[
        `$${cfFormula}$`,
        `$\\sup_{|t|\\le 4}\\big||\\varphi_{Z_n}(t)| - e^{-t^2/2}\\big| = ${fmt(computed.supErr, 4)},\\quad \\text{Berry–Esseen 上界} \\approx ${dist === 'cauchy' ? '\\infty\\text{（方差不存在）}' : fmt(computed.berryEsseen, 3)}$`,
      ]}
      stateSummary={stateSummary}
      examProblemId="ps-p-1"
      examLinkLabel="直达 2026 稳定律特征函数真题"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setDist('exponential');
        setN(6);
        setBernP(0.25);
      }}
      controls={
        <>
          <div className="btn-group" style={{ flexWrap: 'wrap', gap: '6px' }}>
            {(['exponential', 'bernoulli', 'uniform', 'cauchy'] as CltDist[]).map((d) => (
              <button
                key={d}
                type="button"
                className={`btn btn--xs ${dist === d ? 'btn--primary' : 'btn--secondary'}`}
                onClick={() => setDist(d)}
              >
                {d === 'exponential'
                  ? 'Exp(1) 偏态'
                  : d === 'bernoulli'
                    ? 'Bernoulli(p) 离散'
                    : d === 'uniform'
                      ? 'Uniform 对称'
                      : 'Cauchy 重尾反例'}
              </button>
            ))}
          </div>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>样本量 n</span>
              <span className="lab-slider__val">{n}</span>
            </div>
            <input
              type="range"
              min={1}
              max={45}
              step={1}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
            />
          </label>
          {dist === 'bernoulli' && (
            <label className="lab-slider">
              <div className="lab-slider__top">
                <span>成功概率 p</span>
                <span className="lab-slider__val">{fmt(bernP, 2)}</span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.92}
                step={0.01}
                value={bernP}
                onChange={(e) => setBernP(Number(e.target.value))}
              />
            </label>
          )}
        </>
      }
    >
      <svg viewBox="0 0 680 300" width="680" height="300" role="img" aria-label="中心极限定理与特征函数收敛对比图">
        <rect x={0} y={0} width={680} height={300} fill={PALETTE.bg} rx={8} />
        {/* Left Panel */}
        <rect x={12} y={12} width={320} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          {dist === 'cauchy' ? '样本均值 X̄ₙ 密度（恒为 Cauchy，不收缩）' : `标准化和 Zₙ 分布 vs. N(0,1)（n=${n}）`}
        </text>
        {/* Left grid */}
        {[-3, -2, -1, 0, 1, 2, 3].map((gx) => (
          <g key={`lx-${gx}`}>
            <line x1={mapLX(gx)} y1={L.y0} x2={mapLX(gx)} y2={L.y1} stroke={PALETTE.grid} strokeWidth={gx === 0 ? 1.2 : 0.7} />
            <text x={mapLX(gx)} y={L.y1 + 14} textAnchor="middle" fontSize={9.5} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {gx}
            </text>
          </g>
        ))}
        {[0, 0.2, 0.4, 0.6].map((gy) => (
          <g key={`ly-${gy}`}>
            <line x1={L.x0} y1={mapLY(gy)} x2={L.x1} y2={mapLY(gy)} stroke={PALETTE.grid} strokeWidth={0.7} />
            <text x={L.x0 - 6} y={mapLY(gy) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {fmt(gy, 1)}
            </text>
          </g>
        ))}
        {/* Bernoulli bars */}
        {dist === 'bernoulli' &&
          computed.bars.map((b, idx) => {
            const xLeft = mapLX(b.x - b.w / 2);
            const xRight = mapLX(b.x + b.w / 2);
            const topY = mapLY(b.h);
            return (
              <rect
                key={idx}
                x={Math.max(L.x0, xLeft)}
                y={topY}
                width={Math.max(1.5, Math.min(L.x1, xRight) - Math.max(L.x0, xLeft))}
                height={Math.max(0, L.y1 - topY)}
                fill={PALETTE.blue}
                fillOpacity={0.35}
                stroke={PALETTE.blue}
                strokeWidth={0.9}
              />
            );
          })}
        {/* Continuous density */}
        {dist !== 'bernoulli' && (
          <path
            d={pointsToPath(computed.densityPts.map(([z, y]) => [mapLX(z), mapLY(y)]))}
            fill="none"
            stroke={dist === 'cauchy' ? PALETTE.red : PALETTE.blue}
            strokeWidth={2.4}
          />
        )}
        {/* Standard normal reference */}
        <path
          d={pointsToPath(computed.gaussPts.map(([z, y]) => [mapLX(z), mapLY(y)]))}
          fill="none"
          stroke={PALETTE.green}
          strokeWidth={1.8}
          strokeDasharray="5 3"
        />
        {/* Left legend */}
        <g transform="translate(178, 42)">
          <line x1={0} y1={4} x2={16} y2={4} stroke={dist === 'cauchy' ? PALETTE.red : PALETTE.blue} strokeWidth={2.4} />
          <text x={20} y={8} fontSize={9.5} fill={PALETTE.ink}>
            {dist === 'cauchy' ? 'Cauchy 均值' : '实际分布 Zₙ'}
          </text>
          <line x1={0} y1={18} x2={16} y2={18} stroke={PALETTE.green} strokeWidth={1.8} strokeDasharray="4 2" />
          <text x={20} y={22} fontSize={9.5} fill={PALETTE.green}>
            N(0,1) 极限
          </text>
        </g>

        {/* Right Panel: Characteristic function modulus */}
        <rect x={346} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={358} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          特征函数模 |φ(t)| vs. 高斯包络 e^(−t²/2)
        </text>
        {[-4, -2, 0, 2, 4].map((gt) => (
          <g key={`rx-${gt}`}>
            <line x1={mapRX(gt)} y1={R.y0} x2={mapRX(gt)} y2={R.y1} stroke={PALETTE.grid} strokeWidth={gt === 0 ? 1.2 : 0.7} />
            <text x={mapRX(gt)} y={R.y1 + 14} textAnchor="middle" fontSize={9.5} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {gt}
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1.0].map((gv) => (
          <g key={`ry-${gv}`}>
            <line x1={R.x0} y1={mapRY(gv)} x2={R.x1} y2={mapRY(gv)} stroke={PALETTE.grid} strokeWidth={0.7} />
            <text x={R.x0 - 6} y={mapRY(gv) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {fmt(gv, 2)}
            </text>
          </g>
        ))}
        <path
          d={pointsToPath(computed.cfGaussPts.map(([t, v]) => [mapRX(t), mapRY(v)]))}
          fill="none"
          stroke={PALETTE.green}
          strokeWidth={1.8}
          strokeDasharray="5 3"
        />
        <path
          d={pointsToPath(computed.cfPts.map(([t, v]) => [mapRX(t), mapRY(v)]))}
          fill="none"
          stroke={dist === 'cauchy' ? PALETTE.red : PALETTE.blue}
          strokeWidth={2.4}
        />
        <circle cx={mapRX(0)} cy={mapRY(1)} r={3.5} fill={PALETTE.ink} />
        <g transform="translate(528, 42)">
          <line x1={0} y1={4} x2={16} y2={4} stroke={dist === 'cauchy' ? PALETTE.red : PALETTE.blue} strokeWidth={2.4} />
          <text x={20} y={8} fontSize={9.5} fill={PALETTE.ink}>
            {dist === 'cauchy' ? 'e^(−√n|t|)' : '|φ_{Zₙ}(t)|'}
          </text>
          <line x1={0} y1={18} x2={16} y2={18} stroke={PALETTE.green} strokeWidth={1.8} strokeDasharray="4 2" />
          <text x={20} y={22} fontSize={9.5} fill={PALETTE.green}>
            e^(−t²/2)
          </text>
        </g>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 2: ps-concentration — Markov / Chebyshev / Chernoff / Hoeffding Bounds
// ============================================================================

function PsConcentrationLab({ onJumpToExam }: LabWidgetProps) {
  const [n, setN] = useState<number>(40);
  const [p, setP] = useState<number>(0.15);
  const [eps, setEps] = useState<number>(0.15);

  const data = useMemo(() => {
    const epsMax = Math.min(0.45, 0.96 - p);
    const epsClamped = clamp(eps, 0.02, epsMax);

    const exactTail = (e: number): number => {
      const kMin = Math.ceil(n * (p + e) - 1e-10);
      let s = 0;
      for (let k = Math.max(0, kMin); k <= n; k++) {
        s += binomialPmf(n, k, p);
      }
      return Math.max(s, 1e-15);
    };
    const markov = (e: number) => Math.min(1, p / (p + e));
    const chebyshev = (e: number) => Math.min(1, (p * (1 - p)) / (n * e * e));
    const hoeffding = (e: number) => Math.min(1, Math.exp(-2 * n * e * e));
    const klDiv = (q: number, p0: number) => {
      if (q >= 1) return -Math.log(p0);
      if (q <= 0) return -Math.log(1 - p0);
      return q * Math.log(q / p0) + (1 - q) * Math.log((1 - q) / (1 - p0));
    };
    const chernoff = (e: number) => Math.min(1, Math.exp(-n * klDiv(p + e, p)));
    const bernstein = (e: number) => Math.min(1, Math.exp(-(n * e * e) / (2 * p * (1 - p) + (2 / 3) * e)));

    const series = {
      exact: [] as Array<[number, number]>,
      markov: [] as Array<[number, number]>,
      chebyshev: [] as Array<[number, number]>,
      hoeffding: [] as Array<[number, number]>,
      chernoff: [] as Array<[number, number]>,
    };

    const steps = 60;
    for (let i = 1; i <= steps; i++) {
      const e = 0.015 + ((i - 1) / (steps - 1)) * (epsMax - 0.015);
      series.exact.push([e, Math.log10(exactTail(e))]);
      series.markov.push([e, Math.log10(markov(e))]);
      series.chebyshev.push([e, Math.log10(chebyshev(e))]);
      series.hoeffding.push([e, Math.log10(hoeffding(e))]);
      series.chernoff.push([e, Math.log10(chernoff(e))]);
    }

    const atEps = {
      exact: exactTail(epsClamped),
      markov: markov(epsClamped),
      chebyshev: chebyshev(epsClamped),
      hoeffding: hoeffding(epsClamped),
      bernstein: bernstein(epsClamped),
      chernoff: chernoff(epsClamped),
      rateKL: klDiv(p + epsClamped, p),
      lamStar: Math.log(((p + epsClamped) * (1 - p)) / (p * Math.max(1e-6, 1 - p - epsClamped))),
    };

    // Chernoff exponent curve g(lambda) = -lambda*(p+eps) + ln(1-p + p*e^lambda)
    const lamMax = Math.max(2.5, Math.min(6, atEps.lamStar * 1.9));
    const mgfCurve: Array<[number, number]> = [];
    for (let i = 0; i <= 80; i++) {
      const lam = (i / 80) * lamMax;
      const val = -lam * (p + epsClamped) + Math.log(1 - p + p * Math.exp(lam));
      mgfCurve.push([lam, val]);
    }

    return { epsMax, epsClamped, series, atEps, mgfCurve, lamMax };
  }, [n, p, eps]);

  const L = { x0: 48, x1: 356, y0: 34, y1: 266 };
  const R = { x0: 416, x1: 660, y0: 34, y1: 266 };
  const yLogMin = -8;
  const mapLX = (e: number) => L.x0 + (e / data.epsMax) * (L.x1 - L.x0);
  const mapLY = (lg: number) => L.y1 - ((clamp(lg, yLogMin, 0) - yLogMin) / (0 - yLogMin)) * (L.y1 - L.y0);

  const mgfMin = Math.min(-0.08, -data.atEps.rateKL * 1.35);
  const mgfMax = 0.08;
  const mapRX = (lam: number) => R.x0 + (lam / data.lamMax) * (R.x1 - R.x0);
  const mapRY = (v: number) => R.y1 - ((clamp(v, mgfMin, mgfMax) - mgfMin) / (mgfMax - mgfMin)) * (R.y1 - R.y0);

  const fmtSci = (v: number) => (v >= 0.001 ? fmt(v, 4) : v.toExponential(2));

  return (
    <LabShell
      labId="ps-concentration"
      title="Markov / Chebyshev / Chernoff / Hoeffding 尾界对比实验台"
      subtitle="在 $S_n \\sim \\operatorname{Bin}(n, p)$ 上定量对比多项式尾界、Hoeffding 有界和与精确 KL–Chernoff 大偏差指数界"
      moduleTag="模块 2 · 极限定理与集中不等式"
      prediction={{
        question:
          '当成功概率 $p = 0.05$ 很小（稀疏事件，方差 $p(1-p)\\approx 0.0475 \\ll 1/4$）而偏差 $\\varepsilon = 0.15$ 时，Hoeffding 不等式 $\\exp(-2n\\varepsilon^2)$ 与 Chernoff 界 $\\exp(-n D_{\\mathrm{KL}}(p+\\varepsilon\\|p))$ 相比如何？',
        options: [
          'Hoeffding 永远比 Chernoff 更紧，因为它的常数 $2$ 最大',
          '两者完全重合，因为 Bernoulli 变量支持集长度均为 $1$',
          'Chernoff 界比 Hoeffding 紧指数倍，因为 Hoeffding 仅利用了区间长度 $[0,1]$ 的最坏方差 $1/4$，而 Chernoff 精确捕获了小方差 $p(1-p)$',
          'Chebyshev 不等式在稀疏事件中比两种指数界都更紧',
        ],
        correctIndex: 2,
        explanation:
          'Hoeffding 引理将 $[0,1]$ 上所有随机变量按最坏情况（$p=1/2$，方差 $1/4$）放缩为次高斯参数 $\\sigma^2=1/4$；当 $p\\ll 1/2$ 时真实方差远小于 $1/4$，因此按精确 MGF 优化的 Chernoff/Bernstein 指数衰减率 $D_{\\mathrm{KL}}(p+\\varepsilon\\|p)$ 显著大于 $2\\varepsilon^2$。',
      }}
      experimentPrompt="将 $p$ 从 $0.50$ 拖低至 $0.08$，观察左图中蓝色 Hoeffding 曲线与绿色 Chernoff 曲线如何迅速拉开数个数量级，并在右图查看 Cramér 率函数最优倾斜参数 $\\lambda^*$ 的极小值位置。"
      equations={[
        `$\\mathbb{P}(\\bar X_n - p \\ge ${fmt(data.epsClamped, 2)}) = ${fmtSci(data.atEps.exact)} \\;\\le\\; \\text{Chernoff } ${fmtSci(data.atEps.chernoff)} \\;\\le\\; \\text{Hoeffding } ${fmtSci(data.atEps.hoeffding)} \\;\\le\\; \\text{Chebyshev } ${fmtSci(data.atEps.chebyshev)}$`,
        `$D_{\\mathrm{KL}}(p+\\varepsilon\\|p) = ${fmt(data.atEps.rateKL, 4)} \\;\\text{vs.}\\; 2\\varepsilon^2 = ${fmt(2 * data.epsClamped * data.epsClamped, 4)},\\quad \\lambda^* = ${fmt(data.atEps.lamStar, 3)}$`,
      ]}
      stateSummary={`n=${n}, p=${fmt(p, 2)}, ε=${fmt(data.epsClamped, 2)}：精确尾概率 ${fmtSci(data.atEps.exact)}，Chernoff=${fmtSci(data.atEps.chernoff)}，Bernstein=${fmtSci(data.atEps.bernstein)}，Hoeffding=${fmtSci(data.atEps.hoeffding)}，Chebyshev=${fmtSci(data.atEps.chebyshev)}。`}
      examProblemId="ps-p-3"
      examLinkLabel="直达 2020 MGF 凸性上界真题"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setN(40);
        setP(0.15);
        setEps(0.15);
      }}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>样本量 n</span>
              <span className="lab-slider__val">{n}</span>
            </div>
            <input type="range" min={10} max={100} step={2} value={n} onChange={(e) => setN(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>概率 p</span>
              <span className="lab-slider__val">{fmt(p, 2)}</span>
            </div>
            <input type="range" min={0.05} max={0.5} step={0.01} value={p} onChange={(e) => setP(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>偏差阈值 ε</span>
              <span className="lab-slider__val">{fmt(data.epsClamped, 2)}</span>
            </div>
            <input
              type="range"
              min={0.03}
              max={Number(data.epsMax.toFixed(2))}
              step={0.01}
              value={data.epsClamped}
              onChange={(e) => setEps(Number(e.target.value))}
            />
          </label>
        </>
      }
    >
      <svg viewBox="0 0 680 300" width="680" height="300" role="img" aria-label="集中不等式对数尾界与Chernoff优化曲线图">
        <rect x={0} y={0} width={680} height={300} fill={PALETTE.bg} rx={8} />
        {/* Left Panel: log10 tail bounds */}
        <rect x={12} y={12} width={356} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          对数尾界 log₁₀ P(X̄ₙ − p ≥ ε) 对比（n={n}, p={fmt(p, 2)}）
        </text>
        {[0, -2, -4, -6, -8].map((lg) => (
          <g key={`lg-${lg}`}>
            <line x1={L.x0} y1={mapLY(lg)} x2={L.x1} y2={mapLY(lg)} stroke={PALETTE.grid} strokeWidth={0.7} />
            <text x={L.x0 - 6} y={mapLY(lg) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              10^{lg}
            </text>
          </g>
        ))}
        {[0.1, 0.2, 0.3, 0.4].filter((v) => v <= data.epsMax).map((ev) => (
          <g key={`ev-${ev}`}>
            <line x1={mapLX(ev)} y1={L.y0} x2={mapLX(ev)} y2={L.y1} stroke={PALETTE.grid} strokeWidth={0.7} />
            <text x={mapLX(ev)} y={L.y1 + 14} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {fmt(ev, 2)}
            </text>
          </g>
        ))}
        <path d={pointsToPath(data.series.markov.map(([e, v]) => [mapLX(e), mapLY(v)]))} fill="none" stroke={PALETTE.muted} strokeWidth={1.5} strokeDasharray="3 3" />
        <path d={pointsToPath(data.series.chebyshev.map(([e, v]) => [mapLX(e), mapLY(v)]))} fill="none" stroke={PALETTE.amber} strokeWidth={1.8} />
        <path d={pointsToPath(data.series.hoeffding.map(([e, v]) => [mapLX(e), mapLY(v)]))} fill="none" stroke={PALETTE.blue} strokeWidth={2.0} />
        <path d={pointsToPath(data.series.chernoff.map(([e, v]) => [mapLX(e), mapLY(v)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.2} />
        <path d={pointsToPath(data.series.exact.map(([e, v]) => [mapLX(e), mapLY(v)]))} fill="none" stroke={PALETTE.red} strokeWidth={2.3} strokeDasharray="5 2" />
        {/* Selected epsilon vertical marker */}
        <line x1={mapLX(data.epsClamped)} y1={L.y0} x2={mapLX(data.epsClamped)} y2={L.y1} stroke={PALETTE.ink} strokeWidth={1.1} strokeDasharray="2 2" />
        <circle cx={mapLX(data.epsClamped)} cy={mapLY(Math.log10(data.atEps.chernoff))} r={3.5} fill={PALETTE.green} />
        <circle cx={mapLX(data.epsClamped)} cy={mapLY(Math.log10(data.atEps.hoeffding))} r={3.5} fill={PALETTE.blue} />
        <circle cx={mapLX(data.epsClamped)} cy={mapLY(Math.log10(data.atEps.exact))} r={3.5} fill={PALETTE.red} />
        {/* Legend */}
        <g transform="translate(56, 204)">
          <rect x={-4} y={-8} width={116} height={64} fill={PALETTE.bg} fillOpacity={0.88} stroke={PALETTE.border} rx={4} />
          <text x={4} y={4} fontSize={8.8} fill={PALETTE.muted}>--- Markov</text>
          <text x={4} y={16} fontSize={8.8} fill={PALETTE.amber}>— Chebyshev</text>
          <text x={4} y={28} fontSize={8.8} fill={PALETTE.blue}>— Hoeffding</text>
          <text x={4} y={40} fontSize={8.8} fill={PALETTE.green}>— Chernoff (KL)</text>
          <text x={4} y={52} fontSize={8.8} fill={PALETTE.red}>- - 精确二项尾</text>
        </g>

        {/* Right Panel: Chernoff exponent optimization */}
        <rect x={378} y={12} width={290} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={390} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          Chernoff 指数优化 Λ(λ) − λ(p+ε)
        </text>
        <line x1={R.x0} y1={mapRY(0)} x2={R.x1} y2={mapRY(0)} stroke={PALETTE.ink} strokeWidth={0.9} strokeDasharray="3 3" />
        <path
          d={pointsToPath(data.mgfCurve.map(([lam, val]) => [mapRX(lam), mapRY(val)]))}
          fill="none"
          stroke={PALETTE.green}
          strokeWidth={2.4}
        />
        <line
          x1={mapRX(data.atEps.lamStar)}
          y1={mapRY(0)}
          x2={mapRX(data.atEps.lamStar)}
          y2={mapRY(-data.atEps.rateKL)}
          stroke={PALETTE.red}
          strokeWidth={1.6}
          strokeDasharray="3 2"
        />
        <circle cx={mapRX(data.atEps.lamStar)} cy={mapRY(-data.atEps.rateKL)} r={4.5} fill={PALETTE.red} />
        <text x={mapRX(data.atEps.lamStar)} y={Math.max(R.y0 + 18, mapRY(-data.atEps.rateKL) - 10)} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={PALETTE.red} fontFamily={MONO_FONT}>
          −D_KL = {fmt(-data.atEps.rateKL, 3)}
        </text>
        <text x={R.x0 + (R.x1 - R.x0) / 2} y={R.y1 + 16} textAnchor="middle" fontSize={9.5} fill={PALETTE.muted} fontFamily={MONO_FONT}>
          指数倾斜参数 λ（最优 λ* = {fmt(data.atEps.lamStar, 2)}）
        </text>
        <text x={R.x0 - 6} y={mapRY(0) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
          0
        </text>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 3: ps-markov-bm — Markov Mixing Spectral Gap & Brownian Reflection
// ============================================================================

function PsMarkovBmLab({ onJumpToExam }: LabWidgetProps) {
  const [mode, setMode] = useState<'markov' | 'brownian'>('markov');
  const [q, setQ] = useState<number>(0.12);
  const [laziness, setLaziness] = useState<number>(0.2);
  const [barrierA, setBarrierA] = useState<number>(1.2);
  const [seedIdx, setSeedIdx] = useState<number>(0);

  const markovData = useMemo(() => {
    // Reversible 3-state chain P = (1-laziness)*P_base + laziness*I
    const qEff = (1 - laziness) * q;
    const P = [
      [1 - qEff, qEff, 0],
      [qEff, 1 - 2 * qEff, qEff],
      [0, qEff, 1 - qEff],
    ];
    const lam1 = 1;
    const lam2 = 1 - qEff;
    const lam3 = 1 - 3 * qEff;
    const lamStar = Math.max(Math.abs(lam2), Math.abs(lam3));
    const spectralGap = 1 - lamStar;
    const tRel = spectralGap > 1e-6 ? 1 / spectralGap : Infinity;

    const maxStep = 40;
    let distVec = [1, 0, 0];
    const tvPts: Array<[number, number]> = [];
    const boundPts: Array<[number, number]> = [];
    let tMix = maxStep;
    let foundMix = false;
    for (let t = 0; t <= maxStep; t++) {
      const tv = 0.5 * (Math.abs(distVec[0] - 1 / 3) + Math.abs(distVec[1] - 1 / 3) + Math.abs(distVec[2] - 1 / 3));
      tvPts.push([t, tv]);
      boundPts.push([t, Math.min(1, 0.5 * Math.SQRT2 * Math.pow(lamStar, t))]);
      if (!foundMix && tv <= 0.25) {
        tMix = t;
        foundMix = true;
      }
      const next = [0, 0, 0];
      for (let j = 0; j < 3; j++) {
        next[j] = distVec[0] * P[0][j] + distVec[1] * P[1][j] + distVec[2] * P[2][j];
      }
      distVec = next;
    }

    return { qEff, lam1, lam2, lam3, lamStar, spectralGap, tRel, tvPts, boundPts, tMix, foundMix };
  }, [q, laziness]);

  const bmData = useMemo(() => {
    // Deterministic pseudo-random Brownian path on [0, 2.5] using Box-Muller from LCG
    let s = 135791 + seedIdx * 9973;
    const rand = () => {
      s = (1664525 * s + 1013904223) >>> 0;
      return (s + 0.5) / 4294967296;
    };
    const T = 2.5;
    const N = 200;
    const dt = T / N;
    const sqrtDt = Math.sqrt(dt);
    const path: Array<[number, number]> = [[0, 0]];
    let b = 0;
    let hitIdx = -1;
    for (let i = 1; i <= N; i++) {
      const u1 = Math.max(1e-7, rand());
      const u2 = rand();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      b += z * sqrtDt;
      path.push([i * dt, b]);
      if (hitIdx === -1 && b >= barrierA) hitIdx = i;
    }
    const reflected: Array<[number, number]> = [];
    if (hitIdx !== -1) {
      for (let i = hitIdx; i <= N; i++) {
        reflected.push([path[i][0], 2 * barrierA - path[i][1]]);
      }
    }
    // Exact reflection CDF P(tau_a <= t) = 2*(1 - Phi(a/sqrt(t)))
    const cdfPts: Array<[number, number]> = [];
    for (let i = 1; i <= 100; i++) {
      const t = (i / 100) * 4.0;
      const prob = 2 * (1 - normalCdf(barrierA / Math.sqrt(t)));
      cdfPts.push([t, prob]);
    }
    const eTau2Side = barrierA * barrierA;
    const eTauSq2Side = (5 / 3) * Math.pow(barrierA, 4);
    const hitProbT = 2 * (1 - normalCdf(barrierA / Math.sqrt(T)));
    return { T, path, reflected, hitIdx, cdfPts, eTau2Side, eTauSq2Side, hitProbT };
  }, [barrierA, seedIdx]);

  // SVG maps
  const L = { x0: 44, x1: 322, y0: 36, y1: 266 };
  const R = { x0: 392, x1: 658, y0: 36, y1: 266 };

  return (
    <LabShell
      labId="ps-markov-bm"
      title="马尔可夫链谱隙混合时间 t_mix 与布朗运动反射原理"
      subtitle="双模式交互：切换「可逆链谱隙与 TV 混合」或「布朗运动反射原理与 2026 首出时二阶矩」"
      moduleTag="模块 3 · 鞅、马尔可夫链与布朗运动"
      prediction={{
        question:
          '对标准布朗运动 $B_t$ 从原点出发离开双侧区间 $(-a, a)$ 的首出时 $\\tau_a = \\inf\\{t\\ge 0:|B_t|=a\\}$，已知 $\\mathbb{E}[\\tau_a]=a^2$，则二阶矩 $\\mathbb{E}[\\tau_a^2]$ 与方差 $\\operatorname{Var}(\\tau_a)$ 分别是多少？',
        options: [
          '$\\mathbb{E}[\\tau_a^2] = a^4$（$\\tau_a$ 为确定值）',
          '$\\mathbb{E}[\\tau_a^2] = 2a^4$，$\\operatorname{Var}(\\tau_a) = a^4$（与指数分布相同）',
          '$\\mathbb{E}[\\tau_a^2] = \\frac{5}{3}a^4$，$\\operatorname{Var}(\\tau_a) = \\frac{2}{3}a^4$',
          '$\\mathbb{E}[\\tau_a^2] = \\infty$（二阶矩发散）',
        ],
        correctIndex: 2,
        explanation:
          '由 2026 半决赛第 4 题：构造四次多项式鞅 $M_t = B_t^4 - 6t B_t^2 + 3t^2$（或将指数鞅 $\\mathbb{E}[\\cosh(\\lambda B_{\\tau_a})e^{-\\lambda^2\\tau_a/2}]=1$ 展至 $\\lambda^4$ 阶），由可选停时定理立得 $a^4 - 6a^2\\mathbb{E}[\\tau_a] + 3\\mathbb{E}[\\tau_a^2] = 0 \\implies \\mathbb{E}[\\tau_a^2] = \\frac{5}{3}a^4$，方差 $\\operatorname{Var}(\\tau_a)=\\frac{2}{3}a^4$。',
      }}
      experimentPrompt="在「马尔可夫链混合」模式下把跨态概率 $q$ 调小至 $0.05$，观察谱隙 $\\gamma_*$ 缩小如何让混合时间 $t_{\\text{mix}}$ 急剧拉长；再切换至「布朗运动反射」，点击换轨并拖动势垒 $a$ 验证镜像反射与 $\\mathbb{E}[\\tau_a^2]=\\frac{5}{3}a^4$。"
      equations={
        mode === 'markov'
          ? [
              `$\\lambda_1=1,\\; \\lambda_2=${fmt(markovData.lam2, 3)},\\; \\lambda_3=${fmt(markovData.lam3, 3)},\\quad \\gamma_* = 1-\\lambda_* = ${fmt(markovData.spectralGap, 3)},\\; t_{\\text{rel}} = ${fmt(markovData.tRel, 1)}$`,
              `$d(t)=\\|\\delta_1 P^t - \\pi\\|_{\\text{TV}} \\le \\frac{\\sqrt{2}}{2}\\lambda_*^t,\\quad t_{\\text{mix}}(1/4) ${markovData.foundMix ? `= ${markovData.tMix}` : '> 40'}$`,
            ]
          : [
              `$\\mathbb{P}\\!\\left(\\sup_{0\\le s\\le T}B_s \\ge a\\right) = 2\\mathbb{P}(B_T\\ge a) = 2\\big(1-\\Phi(a/\\sqrt{T})\\big) = ${fmt(bmData.hitProbT, 3)}\\;(T=2.5)$`,
              `$\\text{双侧首出时 }\\tau_a:\\; \\mathbb{E}[\\tau_a] = a^2 = ${fmt(bmData.eTau2Side, 2)},\\; \\mathbb{E}[\\tau_a^2] = \\frac{5}{3}a^4 = ${fmt(bmData.eTauSq2Side, 2)}$`,
            ]
      }
      stateSummary={
        mode === 'markov'
          ? `3态可逆链：有效跨态率 q_eff=${fmt(markovData.qEff, 3)}，谱隙 γ*=${fmt(markovData.spectralGap, 3)}，弛豫时间 t_rel=${fmt(markovData.tRel, 1)}，混合时间 t_mix(1/4)${markovData.foundMix ? `=${markovData.tMix}` : '>40'}。`
          : `布朗运动势垒 a=${fmt(barrierA, 2)}：T=2.5 内击中概率=${fmt(bmData.hitProbT, 3)}；双侧区间 (−a,a) 首出时均值 ${fmt(bmData.eTau2Side, 2)}、二阶矩 ${fmt(bmData.eTauSq2Side, 2)}。`
      }
      examProblemId={mode === 'markov' ? 'ps-p-6' : 'ps-p-5'}
      examLinkLabel={mode === 'markov' ? '直达 2022 Doeblin 混合真题' : '直达 2026 布朗首出时真题'}
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setQ(0.12);
        setLaziness(0.2);
        setBarrierA(1.2);
        setSeedIdx(0);
      }}
      controls={
        <>
          <div className="btn-group">
            <button
              type="button"
              className={`btn btn--xs ${mode === 'markov' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('markov')}
            >
              马尔可夫链谱隙混合
            </button>
            <button
              type="button"
              className={`btn btn--xs ${mode === 'brownian' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('brownian')}
            >
              布朗运动反射与首出时
            </button>
          </div>
          {mode === 'markov' ? (
            <>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>通道跃迁率 q</span>
                  <span className="lab-slider__val">{fmt(q, 2)}</span>
                </div>
                <input type="range" min={0.03} max={0.45} step={0.01} value={q} onChange={(e) => setQ(Number(e.target.value))} />
              </label>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>惰性滞留系数 α</span>
                  <span className="lab-slider__val">{fmt(laziness, 2)}</span>
                </div>
                <input type="range" min={0} max={0.6} step={0.02} value={laziness} onChange={(e) => setLaziness(Number(e.target.value))} />
              </label>
            </>
          ) : (
            <>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>势垒高度 a</span>
                  <span className="lab-slider__val">{fmt(barrierA, 2)}</span>
                </div>
                <input type="range" min={0.6} max={2.2} step={0.05} value={barrierA} onChange={(e) => setBarrierA(Number(e.target.value))} />
              </label>
              <button type="button" className="btn btn--xs btn--secondary" onClick={() => setSeedIdx((v) => (v + 1) % 12)}>
                换一条样本轨线 (#{seedIdx + 1})
              </button>
            </>
          )}
        </>
      }
    >
      <svg viewBox="0 0 680 300" width="680" height="300" role="img" aria-label="马尔可夫链混合时间与布朗运动反射原理图">
        <rect x={0} y={0} width={680} height={300} fill={PALETTE.bg} rx={8} />
        {mode === 'markov' ? (
          <>
            {/* Left: 3-state chain + spectrum */}
            <rect x={12} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              三态可逆链转移图与特征值谱（π = 1/3,1/3,1/3）
            </text>
            {/* 3 states */}
            {[
              { id: '1', x: 76, y: 112 },
              { id: '2', x: 173, y: 112 },
              { id: '3', x: 270, y: 112 },
            ].map((st) => (
              <g key={st.id}>
                <circle cx={st.x} cy={st.y} r={22} fill={st.id === '1' ? '#E4EEF8' : PALETTE.bg} stroke={st.id === '1' ? PALETTE.blue : PALETTE.ink} strokeWidth={2} />
                <text x={st.x} y={st.y + 4} textAnchor="middle" fontSize={13} fontWeight={700} fill={PALETTE.ink} fontFamily={MONO_FONT}>
                  {st.id}
                </text>
              </g>
            ))}
            {/* Edges */}
            <line x1={99} y1={105} x2={150} y2={105} stroke={PALETTE.blue} strokeWidth={2} />
            <line x1={150} y1={119} x2={99} y2={119} stroke={PALETTE.blue} strokeWidth={2} />
            <line x1={196} y1={105} x2={247} y2={105} stroke={PALETTE.blue} strokeWidth={2} />
            <line x1={247} y1={119} x2={196} y2={119} stroke={PALETTE.blue} strokeWidth={2} />
            <text x={124} y={98} textAnchor="middle" fontSize={9.5} fill={PALETTE.blue} fontFamily={MONO_FONT}>
              {fmt(markovData.qEff, 2)}
            </text>
            <text x={222} y={98} textAnchor="middle" fontSize={9.5} fill={PALETTE.blue} fontFamily={MONO_FONT}>
              {fmt(markovData.qEff, 2)}
            </text>
            <text x={76} y={76} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              自环 {fmt(1 - markovData.qEff, 2)}
            </text>
            <text x={173} y={76} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              自环 {fmt(1 - 2 * markovData.qEff, 2)}
            </text>
            <text x={270} y={76} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              自环 {fmt(1 - markovData.qEff, 2)}
            </text>

            {/* Eigenvalue number line [-1, 1] */}
            <text x={24} y={182} fontSize={10.5} fontWeight={700} fill={PALETTE.ink}>
              转移矩阵特征值分布（谱隙 γ* = {fmt(markovData.spectralGap, 3)}）
            </text>
            <line x1={42} y1={218} x2={304} y2={218} stroke={PALETTE.ink} strokeWidth={1.4} />
            {[-1, -0.5, 0, 0.5, 1].map((v) => {
              const px = 42 + ((v + 1) / 2) * 262;
              return (
                <g key={`ev-${v}`}>
                  <line x1={px} y1={213} x2={px} y2={223} stroke={PALETTE.ink} strokeWidth={1} />
                  <text x={px} y={238} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                    {v}
                  </text>
                </g>
              );
            })}
            {/* Spectral gap bracket */}
            <rect
              x={42 + ((markovData.lamStar + 1) / 2) * 262}
              y={208}
              width={Math.max(2, ((1 - markovData.lamStar) / 2) * 262)}
              height={20}
              fill={PALETTE.green}
              fillOpacity={0.22}
            />
            {[
              { v: markovData.lam1, lbl: 'λ₁', col: PALETTE.ink },
              { v: markovData.lam2, lbl: 'λ₂', col: PALETTE.red },
              { v: markovData.lam3, lbl: 'λ₃', col: PALETTE.blue },
            ].map((e) => {
              const px = 42 + ((clamp(e.v, -1, 1) + 1) / 2) * 262;
              return (
                <g key={e.lbl}>
                  <circle cx={px} cy={218} r={5} fill={e.col} />
                  <text x={px} y={202} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={e.col} fontFamily={MONO_FONT}>
                    {e.lbl}
                  </text>
                </g>
              );
            })}

            {/* Right: TV distance decay */}
            <rect x={346} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={358} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              全变差距离 d(t) = ‖δ₁Pᵗ − π‖_TV 指数衰减
            </text>
            {[0, 0.25, 0.5, 0.75, 1.0].map((v) => {
              const py = R.y1 - v * (R.y1 - R.y0);
              return (
                <g key={`tv-${v}`}>
                  <line
                    x1={R.x0}
                    y1={py}
                    x2={R.x1}
                    y2={py}
                    stroke={v === 0.25 ? PALETTE.red : PALETTE.grid}
                    strokeWidth={v === 0.25 ? 1.1 : 0.7}
                    strokeDasharray={v === 0.25 ? '4 3' : undefined}
                  />
                  <text x={R.x0 - 6} y={py + 3} textAnchor="end" fontSize={9} fill={v === 0.25 ? PALETTE.red : PALETTE.muted} fontFamily={MONO_FONT}>
                    {fmt(v, 2)}
                  </text>
                </g>
              );
            })}
            {[0, 10, 20, 30, 40].map((t) => {
              const px = R.x0 + (t / 40) * (R.x1 - R.x0);
              return (
                <g key={`st-${t}`}>
                  <line x1={px} y1={R.y0} x2={px} y2={R.y1} stroke={PALETTE.grid} strokeWidth={0.7} />
                  <text x={px} y={R.y1 + 14} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                    {t}
                  </text>
                </g>
              );
            })}
            <path
              d={pointsToPath(markovData.boundPts.map(([t, v]) => [R.x0 + (t / 40) * (R.x1 - R.x0), R.y1 - v * (R.y1 - R.y0)]))}
              fill="none"
              stroke={PALETTE.amber}
              strokeWidth={1.8}
              strokeDasharray="5 3"
            />
            <path
              d={pointsToPath(markovData.tvPts.map(([t, v]) => [R.x0 + (t / 40) * (R.x1 - R.x0), R.y1 - v * (R.y1 - R.y0)]))}
              fill="none"
              stroke={PALETTE.blue}
              strokeWidth={2.4}
            />
            {markovData.foundMix && (
              <g>
                <line
                  x1={R.x0 + (markovData.tMix / 40) * (R.x1 - R.x0)}
                  y1={R.y0}
                  x2={R.x0 + (markovData.tMix / 40) * (R.x1 - R.x0)}
                  y2={R.y1}
                  stroke={PALETTE.green}
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
                <circle
                  cx={R.x0 + (markovData.tMix / 40) * (R.x1 - R.x0)}
                  cy={R.y1 - 0.25 * (R.y1 - R.y0)}
                  r={4.2}
                  fill={PALETTE.green}
                />
                <text
                  x={Math.min(R.x1 - 36, R.x0 + (markovData.tMix / 40) * (R.x1 - R.x0) + 6)}
                  y={R.y1 - 0.25 * (R.y1 - R.y0) - 8}
                  fontSize={9.5}
                  fontWeight={700}
                  fill={PALETTE.green}
                  fontFamily={MONO_FONT}
                >
                  t_mix={markovData.tMix}
                </text>
              </g>
            )}
          </>
        ) : (
          <>
            {/* Left: Brownian sample path + reflected path */}
            <rect x={12} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              布朗运动路径与过势垒 a={fmt(barrierA, 2)} 后的对称反射
            </text>
            {(() => {
              const yMin = -2.6;
              const yMax = Math.max(2.8, barrierA * 2.1);
              const mx = (t: number) => L.x0 + (t / bmData.T) * (L.x1 - L.x0);
              const my = (y: number) => L.y1 - ((clamp(y, yMin, yMax) - yMin) / (yMax - yMin)) * (L.y1 - L.y0);
              return (
                <>
                  <line x1={L.x0} y1={my(0)} x2={L.x1} y2={my(0)} stroke={PALETTE.muted} strokeWidth={0.9} />
                  <line x1={L.x0} y1={my(barrierA)} x2={L.x1} y2={my(barrierA)} stroke={PALETTE.red} strokeWidth={1.5} strokeDasharray="5 3" />
                  <line x1={L.x0} y1={my(-barrierA)} x2={L.x1} y2={my(-barrierA)} stroke={PALETTE.amber} strokeWidth={1} strokeDasharray="3 3" />
                  <text x={L.x0 + 4} y={my(barrierA) - 5} fontSize={9.5} fontWeight={700} fill={PALETTE.red} fontFamily={MONO_FONT}>
                    +a = {fmt(barrierA, 2)}
                  </text>
                  <text x={L.x0 + 4} y={my(-barrierA) + 12} fontSize={9} fill={PALETTE.amber} fontFamily={MONO_FONT}>
                    −a
                  </text>
                  <path d={pointsToPath(bmData.path.map(([t, y]) => [mx(t), my(y)]))} fill="none" stroke={PALETTE.blue} strokeWidth={1.9} />
                  {bmData.reflected.length > 1 && (
                    <>
                      <path
                        d={pointsToPath(bmData.reflected.map(([t, y]) => [mx(t), my(y)]))}
                        fill="none"
                        stroke={PALETTE.red}
                        strokeWidth={1.8}
                        strokeDasharray="4 2"
                      />
                      <circle cx={mx(bmData.path[bmData.hitIdx][0])} cy={my(barrierA)} r={4} fill={PALETTE.red} />
                      <text x={mx(bmData.path[bmData.hitIdx][0]) + 5} y={my(barrierA) - 6} fontSize={9} fontWeight={700} fill={PALETTE.red} fontFamily={MONO_FONT}>
                        τₐ
                      </text>
                    </>
                  )}
                </>
              );
            })()}
            {/* Right: exact reflection CDF */}
            <rect x={346} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={358} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              反射原理精确击中概率 P(τₐ ≤ t) = 2(1−Φ(a/√t))
            </text>
            {[0, 0.25, 0.5, 0.75, 1].map((v) => {
              const py = R.y1 - v * (R.y1 - R.y0);
              return (
                <g key={`bc-${v}`}>
                  <line x1={R.x0} y1={py} x2={R.x1} y2={py} stroke={PALETTE.grid} strokeWidth={0.7} />
                  <text x={R.x0 - 6} y={py + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                    {fmt(v, 2)}
                  </text>
                </g>
              );
            })}
            {[0, 1, 2, 3, 4].map((t) => {
              const px = R.x0 + (t / 4) * (R.x1 - R.x0);
              return (
                <g key={`bt-${t}`}>
                  <line x1={px} y1={R.y0} x2={px} y2={R.y1} stroke={PALETTE.grid} strokeWidth={0.7} />
                  <text x={px} y={R.y1 + 14} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                    t={t}
                  </text>
                </g>
              );
            })}
            <path
              d={pointsToPath(bmData.cdfPts.map(([t, pVal]) => [R.x0 + (t / 4) * (R.x1 - R.x0), R.y1 - pVal * (R.y1 - R.y0)]))}
              fill="none"
              stroke={PALETTE.green}
              strokeWidth={2.4}
            />
            <circle cx={R.x0 + (2.5 / 4) * (R.x1 - R.x0)} cy={R.y1 - bmData.hitProbT * (R.y1 - R.y0)} r={4.5} fill={PALETTE.red} />
            <text
              x={R.x0 + (2.5 / 4) * (R.x1 - R.x0) - 6}
              y={R.y1 - bmData.hitProbT * (R.y1 - R.y0) - 10}
              textAnchor="end"
              fontSize={9.5}
              fontWeight={700}
              fill={PALETTE.red}
              fontFamily={MONO_FONT}
            >
              P(τₐ≤2.5)={fmt(bmData.hitProbT, 3)}
            </text>
          </>
        )}
      </svg>
    </LabShell>
  );
}

export const YAU_LABS_PART1: Record<string, ComponentType<LabWidgetProps>> = {
  'ps-clt-conv': PsCltConvLab,
  'ps-concentration': PsConcentrationLab,
  'ps-markov-bm': PsMarkovBmLab,
};
