import { useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { LabShell } from './LabShell';
import type { LabWidgetProps } from './YauLabsPart1';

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

// Acklam-style rational inverse standard normal CDF
function normalInvCdf(pVal: number): number {
  const p = clamp(pVal, 1e-9, 1 - 1e-9);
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
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416,
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

// ============================================================================
// LAB 4: ps-cr-mle — Fisher Information Curvature, CRLB & Log-Likelihood MLE
// ============================================================================

type CrModel = 'poisson' | 'bernoulli' | 'normal';

function PsCrMleLab({ onJumpToExam }: LabWidgetProps) {
  const [model, setModel] = useState<CrModel>('poisson');
  const [n, setN] = useState<number>(20);
  const [theta, setTheta] = useState<number>(2.0);

  const cfg = useMemo(() => {
    if (model === 'poisson') {
      const th = clamp(theta, 0.5, 5.0);
      const tMin = 0.2;
      const tMax = 5.5;
      const i1 = 1 / th;
      const inVal = n * i1;
      const crlb = 1 / inVal;
      // Suboptimal unbiased estimator for Poisson(lambda): sample variance S^2 has Var = lambda/n + 2*lambda^2/(n-1)
      const altVar = th / n + (2 * th * th) / Math.max(1, n - 1);
      const ll = (t: number) => n * (th * Math.log(t / th) - (t - th));
      return {
        th,
        tMin,
        tMax,
        i1,
        inVal,
        crlb,
        altVar,
        altLabel: '样本方差 S²（无偏但非充分）',
        sym: '\\lambda',
        ll,
        crlbFn: (t: number) => t / n,
        altFn: (t: number) => t / n + (2 * t * t) / Math.max(1, n - 1),
      };
    }
    if (model === 'bernoulli') {
      const th = clamp(theta, 0.12, 0.88);
      const tMin = 0.04;
      const tMax = 0.96;
      const i1 = 1 / (th * (1 - th));
      const inVal = n * i1;
      const crlb = 1 / inVal;
      // Weighted unbiased estimator with unequal weights (first half weight 1.5/n, second half 0.5/n => sum w_i^2 = 1.25/n)
      const altFactor = 1.45;
      const altVar = altFactor * crlb;
      const ll = (t: number) => n * (th * Math.log(t / th) + (1 - th) * Math.log((1 - t) / (1 - th)));
      return {
        th,
        tMin,
        tMax,
        i1,
        inVal,
        crlb,
        altVar,
        altLabel: '非等权线性无偏估计',
        sym: 'p',
        ll,
        crlbFn: (t: number) => (t * (1 - t)) / n,
        altFn: (t: number) => (altFactor * t * (1 - t)) / n,
      };
    }
    // Normal(mu, sigma^2=1.5^2)
    const sigma2 = 2.25;
    const th = clamp(theta, -1.8, 1.8);
    const tMin = -2.4;
    const tMax = 2.4;
    const i1 = 1 / sigma2;
    const inVal = n * i1;
    const crlb = sigma2 / n;
    // Sample median asymptotic variance (pi/2) * sigma^2 / n
    const altVar = (Math.PI / 2) * crlb;
    const ll = (t: number) => (-0.5 * n * (t - th) * (t - th)) / sigma2;
    return {
      th,
      tMin,
      tMax,
      i1,
      inVal,
      crlb,
      altVar,
      altLabel: '样本中位数（渐近方差 π/2·CRLB）',
      sym: '\\mu',
      ll,
      crlbFn: () => crlb,
      altFn: () => altVar,
    };
  }, [model, n, theta]);

  const plots = useMemo(() => {
    const llPts: Array<[number, number]> = [];
    const quadPts: Array<[number, number]> = [];
    const crPts: Array<[number, number]> = [];
    const altPts: Array<[number, number]> = [];
    let maxVar = 0.01;
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const t = cfg.tMin + (i / steps) * (cfg.tMax - cfg.tMin);
      llPts.push([t, cfg.ll(t)]);
      quadPts.push([t, -0.5 * cfg.inVal * (t - cfg.th) * (t - cfg.th)]);
      const cv = cfg.crlbFn(t);
      const av = cfg.altFn(t);
      crPts.push([t, cv]);
      altPts.push([t, av]);
      maxVar = Math.max(maxVar, av);
    }
    return { llPts, quadPts, crPts, altPts, maxVar };
  }, [cfg]);

  const L = { x0: 46, x1: 318, y0: 36, y1: 264 };
  const R = { x0: 392, x1: 658, y0: 36, y1: 264 };
  const mapLX = (t: number) => L.x0 + ((t - cfg.tMin) / (cfg.tMax - cfg.tMin)) * (L.x1 - L.x0);
  const llFloor = -10;
  const mapLY = (v: number) => L.y1 - ((clamp(v, llFloor, 0.5) - llFloor) / (0.5 - llFloor)) * (L.y1 - L.y0);
  const mapRX = (t: number) => R.x0 + ((t - cfg.tMin) / (cfg.tMax - cfg.tMin)) * (R.x1 - R.x0);
  const mapRY = (v: number) => R.y1 - (clamp(v, 0, plots.maxVar * 1.1) / (plots.maxVar * 1.1)) * (R.y1 - R.y0);

  const effPct = (cfg.crlb / cfg.altVar) * 100;

  return (
    <LabShell
      labId="ps-cr-mle"
      title="Fisher 信息曲率、Cramér–Rao 方差下界与对数似然 MLE"
      subtitle="探索对数似然函数在 MLE 处的负二阶导曲率 $I_n(\\theta)$ 如何直接决定任何无偏估计量不可突破的方差下界"
      moduleTag="模块 4 · 点估计与 Fisher 信息"
      prediction={{
        question:
          '设 $X_1,\\dots,X_n \\stackrel{\\text{i.i.d.}}{\\sim} \\operatorname{Poisson}(\\lambda)$。均值 $\\bar X$ 与样本方差 $S^2$ 都是 $\\lambda$ 的无偏估计。关于两者的方差与 Cramér–Rao 下界（CRLB），哪项正确？',
        options: [
          '两者都达到 Cramér–Rao 下界 $\\lambda/n$，因为两者都是无偏估计',
          '$\\bar X$ 严格达到 CRLB $= \\lambda/n$（唯一 UMVUE），而 $\\operatorname{Var}(S^2) = \\frac{\\lambda}{n} + \\frac{2\\lambda^2}{n-1} > \\frac{\\lambda}{n}$，且随 $\\lambda$ 增大效率显著下降',
          '样本方差 $S^2$ 在 $\\lambda > 1$ 时方差比 $\\bar X$ 更小',
          'Poisson 分布是离散分布，不存在 Fisher 信息与 Cramér–Rao 下界',
        ],
        correctIndex: 1,
        explanation:
          'Poisson 属于单参数正则指数族，得分函数 $\\partial_\\lambda\\ell_n = \\frac{n}{\\lambda}(\\bar X - \\lambda)$ 与 $\\bar X - \\lambda$ 线性相关，故 $\\bar X$ 严格取到 CRLB 等号 $= \\lambda/n$；而 $S^2$ 不是充分统计量 $\\sum X_i$ 的函数，由 Rao–Blackwell 定理其方差严格大于 $\\bar X$。',
      }}
      experimentPrompt="在 Poisson 模型中增大参数 $\\lambda$ 与样本量 $n$，观察左图对数似然凹峰曲率与二次近似 $-\\frac{1}{2}I_n(\\hat\\theta)(\\theta-\\hat\\theta)^2$ 的贴合度，并观察右图样本方差 $S^2$ 与 CRLB 下界的效率鸿沟。"
      equations={[
        `$I_1(${cfg.sym}) = ${fmt(cfg.i1, 3)},\\quad I_n(${cfg.sym}) = n I_1(${cfg.sym}) = ${fmt(cfg.inVal, 2)},\\quad \\mathrm{CRLB} = I_n(${cfg.sym})^{-1} = ${fmt(cfg.crlb, 4)}$`,
        `$\\operatorname{Var}(T_{\\text{alt}}) = ${fmt(cfg.altVar, 4)},\\quad \\text{相对效率 } e = \\frac{\\mathrm{CRLB}}{\\operatorname{Var}(T_{\\text{alt}})} = ${fmt(effPct, 1)}\\%$`,
      ]}
      stateSummary={`模型 ${model}，n=${n}，θ=${fmt(cfg.th, 2)}：单观测信息 I₁=${fmt(cfg.i1, 3)}，总信息 Iₙ=${fmt(cfg.inVal, 2)}，CRLB=${fmt(cfg.crlb, 4)}，对比估计方差=${fmt(cfg.altVar, 4)}（效率 ${fmt(effPct, 1)}%）。`}
      examProblemId="ps-p-7"
      examLinkLabel="直达 2022 UMVUE 真题"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setModel('poisson');
        setN(20);
        setTheta(2.0);
      }}
      controls={
        <>
          <div className="btn-group">
            {(['poisson', 'bernoulli', 'normal'] as CrModel[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn btn--xs ${model === m ? 'btn--primary' : 'btn--secondary'}`}
                onClick={() => {
                  setModel(m);
                  setTheta(m === 'poisson' ? 2.0 : m === 'bernoulli' ? 0.35 : 0.0);
                }}
              >
                {m === 'poisson' ? 'Poisson(λ)' : m === 'bernoulli' ? 'Bernoulli(p)' : 'Normal(μ, 1.5²)'}
              </button>
            ))}
          </div>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>样本量 n</span>
              <span className="lab-slider__val">{n}</span>
            </div>
            <input type="range" min={6} max={80} step={2} value={n} onChange={(e) => setN(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>参数值 {model === 'poisson' ? 'λ' : model === 'bernoulli' ? 'p' : 'μ'}</span>
              <span className="lab-slider__val">{fmt(cfg.th, 2)}</span>
            </div>
            <input
              type="range"
              min={model === 'poisson' ? 0.5 : model === 'bernoulli' ? 0.12 : -1.6}
              max={model === 'poisson' ? 4.8 : model === 'bernoulli' ? 0.88 : 1.6}
              step={model === 'bernoulli' ? 0.02 : 0.1}
              value={cfg.th}
              onChange={(e) => setTheta(Number(e.target.value))}
            />
          </label>
        </>
      }
    >
      <svg viewBox="0 0 680 300" width="680" height="300" role="img" aria-label="对数似然曲率与Cramér-Rao方差下界图">
        <rect x={0} y={0} width={680} height={300} fill={PALETTE.bg} rx={8} />
        {/* Left: log-likelihood & Fisher curvature parabola */}
        <rect x={12} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          对数似然 ℓₙ(θ) − ℓₙ(θ̂) 与 Fisher 曲率抛物线
        </text>
        {[0, -2.5, -5, -7.5, -10].map((v) => (
          <g key={`ll-${v}`}>
            <line x1={L.x0} y1={mapLY(v)} x2={L.x1} y2={mapLY(v)} stroke={PALETTE.grid} strokeWidth={0.7} />
            <text x={L.x0 - 6} y={mapLY(v) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {v}
            </text>
          </g>
        ))}
        <path d={pointsToPath(plots.quadPts.map(([t, v]) => [mapLX(t), mapLY(v)]))} fill="none" stroke={PALETTE.amber} strokeWidth={1.9} strokeDasharray="5 3" />
        <path d={pointsToPath(plots.llPts.map(([t, v]) => [mapLX(t), mapLY(v)]))} fill="none" stroke={PALETTE.blue} strokeWidth={2.4} />
        <line x1={mapLX(cfg.th)} y1={L.y0} x2={mapLX(cfg.th)} y2={L.y1} stroke={PALETTE.red} strokeWidth={1} strokeDasharray="3 2" />
        <circle cx={mapLX(cfg.th)} cy={mapLY(0)} r={4.2} fill={PALETTE.red} />
        {/* +/- 1 SE bracket at -0.5 drop */}
        {(() => {
          const se = Math.sqrt(cfg.crlb);
          const x1 = mapLX(clamp(cfg.th - se, cfg.tMin, cfg.tMax));
          const x2 = mapLX(clamp(cfg.th + se, cfg.tMin, cfg.tMax));
          const yDrop = mapLY(-0.5);
          return (
            <g>
              <line x1={x1} y1={yDrop} x2={x2} y2={yDrop} stroke={PALETTE.green} strokeWidth={2.2} />
              <text x={(x1 + x2) / 2} y={yDrop + 16} textAnchor="middle" fontSize={9} fontWeight={700} fill={PALETTE.green} fontFamily={MONO_FONT}>
                ±Iₙ^(−1/2) = ±{fmt(se, 2)}
              </text>
            </g>
          );
        })()}
        <g transform="translate(56, 224)">
          <line x1={0} y1={4} x2={14} y2={4} stroke={PALETTE.blue} strokeWidth={2.4} />
          <text x={18} y={8} fontSize={9} fill={PALETTE.ink}>精确对数似然</text>
          <line x1={0} y1={18} x2={14} y2={18} stroke={PALETTE.amber} strokeWidth={1.9} strokeDasharray="4 2" />
          <text x={18} y={22} fontSize={9} fill={PALETTE.amber}>−½Iₙ(θ−θ̂)² 局部二次曲率</text>
        </g>

        {/* Right: Variance vs CRLB */}
        <rect x={346} y={12} width={322} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={358} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          Cramér–Rao 方差下界 vs. 次优无偏估计
        </text>
        {[0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
          const val = frac * plots.maxVar * 1.1;
          const py = mapRY(val);
          return (
            <g key={`rv-${frac}`}>
              <line x1={R.x0} y1={py} x2={R.x1} y2={py} stroke={PALETTE.grid} strokeWidth={0.7} />
              <text x={R.x0 - 6} y={py + 3} textAnchor="end" fontSize={8.5} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                {fmt(val, 2)}
              </text>
            </g>
          );
        })}
        <path d={pointsToPath(plots.altPts.map(([t, v]) => [mapRX(t), mapRY(v)]))} fill="none" stroke={PALETTE.red} strokeWidth={2.2} />
        <path d={pointsToPath(plots.crPts.map(([t, v]) => [mapRX(t), mapRY(v)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.4} />
        <line x1={mapRX(cfg.th)} y1={mapRY(cfg.crlb)} x2={mapRX(cfg.th)} y2={mapRY(cfg.altVar)} stroke={PALETTE.ink} strokeWidth={1.4} strokeDasharray="2 2" />
        <circle cx={mapRX(cfg.th)} cy={mapRY(cfg.crlb)} r={4.2} fill={PALETTE.green} />
        <circle cx={mapRX(cfg.th)} cy={mapRY(cfg.altVar)} r={4.2} fill={PALETTE.red} />
        <g transform="translate(402, 46)">
          <line x1={0} y1={4} x2={14} y2={4} stroke={PALETTE.green} strokeWidth={2.4} />
          <text x={18} y={8} fontSize={9} fill={PALETTE.green}>CRLB / UMVUE ({fmt(cfg.crlb, 3)})</text>
          <line x1={0} y1={18} x2={14} y2={18} stroke={PALETTE.red} strokeWidth={2.2} />
          <text x={18} y={22} fontSize={9} fill={PALETTE.red}>{cfg.altLabel} ({fmt(cfg.altVar, 3)})</text>
        </g>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 5: ps-np-power — Neyman-Pearson Optimal Test, Power Curve & ROC Tradeoff
// ============================================================================

function PsNpPowerLab({ onJumpToExam }: LabWidgetProps) {
  const [alpha, setAlpha] = useState<number>(0.05);
  const [delta, setDelta] = useState<number>(0.55);
  const [n, setN] = useState<number>(16);

  const calc = useMemo(() => {
    const se = 1 / Math.sqrt(n);
    const zCrit = normalInvCdf(1 - alpha);
    const xCrit = zCrit * se;
    const snr = Math.sqrt(n) * delta; // non-centrality
    const power = 1 - normalCdf(zCrit - snr);
    const beta = 1 - power;
    const auc = normalCdf(snr / Math.SQRT2);

    // Left panel densities on [-3*se, delta + 3*se]
    const xLo = -0.9;
    const xHi = 2.0;
    const h0Pts: Array<[number, number]> = [];
    const h1Pts: Array<[number, number]> = [];
    const alphaArea: Array<[number, number]> = [];
    const betaArea: Array<[number, number]> = [];
    const yPeak = normalPdf(0) / se;

    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const x = xLo + (i / steps) * (xHi - xLo);
      const f0 = normalPdf(x / se) / se;
      const f1 = normalPdf((x - delta) / se) / se;
      h0Pts.push([x, f0]);
      h1Pts.push([x, f1]);
      if (x >= xCrit) alphaArea.push([x, f0]);
      if (x <= xCrit) betaArea.push([x, f1]);
    }

    // Right panel ROC curve (FPR a vs TPR power(a)) + suboptimal sign test ROC (efficiency sqrt(2/pi))
    const rocNp: Array<[number, number]> = [[0, 0]];
    const rocSub: Array<[number, number]> = [[0, 0]];
    const subSnr = snr * Math.sqrt(2 / Math.PI);
    for (let i = 1; i < 80; i++) {
      const aVal = i / 80;
      const za = normalInvCdf(1 - aVal);
      rocNp.push([aVal, 1 - normalCdf(za - snr)]);
      rocSub.push([aVal, 1 - normalCdf(za - subSnr)]);
    }
    rocNp.push([1, 1]);
    rocSub.push([1, 1]);
    const subPower = 1 - normalCdf(zCrit - subSnr);

    return { se, zCrit, xCrit, snr, power, beta, auc, xLo, xHi, yPeak, h0Pts, h1Pts, alphaArea, betaArea, rocNp, rocSub, subPower };
  }, [alpha, delta, n]);

  const L = { x0: 42, x1: 356, y0: 36, y1: 264 };
  const R = { x0: 416, x1: 656, y0: 36, y1: 264 };
  const mapLX = (x: number) => L.x0 + ((x - calc.xLo) / (calc.xHi - calc.xLo)) * (L.x1 - L.x0);
  const mapLY = (y: number) => L.y1 - (clamp(y, 0, calc.yPeak * 1.12) / (calc.yPeak * 1.12)) * (L.y1 - L.y0);
  const mapRX = (a: number) => R.x0 + a * (R.x1 - R.x0);
  const mapRY = (pw: number) => R.y1 - pw * (R.y1 - R.y0);

  const areaPath = (pts: Array<[number, number]>) => {
    if (pts.length < 2) return '';
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `${pointsToPath(pts.map(([x, y]) => [mapLX(x), mapLY(y)]))} L ${mapLX(last[0]).toFixed(2)} ${L.y1.toFixed(2)} L ${mapLX(first[0]).toFixed(2)} ${L.y1.toFixed(2)} Z`;
  };

  return (
    <LabShell
      labId="ps-np-power"
      title="Neyman–Pearson 最优势检验、功效曲线与 ROC 权衡"
      subtitle="检验 $H_0:\\mu=0$ vs. $H_1:\\mu=\\delta>0$（$X_i\\sim N(\\mu,1)$），直观验证 NP 似然比拒绝域占据 ROC 帕累托最优包络"
      moduleTag="模块 5 · 假设检验与线性模型"
      prediction={{
        question:
          '在显著性水平 $\\alpha = 0.05$ 固定且效应量 $\\delta = 0.5$ 不变的前提下，把样本量 $n$ 扩大为原来的 $4$ 倍，第二类错误率 $\\beta$ 与检验功效 $1-\\beta$ 将如何变化？',
        options: [
          '功效 $1-\\beta$ 保持不变，因为 $\\alpha$ 没有放宽',
          '信噪比 $\\sqrt{n}\\delta$ 翻倍，功效 $1-\\beta = 1-\\Phi(z_{1-\\alpha}-\\sqrt{n}\\delta)$ 显著升高，$\\beta$ 急剧下降',
          '功效下降，因为拒绝临界值 $c_\\alpha = z_{1-\\alpha}/\\sqrt{n}$ 变小了',
          'ROC 曲线不变，只是工作点沿曲线向右移动',
        ],
        correctIndex: 1,
        explanation:
          '样本均值标准误按 $n^{-1/2}$ 收缩，$H_0$ 与 $H_1$ 的信噪比分离度 $\\sqrt{n}\\delta$ 随样本量扩大 $4$ 倍而翻倍；因此整个 ROC 曲线向外凸出（AUC $= \\Phi(\\sqrt{n}\\delta/\\sqrt{2})$ 逼近 $1$），固定 $\\alpha$ 时的功效 $1-\\beta$ 大幅提升。',
      }}
      experimentPrompt="先固定 $n=16, \\delta=0.55$，拖动显著性水平 $\\alpha$ 观察红区（$\\alpha$）与琥珀区（$\\beta$）此消彼长并在右图沿绿色 NP 最优 ROC 曲线滑动；再增大 $n$ 观察整条 ROC 曲线如何推向左上角。"
      equations={[
        `$\\text{NP 拒绝域 } \\bar X > c_\\alpha = \\frac{z_{1-\\alpha}}{\\sqrt{n}} = ${fmt(calc.xCrit, 3)},\\quad \\alpha = ${fmt(alpha, 3)},\\; \\beta = ${fmt(calc.beta, 3)}$`,
        `$\\text{NP 功效 } 1-\\beta = 1-\\Phi(z_{1-\\alpha}-\\sqrt{n}\\delta) = ${fmt(calc.power, 3)} \\;>\\; \\text{符号检验功效 } ${fmt(calc.subPower, 3)},\\quad \\mathrm{AUC} = ${fmt(calc.auc, 3)}$`,
      ]}
      stateSummary={`α=${fmt(alpha, 3)}，δ=${fmt(delta, 2)}，n=${n}：NP 临界值 c_α=${fmt(calc.xCrit, 3)}，检验功效 1−β=${fmt(calc.power, 3)}，二类错误 β=${fmt(calc.beta, 3)}，ROC 面积 AUC=${fmt(calc.auc, 3)}。`}
      examProblemId="ps-p-10"
      examLinkLabel="直达 2023 假设检验与功效真题"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setAlpha(0.05);
        setDelta(0.55);
        setN(16);
      }}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>显著性水平 α</span>
              <span className="lab-slider__val">{fmt(alpha, 3)}</span>
            </div>
            <input type="range" min={0.005} max={0.25} step={0.005} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>效应量 δ = μ₁ − μ₀</span>
              <span className="lab-slider__val">{fmt(delta, 2)}</span>
            </div>
            <input type="range" min={0.15} max={1.25} step={0.05} value={delta} onChange={(e) => setDelta(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>样本量 n</span>
              <span className="lab-slider__val">{n}</span>
            </div>
            <input type="range" min={4} max={48} step={2} value={n} onChange={(e) => setN(Number(e.target.value))} />
          </label>
        </>
      }
    >
      <svg viewBox="0 0 680 300" width="680" height="300" role="img" aria-label="Neyman-Pearson拒绝域与ROC功效前沿图">
        <rect x={0} y={0} width={680} height={300} fill={PALETTE.bg} rx={8} />
        {/* Left: H0 vs H1 sampling densities */}
        <rect x={12} y={12} width={356} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          H₀ vs. H₁ 抽样分布与第一/二类错误面积
        </text>
        {[-0.5, 0, 0.5, 1.0, 1.5].map((xv) => (
          <g key={`nx-${xv}`}>
            <line x1={mapLX(xv)} y1={L.y0} x2={mapLX(xv)} y2={L.y1} stroke={PALETTE.grid} strokeWidth={xv === 0 ? 1.1 : 0.7} />
            <text x={mapLX(xv)} y={L.y1 + 14} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {fmt(xv, 1)}
            </text>
          </g>
        ))}
        <path d={areaPath(calc.betaArea)} fill={PALETTE.amber} fillOpacity={0.28} />
        <path d={areaPath(calc.alphaArea)} fill={PALETTE.red} fillOpacity={0.34} />
        <path d={pointsToPath(calc.h0Pts.map(([x, y]) => [mapLX(x), mapLY(y)]))} fill="none" stroke={PALETTE.blue} strokeWidth={2.2} />
        <path d={pointsToPath(calc.h1Pts.map(([x, y]) => [mapLX(x), mapLY(y)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.2} />
        <line x1={mapLX(calc.xCrit)} y1={L.y0} x2={mapLX(calc.xCrit)} y2={L.y1} stroke={PALETTE.red} strokeWidth={1.8} strokeDasharray="4 2" />
        <text x={clamp(mapLX(calc.xCrit) + 4, L.x0 + 4, L.x1 - 54)} y={L.y0 + 14} fontSize={9.5} fontWeight={700} fill={PALETTE.red} fontFamily={MONO_FONT}>
          c_α={fmt(calc.xCrit, 2)}
        </text>
        <g transform="translate(232, 46)">
          <rect x={-4} y={-8} width={126} height={54} fill={PALETTE.bg} fillOpacity={0.88} stroke={PALETTE.border} rx={4} />
          <text x={4} y={4} fontSize={8.8} fill={PALETTE.blue}>— H₀: N(0, 1/n)</text>
          <text x={4} y={16} fontSize={8.8} fill={PALETTE.green}>— H₁: N(δ, 1/n)</text>
          <text x={4} y={28} fontSize={8.8} fill={PALETTE.red}>■ α = {fmt(alpha, 3)}</text>
          <text x={4} y={40} fontSize={8.8} fill={PALETTE.amber}>■ β = {fmt(calc.beta, 3)}</text>
        </g>

        {/* Right: ROC Curve */}
        <rect x={378} y={12} width={290} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
        <text x={390} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
          ROC 功效前沿（NP 最优 vs. 次优检验）
        </text>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={`roc-${v}`}>
            <line x1={R.x0} y1={mapRY(v)} x2={R.x1} y2={mapRY(v)} stroke={PALETTE.grid} strokeWidth={0.7} />
            <line x1={mapRX(v)} y1={R.y0} x2={mapRX(v)} y2={R.y1} stroke={PALETTE.grid} strokeWidth={0.7} />
            <text x={R.x0 - 6} y={mapRY(v) + 3} textAnchor="end" fontSize={8.5} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {fmt(v, 2)}
            </text>
            <text x={mapRX(v)} y={R.y1 + 14} textAnchor="middle" fontSize={8.5} fill={PALETTE.muted} fontFamily={MONO_FONT}>
              {fmt(v, 2)}
            </text>
          </g>
        ))}
        <line x1={mapRX(0)} y1={mapRY(0)} x2={mapRX(1)} y2={mapRY(1)} stroke={PALETTE.muted} strokeWidth={1} strokeDasharray="3 3" />
        <path d={pointsToPath(calc.rocSub.map(([a, pw]) => [mapRX(a), mapRY(pw)]))} fill="none" stroke={PALETTE.amber} strokeWidth={1.9} strokeDasharray="5 3" />
        <path d={pointsToPath(calc.rocNp.map(([a, pw]) => [mapRX(a), mapRY(pw)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.5} />
        <circle cx={mapRX(alpha)} cy={mapRY(calc.power)} r={5} fill={PALETTE.red} />
        <circle cx={mapRX(alpha)} cy={mapRY(calc.subPower)} r={3.8} fill={PALETTE.amber} />
        <g transform="translate(486, 206)">
          <rect x={-4} y={-8} width={166} height={46} fill={PALETTE.bg} fillOpacity={0.9} stroke={PALETTE.border} rx={4} />
          <text x={4} y={5} fontSize={8.8} fill={PALETTE.green}>— NP 最优 (功效 {fmt(calc.power, 3)})</text>
          <text x={4} y={19} fontSize={8.8} fill={PALETTE.amber}>-- 符号检验 (功效 {fmt(calc.subPower, 3)})</text>
          <text x={4} y={33} fontSize={8.8} fill={PALETTE.ink}>AUC = {fmt(calc.auc, 3)}</text>
        </g>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 6: ps-bayes-kalman — Conjugate Bayesian Shrinkage & 1D Kalman Filter
// ============================================================================

function PsBayesKalmanLab({ onJumpToExam }: LabWidgetProps) {
  const [mode, setMode] = useState<'bayes' | 'kalman'>('bayes');
  // Bayes Normal-Normal parameters
  const [priorMu, setPriorMu] = useState<number>(0.0);
  const [priorTau, setPriorTau] = useState<number>(0.8);
  const [sampleN, setSampleN] = useState<number>(12);
  const [sampleMean, setSampleMean] = useState<number>(1.8);
  // Kalman 1D parameters
  const [procQ, setProcQ] = useState<number>(0.35);
  const [obsR, setObsR] = useState<number>(1.2);

  const bayesData = useMemo(() => {
    const sigma = 1.5;
    const precPrior = 1 / (priorTau * priorTau);
    const precData = sampleN / (sigma * sigma);
    const precPost = precPrior + precData;
    const postVar = 1 / precPost;
    const postSd = Math.sqrt(postVar);
    const weightData = precData / precPost;
    const postMu = (1 - weightData) * priorMu + weightData * sampleMean;

    const xLo = -2.2;
    const xHi = 3.8;
    const priorPts: Array<[number, number]> = [];
    const likPts: Array<[number, number]> = [];
    const postPts: Array<[number, number]> = [];
    const likSd = sigma / Math.sqrt(sampleN);
    let yPeak = 0.5;
    for (let i = 0; i <= 120; i++) {
      const x = xLo + (i / 120) * (xHi - xLo);
      const pr = normalPdf((x - priorMu) / priorTau) / priorTau;
      const lk = normalPdf((x - sampleMean) / likSd) / likSd;
      const po = normalPdf((x - postMu) / postSd) / postSd;
      priorPts.push([x, pr]);
      likPts.push([x, lk]);
      postPts.push([x, po]);
      yPeak = Math.max(yPeak, pr, lk, po);
    }

    // Shrinkage trajectory as n varies 0..60
    const trajMu: Array<[number, number]> = [];
    const trajHi: Array<[number, number]> = [];
    const trajLo: Array<[number, number]> = [];
    for (let k = 0; k <= 60; k++) {
      const pd = k / (sigma * sigma);
      const pv = 1 / (precPrior + pd);
      const pm = (precPrior * priorMu + pd * sampleMean) * pv;
      const sd = Math.sqrt(pv);
      trajMu.push([k, pm]);
      trajHi.push([k, pm + 1.96 * sd]);
      trajLo.push([k, pm - 1.96 * sd]);
    }

    return { sigma, postMu, postSd, postVar, weightData, xLo, xHi, yPeak, priorPts, likPts, postPts, trajMu, trajHi, trajLo };
  }, [priorMu, priorTau, sampleN, sampleMean]);

  const kalmanData = useMemo(() => {
    const a = 0.92;
    const T = 24;
    let seed = 424242;
    const randn = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const u1 = Math.max(1e-7, (seed + 0.5) / 4294967296);
      seed = (1664525 * seed + 1013904223) >>> 0;
      const u2 = (seed + 0.5) / 4294967296;
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };

    const truth: Array<[number, number]> = [[0, 0]];
    const obs: Array<[number, number]> = [];
    const est: Array<[number, number]> = [[0, 0]];
    const gainPts: Array<[number, number]> = [];
    const varPts: Array<[number, number]> = [[0, 1.5]];

    let xTrue = 0;
    let xHat = 0;
    let P = 1.5;
    let mseRaw = 0;
    let mseFilt = 0;
    for (let t = 1; t <= T; t++) {
      xTrue = a * xTrue + Math.sqrt(procQ) * randn();
      const y = xTrue + Math.sqrt(obsR) * randn();
      const xPred = a * xHat;
      const pPred = a * a * P + procQ;
      const K = pPred / (pPred + obsR);
      xHat = xPred + K * (y - xPred);
      P = (1 - K) * pPred;

      truth.push([t, xTrue]);
      obs.push([t, y]);
      est.push([t, xHat]);
      gainPts.push([t, K]);
      varPts.push([t, P]);
      mseRaw += (y - xTrue) * (y - xTrue);
      mseFilt += (xHat - xTrue) * (xHat - xTrue);
    }
    // Exact algebraic Riccati steady state: P_pred = a^2 * (P_pred*R/(P_pred+R)) + Q
    // => P_pred^2 + (R*(1-a^2) - Q)*P_pred - Q*R = 0
    const B = obsR * (1 - a * a) - procQ;
    const pPredInf = 0.5 * (-B + Math.sqrt(B * B + 4 * procQ * obsR));
    const kInf = pPredInf / (pPredInf + obsR);
    const pInf = (1 - kInf) * pPredInf;

    return { T, a, truth, obs, est, gainPts, varPts, kInf, pInf, rmseRaw: Math.sqrt(mseRaw / T), rmseFilt: Math.sqrt(mseFilt / T) };
  }, [procQ, obsR]);

  const L = { x0: 44, x1: 356, y0: 36, y1: 264 };
  const R = { x0: 404, x1: 658, y0: 36, y1: 264 };

  return (
    <LabShell
      labId="ps-bayes-kalman"
      title="贝叶斯共轭后验收缩与一维 Kalman 滤波增益实验"
      subtitle="双模式探索：Normal–Normal 共轭精度加权与 Bernstein–von Mises 渐近重合，或线性高斯 Kalman 滤波 Riccati 稳态增益"
      moduleTag="模块 6 · 贝叶斯推断、决策论与滤波"
      prediction={{
        question:
          '在共轭正态模型 $\\theta\\sim N(\\mu_0,\\tau_0^2)$、$X_i|\\theta\\sim N(\\theta,\\sigma^2)$（以及一维 Kalman 滤波中），当观测噪声方差 $\\sigma^2$（或 $R$）变得极大时，数据权重 $w_n$ 与 Kalman 增益 $K_t$ 趋向何值？',
        options: [
          '趋向 $1$，估计量完全信任含噪观测值',
          '趋向 $0$，后验均值退守先验均值 $\\mu_0$，Kalman 滤波依赖状态动力学预测而非噪声观测',
          '保持恒定 $0.5$，先验与观测永远等权平均',
          '可能变为负数，导致后验反向偏移',
        ],
        correctIndex: 1,
        explanation:
          '共轭后验权重 $w_n = \\frac{n/\\sigma^2}{1/\\tau_0^2 + n/\\sigma^2}$ 与 Kalman 增益 $K_t = \\frac{P_{t|t-1}}{P_{t|t-1}+R}$ 本质相同——都是观测精度占总精度的份额！观测噪声越大，精度权重越小，最优均方估计自动抑制观测噪声。',
      }}
      experimentPrompt="在「共轭后验」模式下把样本量 $n$ 从 $1$ 拖到 $60$，观察后验如何从先验 $\\mu_0$ 平滑收缩到样本均值 $\\bar x$ 并与蓝色似然重合（Bernstein–von Mises 定理）；再切换到「Kalman 滤波」调节观测噪声 $R$ 观察增益 $K_t$ 收敛至 Riccati 不动点 $K_\\infty$。"
      equations={
        mode === 'bayes'
          ? [
              `$\\mu_{\\text{post}} = (1-w_n)\\mu_0 + w_n\\bar x = ${fmt(bayesData.postMu, 3)},\\quad w_n = \\frac{n/\\sigma^2}{\\tau_0^{-2}+n/\\sigma^2} = ${fmt(bayesData.weightData, 3)}$`,
              `$\\tau_{\\text{post}} = \\left(\\tau_0^{-2} + n\\sigma^{-2}\\right)^{-1/2} = ${fmt(bayesData.postSd, 3)} \\;\\text{vs. 渐近 } \\sigma/\\sqrt{n} = ${fmt(bayesData.sigma / Math.sqrt(sampleN), 3)}$`,
            ]
          : [
              `$K_t = \\frac{P_{t|t-1}}{P_{t|t-1}+R} \\longrightarrow K_\\infty = ${fmt(kalmanData.kInf, 3)},\\quad P_\\infty = ${fmt(kalmanData.pInf, 3)}$`,
              `$\\text{原始观测 RMSE} = ${fmt(kalmanData.rmseRaw, 3)} \\;\\longrightarrow\\; \\text{Kalman 滤波 RMSE} = ${fmt(kalmanData.rmseFilt, 3)}$`,
            ]
      }
      stateSummary={
        mode === 'bayes'
          ? `共轭正态（n=${sampleN}, τ₀=${fmt(priorTau, 2)}）：数据权重 wₙ=${fmt(bayesData.weightData, 3)}，后验均值 μ_post=${fmt(bayesData.postMu, 3)}，后验标准差 τ_post=${fmt(bayesData.postSd, 3)}。`
          : `1D Kalman 滤波（Q=${fmt(procQ, 2)}, R=${fmt(obsR, 2)}）：稳态增益 K_∞=${fmt(kalmanData.kInf, 3)}，稳态方差 P_∞=${fmt(kalmanData.pInf, 3)}，RMSE 从 ${fmt(kalmanData.rmseRaw, 3)} 降至 ${fmt(kalmanData.rmseFilt, 3)}。`
      }
      examProblemId="ps-p-11"
      examLinkLabel="直达 2022 正态先验与极小极大真题"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setPriorMu(0.0);
        setPriorTau(0.8);
        setSampleN(12);
        setSampleMean(1.8);
        setProcQ(0.35);
        setObsR(1.2);
      }}
      controls={
        <>
          <div className="btn-group">
            <button
              type="button"
              className={`btn btn--xs ${mode === 'bayes' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('bayes')}
            >
              共轭后验收缩 (BvM)
            </button>
            <button
              type="button"
              className={`btn btn--xs ${mode === 'kalman' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('kalman')}
            >
              一维 Kalman 滤波增益
            </button>
          </div>
          {mode === 'bayes' ? (
            <>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>样本量 n</span>
                  <span className="lab-slider__val">{sampleN}</span>
                </div>
                <input type="range" min={1} max={60} step={1} value={sampleN} onChange={(e) => setSampleN(Number(e.target.value))} />
              </label>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>先验标准差 τ₀</span>
                  <span className="lab-slider__val">{fmt(priorTau, 2)}</span>
                </div>
                <input type="range" min={0.25} max={2.2} step={0.05} value={priorTau} onChange={(e) => setPriorTau(Number(e.target.value))} />
              </label>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>样本均值 x̄</span>
                  <span className="lab-slider__val">{fmt(sampleMean, 2)}</span>
                </div>
                <input type="range" min={0.4} max={2.8} step={0.1} value={sampleMean} onChange={(e) => setSampleMean(Number(e.target.value))} />
              </label>
            </>
          ) : (
            <>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>过程噪声 Q</span>
                  <span className="lab-slider__val">{fmt(procQ, 2)}</span>
                </div>
                <input type="range" min={0.05} max={1.5} step={0.05} value={procQ} onChange={(e) => setProcQ(Number(e.target.value))} />
              </label>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>观测噪声 R</span>
                  <span className="lab-slider__val">{fmt(obsR, 2)}</span>
                </div>
                <input type="range" min={0.1} max={3.5} step={0.1} value={obsR} onChange={(e) => setObsR(Number(e.target.value))} />
              </label>
            </>
          )}
        </>
      }
    >
      <svg viewBox="0 0 680 300" width="680" height="300" role="img" aria-label="贝叶斯后验收缩与Kalman滤波增益图">
        <rect x={0} y={0} width={680} height={300} fill={PALETTE.bg} rx={8} />
        {mode === 'bayes' ? (
          <>
            <rect x={12} y={12} width={356} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              先验 · 似然 · 精确后验密度对比（σ=1.5）
            </text>
            {(() => {
              const mx = (x: number) => L.x0 + ((x - bayesData.xLo) / (bayesData.xHi - bayesData.xLo)) * (L.x1 - L.x0);
              const my = (y: number) => L.y1 - (y / (bayesData.yPeak * 1.12)) * (L.y1 - L.y0);
              return (
                <>
                  {[-2, -1, 0, 1, 2, 3].map((xv) => (
                    <g key={`bx-${xv}`}>
                      <line x1={mx(xv)} y1={L.y0} x2={mx(xv)} y2={L.y1} stroke={PALETTE.grid} strokeWidth={0.7} />
                      <text x={mx(xv)} y={L.y1 + 14} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                        {xv}
                      </text>
                    </g>
                  ))}
                  <path d={pointsToPath(bayesData.priorPts.map(([x, y]) => [mx(x), my(y)]))} fill="none" stroke={PALETTE.amber} strokeWidth={1.9} strokeDasharray="5 3" />
                  <path d={pointsToPath(bayesData.likPts.map(([x, y]) => [mx(x), my(y)]))} fill="none" stroke={PALETTE.blue} strokeWidth={2.0} strokeDasharray="3 2" />
                  <path d={pointsToPath(bayesData.postPts.map(([x, y]) => [mx(x), my(y)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.6} />
                  <line x1={mx(bayesData.postMu)} y1={L.y0} x2={mx(bayesData.postMu)} y2={L.y1} stroke={PALETTE.green} strokeWidth={1.1} strokeDasharray="2 2" />
                </>
              );
            })()}
            <g transform="translate(54, 44)">
              <rect x={-4} y={-8} width={128} height={46} fill={PALETTE.bg} fillOpacity={0.88} stroke={PALETTE.border} rx={4} />
              <text x={4} y={4} fontSize={8.8} fill={PALETTE.amber}>-- 先验 N({fmt(priorMu, 1)}, τ₀²)</text>
              <text x={4} y={18} fontSize={8.8} fill={PALETTE.blue}>··· 似然 N(x̄, σ²/n)</text>
              <text x={4} y={32} fontSize={8.8} fill={PALETTE.green}>— 后验 N({fmt(bayesData.postMu, 2)}, τₙ²)</text>
            </g>

            {/* Right: Posterior mean & 95% credible band vs n */}
            <rect x={378} y={12} width={290} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={390} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              后验均值与 95% 可信带随 n 收缩轨迹
            </text>
            {(() => {
              const yLo = -1.8;
              const yHi = 3.6;
              const mx = (k: number) => R.x0 + (k / 60) * (R.x1 - R.x0);
              const my = (v: number) => R.y1 - ((clamp(v, yLo, yHi) - yLo) / (yHi - yLo)) * (R.y1 - R.y0);
              const bandPts = [
                ...bayesData.trajHi.map(([k, v]): [number, number] => [mx(k), my(v)]),
                ...[...bayesData.trajLo].reverse().map(([k, v]): [number, number] => [mx(k), my(v)]),
              ];
              return (
                <>
                  {[0, 1, 2, 3].map((yv) => (
                    <g key={`by-${yv}`}>
                      <line x1={R.x0} y1={my(yv)} x2={R.x1} y2={my(yv)} stroke={PALETTE.grid} strokeWidth={0.7} />
                      <text x={R.x0 - 6} y={my(yv) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                        {yv}
                      </text>
                    </g>
                  ))}
                  {[0, 20, 40, 60].map((k) => (
                    <text key={`bk-${k}`} x={mx(k)} y={R.y1 + 14} textAnchor="middle" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                      n={k}
                    </text>
                  ))}
                  <path d={`${pointsToPath(bandPts)} Z`} fill={PALETTE.green} fillOpacity={0.18} />
                  <line x1={R.x0} y1={my(sampleMean)} x2={R.x1} y2={my(sampleMean)} stroke={PALETTE.blue} strokeWidth={1.2} strokeDasharray="4 3" />
                  <path d={pointsToPath(bayesData.trajMu.map(([k, v]) => [mx(k), my(v)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.4} />
                  <circle cx={mx(sampleN)} cy={my(bayesData.postMu)} r={4.5} fill={PALETTE.red} />
                </>
              );
            })()}
          </>
        ) : (
          <>
            {/* Left: Kalman trajectory */}
            <rect x={12} y={12} width={356} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={24} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              隐状态 Xₜ、含噪观测 Yₜ 与 Kalman 滤波估计 x̂ₜ|ₜ
            </text>
            {(() => {
              const allY = [...kalmanData.truth.map((p) => p[1]), ...kalmanData.obs.map((p) => p[1])];
              const yMax = Math.max(2.5, ...allY.map((v) => Math.abs(v))) * 1.12;
              const mx = (t: number) => L.x0 + (t / kalmanData.T) * (L.x1 - L.x0);
              const my = (v: number) => L.y1 - ((clamp(v, -yMax, yMax) + yMax) / (2 * yMax)) * (L.y1 - L.y0);
              return (
                <>
                  <line x1={L.x0} y1={my(0)} x2={L.x1} y2={my(0)} stroke={PALETTE.grid} strokeWidth={1} />
                  <path d={pointsToPath(kalmanData.truth.map(([t, v]) => [mx(t), my(v)]))} fill="none" stroke={PALETTE.ink} strokeWidth={1.7} strokeDasharray="4 2" />
                  {kalmanData.obs.map(([t, v], idx) => (
                    <circle key={idx} cx={mx(t)} cy={my(v)} r={2.8} fill={PALETTE.amber} fillOpacity={0.8} />
                  ))}
                  <path d={pointsToPath(kalmanData.est.map(([t, v]) => [mx(t), my(v)]))} fill="none" stroke={PALETTE.blue} strokeWidth={2.4} />
                  <g transform="translate(52, 42)">
                    <text x={0} y={4} fontSize={8.8} fill={PALETTE.ink}>-- 真实状态 Xₜ</text>
                    <text x={82} y={4} fontSize={8.8} fill={PALETTE.amber}>● 观测 Yₜ</text>
                    <text x={144} y={4} fontSize={8.8} fill={PALETTE.blue}>— Kalman x̂ₜ|ₜ</text>
                  </g>
                </>
              );
            })()}
            {/* Right: Kalman gain K_t & Riccati P_t */}
            <rect x={378} y={12} width={290} height={276} fill={PALETTE.panel} stroke={PALETTE.border} rx={6} />
            <text x={390} y={28} fontSize={11.5} fontWeight={700} fill={PALETTE.ink}>
              增益 Kₜ 与后验方差 Pₜ|ₜ 收敛至 Riccati 稳态
            </text>
            {(() => {
              const vMax = Math.max(1.5, ...kalmanData.varPts.map((p) => p[1])) * 1.08;
              const mx = (t: number) => R.x0 + (t / kalmanData.T) * (R.x1 - R.x0);
              const my = (v: number) => R.y1 - (clamp(v, 0, vMax) / vMax) * (R.y1 - R.y0);
              return (
                <>
                  {[0, 0.5, 1.0, 1.5].filter((v) => v <= vMax).map((yv) => (
                    <g key={`kv-${yv}`}>
                      <line x1={R.x0} y1={my(yv)} x2={R.x1} y2={my(yv)} stroke={PALETTE.grid} strokeWidth={0.7} />
                      <text x={R.x0 - 6} y={my(yv) + 3} textAnchor="end" fontSize={9} fill={PALETTE.muted} fontFamily={MONO_FONT}>
                        {fmt(yv, 1)}
                      </text>
                    </g>
                  ))}
                  <line x1={R.x0} y1={my(kalmanData.kInf)} x2={R.x1} y2={my(kalmanData.kInf)} stroke={PALETTE.green} strokeWidth={1.1} strokeDasharray="3 3" />
                  <path d={pointsToPath(kalmanData.gainPts.map(([t, v]) => [mx(t), my(v)]))} fill="none" stroke={PALETTE.green} strokeWidth={2.4} />
                  <path d={pointsToPath(kalmanData.varPts.map(([t, v]) => [mx(t), my(v)]))} fill="none" stroke={PALETTE.red} strokeWidth={2.1} />
                  <g transform="translate(480, 46)">
                    <rect x={-4} y={-8} width={172} height={36} fill={PALETTE.bg} fillOpacity={0.9} stroke={PALETTE.border} rx={4} />
                    <text x={4} y={5} fontSize={8.8} fill={PALETTE.green}>— 增益 Kₜ → K_∞={fmt(kalmanData.kInf, 3)}</text>
                    <text x={4} y={20} fontSize={8.8} fill={PALETTE.red}>— 方差 Pₜ → P_∞={fmt(kalmanData.pInf, 3)}</text>
                  </g>
                </>
              );
            })()}
          </>
        )}
      </svg>
    </LabShell>
  );
}

export const YAU_LABS_PART2: Record<string, ComponentType<LabWidgetProps>> = {
  'ps-cr-mle': PsCrMleLab,
  'ps-np-power': PsNpPowerLab,
  'ps-bayes-kalman': PsBayesKalmanLab,
};
