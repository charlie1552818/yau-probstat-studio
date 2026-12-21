export interface LabMeta {
  id: string;
  part: 1 | 2;
  moduleId: string;
  moduleLabel: string;
  title: string;
  summary: string;
  misconception: string;
  examProblemId: string;
  cardIds: string[];
}

export const LAB_CATALOG: LabMeta[] = [
  {
    id: 'ps-clt-conv',
    part: 1,
    moduleId: 'ch1',
    moduleLabel: '模块 1 · 概率基础与特征函数',
    title: '特征函数、中心极限定理与重尾 Cauchy 反例实验台',
    summary: '切换 Bernoulli / Exponential / Uniform / Cauchy 分布并拖动样本量 n，实时对比标准和密度与特征函数 |φ(t/√n)|ⁿ 向高斯包络 e^(−t²/2) 的收敛或崩溃。',
    misconception: '误以为任意 i.i.d. 样本均值都满足中心极限定理，忽略 Cauchy 重尾（α=1）无方差导致样本均值分布完全不收缩',
    examProblemId: 'ps-p-1',
    cardIds: ['kc-ch1-1', 'kc-ch1-2', 'kc-ch1-3'],
  },
  {
    id: 'ps-concentration',
    part: 1,
    moduleId: 'ch2',
    moduleLabel: '模块 2 · 极限定理与集中不等式',
    title: 'Markov / Chebyshev / Chernoff / Hoeffding 尾界对比实验台',
    summary: '在有界独立和（Bernoulli(p) 与 Rademacher）上拖动偏差阈值 t 与样本量 n，在半对数坐标下定量对比多项式尾界、指数尾界与精确二项尾概率。',
    misconception: '误以为 Chebyshev 二阶矩界在大偏差区间仍够紧，或忽略 p 极小时 Chernoff/Bernstein 比 Hoeffding 紧指数倍',
    examProblemId: 'ps-p-3',
    cardIds: ['kc-ch2-1', 'kc-ch2-2', 'kc-ch2-3'],
  },
  {
    id: 'ps-markov-bm',
    part: 1,
    moduleId: 'ch3',
    moduleLabel: '模块 3 · 鞅、马尔可夫链与布朗运动',
    title: '马尔可夫链谱隙混合时间 t_mix 与布朗运动反射原理',
    summary: '在双模式实验室中：既可调节三态可逆链滞留率/跨态通道观察特征值谱隙 γ 与 TV 距离指数衰减，也可调节势垒 a 观察布朗运动反射路径与首出时矩 E[τₐ²]=(5/3)a⁴。',
    misconception: '混淆全变差距离 TV 与 L¹ 距离的 1/2 因子，或忘记布朗运动区间首出时高阶矩须用四次多项式鞅 Bₜ⁴−6tBₜ²+3t² 求得',
    examProblemId: 'ps-p-5',
    cardIds: ['kc-ch3-1', 'kc-ch3-2', 'kc-ch3-3'],
  },
  {
    id: 'ps-cr-mle',
    part: 2,
    moduleId: 'ch4',
    moduleLabel: '模块 4 · 点估计与 Fisher 信息',
    title: 'Fisher 信息曲率、Cramér–Rao 方差下界与对数似然 MLE',
    summary: '切换 Bernoulli(p) / Poisson(λ) / Normal(μ,σ²) 模型并调节样本量 n 与真实参数 θ，实时绘制对数似然凹曲率、得分函数斜率、CRLB 下界与低效无偏估计方差对比。',
    misconception: '混淆单样本信息 I₁(θ) 与 n 样本信息 Iₙ(θ)=nI₁(θ)，或忘记支持集依赖参数时 Cramér–Rao 正则条件失效',
    examProblemId: 'ps-p-7',
    cardIds: ['kc-ch4-1', 'kc-ch4-2', 'kc-ch4-3'],
  },
  {
    id: 'ps-np-power',
    part: 2,
    moduleId: 'ch5',
    moduleLabel: '模块 5 · 假设检验与线性模型',
    title: 'Neyman–Pearson 最优势检验、功效曲线与 ROC 权衡',
    summary: '调节显著性水平 α、效应量 δ=(μ₁−μ₀)/σ 与样本量 n，联动查看 H₀/H₁ 似然比拒绝域、第一/二类错误面积、功效函数 1−β(μ) 与 ROC 曲线前沿。',
    misconception: '把显著性水平 α 误当成 H₀ 为真的后验概率，或忽略固定 α 下提升检验功效必须扩大效应量或样本量 √n',
    examProblemId: 'ps-p-10',
    cardIds: ['kc-ch5-1', 'kc-ch5-2', 'kc-ch5-3'],
  },
  {
    id: 'ps-bayes-kalman',
    part: 2,
    moduleId: 'ch6',
    moduleLabel: '模块 6 · 贝叶斯推断、决策论与滤波',
    title: '贝叶斯共轭后验收缩与一维 Kalman 滤波增益实验',
    summary: '双模式探索：（1）Normal–Normal 与 Beta–Binomial 共轭先验到后验的精度加权收缩及大样本 Bernstein–von Mises 渐近重合；（2）一维状态空间 Kalman 滤波增益 Kₜ 与 Riccati 方差收敛。',
    misconception: '误以为大样本下先验仍显著扭曲后验中心，或忽视观测噪声 R 增大时 Kalman 增益 Kₜ 自动下降以保护状态预测',
    examProblemId: 'ps-p-11',
    cardIds: ['kc-ch6-1', 'kc-ch6-2', 'kc-ch6-3'],
  },
];

export const LAB_META_BY_ID: Record<string, LabMeta> = Object.fromEntries(
  LAB_CATALOG.map((item) => [item.id, item]),
);
