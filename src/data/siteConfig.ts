/* Auto-generated site configuration for yau-probstat-studio */
import type { MockPaper } from '../types';

export interface SiteConfig {
  appId: string;
  brandTitle: string;
  courseName: string;
  defaultExamDate: string;
  examSchedule: {
    examDate: string;
    examTime: string;
    status: 'projected' | 'official';
    statusNote: string;
    sourceLabel: string;
    sourceUrl: string;
    lastVerified: string;
  };
  examSprintTip: string;
  eyebrowBadge: string;
  heroLead: string;
  heroDetails: string;
  heroUsageTip: string;
  printHeaderTitle: string;
  printHeaderSub: string;
  kpiQuizVal: string;
  kpiQuizLabel: string;
  moduleBadges: { knowledge: string; problems: string; mockbank: string; reader: string };
  moduleDescs: { knowledge: string; problems: string; mockbank: string; reader: string };
  navTooltips: { framework: string; knowledge: string; problems: string; mockbank: string; reader: string };
  problemsPageSub: string;
  readerPageSub: string;
  readerUsageTip: string;
  problemSearchPlaceholder: string;
  readerSearchPlaceholder: string;
  paletteCorpusHint: string;
  readerTabLabels: { textbook: string; ppt: string; notesPdf: string };
  materialsSub: string;
  cheatSheetTitle: string;
  cheatSheetSub: string;
  mindMaps: Array<{ id: string; label: string; file: string; chapterId: string; caption: string }>;
  quickStartPapers: Array<{ paperId: number; badge: string; tone: string; title: string; meta: string }>;
  quickResources: Array<{ label: string; pdfUrl: string; title: string; subtitle: string; pages: number; fileName: string; docKey: string }>;
  compareTables: Array<{ title: string; headers: string[]; rows: string[][] }>;
  hotKeywords: string[];
  synonymMap: Record<string, string[]>;
  shortShorthandKeys?: string[];
  pinyinInitials: Record<string, string[]>;
  paperGroupOrder: string[];
  classifyPaperGroup: (p: MockPaper) => string;
  staticPaperShortcuts: Array<{ id: number; title: string }>;
  pptPdfMap: Record<string, { pdfUrl: string; totalSlides: number; displayName: string }>;
  chapterToDeck: Record<string, string>;
}

const RAW = {
  "appId": "yau-probstat-studio",
  "brandTitle": "丘赛概率统计工作台",
  "courseName": "丘成桐大学生数学竞赛 · 概率与统计方向",
  "defaultExamDate": "2027-05-16",
  "examSchedule": {
    "examDate": "2027-05-16",
    "examTime": "14:30–16:30 北京时间（2h 笔试）",
    "status": "projected",
    "statusNote": "2027 第十八届官方日期尚未公布（预计 2027 年 3 月发布通知），暂按 2026 第十七届（5 月中旬周末第 2 天 14:30–16:30 概率与统计场）规律推算；清华总决赛英文口试为 40+30 分钟。",
    "sourceLabel": "丘成桐大学生数学竞赛官网",
    "sourceUrl": "https://yau-contest.com/en/show-86-85.html",
    "lastVerified": "2026-12-20"
  },
  "examSprintTip": "冲刺建议：每套半决赛笔试严格限时 2 小时全英文独立证明与计算，总决赛阶段按「40 分钟闭卷演草 + 30 分钟英文黑板口述」演练测度条件核验、鞅停时构造、充分统计量与大样本渐近论证。",
  "eyebrowBadge": "丘成桐大学生数学竞赛 · 概率与统计方向（许宝騄奖）备考工作台",
  "heroLead": "严格对照官方《Syllabus on Probability and Statistics》6 大模块，全本上线 121 份权威教材、12 部博士研究专著、25 份剑桥 Part III 2023–2024、UW-Madison 统计系与 CU Boulder 博士资格考原卷，以及 2019–2026 全 22 套真题与引理拆解专卷。",
  "heroDetails": "汇集 121 份官方真题、名校博资考原卷与博士研究专著，总计 124.14 MB：含 25 份剑桥 Part III 概率/统计/SLE/集中不等式/因果/信息论、UW-Madison 统计与 CU Boulder 博资考原卷、12 部研究级专著，以及 41 套精排试卷共 262 题（含 120 道自动判分与 40 道大题引理拆解小题）和 1,420 道教材习题。",
  "heroUsageTip": "页面集成 7 张纯矢量思维导图、6 模块官方考纲蓝图、KaTeX 核心公式速查表与 121 份站内阅读资料；按 Ctrl/⌘ K 可检索全部 1,696 条教材、博士专著与名校博资考正文。",
  "printHeaderTitle": "丘成桐大学生数学竞赛 · 概率与统计 6 大模块核心公式速查纸（A4 双栏打印版）",
  "printHeaderSub": "Probability Foundations · Limit Theorems & Concentration · Martingales & BM · Point Estimation & Fisher Info · Hypothesis Testing & Linear Models · Bayesian & Filtering · 丘赛概率统计工作台",
  "kpiQuizVal": "262",
  "kpiQuizLabel": "题库总题 · 120 自动判分",
  "moduleBadges": {
    "knowledge": "18 卡 · 6 模块",
    "problems": "18 道精讲 · 含 6 博士旗舰",
    "mockbank": "41 卷 · 262 题",
    "reader": "1,696 单元"
  },
  "moduleDescs": {
    "knowledge": "官方 6 模块双语考纲提炼、Durrett / Vershynin / LPW / Gelman 页码锚点与旁批注",
    "problems": "2019–2026 真题大题 12 道与博士资格考研究前沿旗舰精讲 6 道，配分步证明与口试要点",
    "mockbank": "丘赛 22 套真题 · 剑桥/CU 博资考 24 题 · 引理拆解 40 题 · 教材习题 1,420 题",
    "reader": "检索历年真题、Durrett 5e、Vershynin 2e、LPW、12 部博士专著与 25 份剑桥/UW-Madison/CU 考卷"
  },
  "navTooltips": {
    "framework": "7 张矢量导图、6 模块蓝图与 121 份教材、博士专著、名校博资考和历年真题资料中心",
    "knowledge": "18 张 6 大模块中英考纲精读卡与批注打卡",
    "problems": "18 道 2019–2026 真题与博士研究前沿旗舰大题精讲",
    "mockbank": "41 套卷共 262 题，含 24 道名校博资考真题与 40 道核心引理拆解题",
    "reader": "跨 1,696 条经典教材、博士专著、名校博资考与历年真题全文检索"
  },
  "problemsPageSub": "精选 18 道代表性大题，含 2019–2026 丘赛概率与统计半决赛及清华总决赛真题 12 道，以及对标博士资格考与研究前沿的旗舰精讲 6 道，每模块各 3 道，配双语审题、KaTeX 证明、博士专著页码与 30 分钟英文口试要点。",
  "readerPageSub": "跨 8 部核心经典教材正文 740 节、官方大纲与剑桥 Part IB–III 深度讲义 441 页、历年真题、博士专著与 25 份名校博资考原卷 515 页全文检索。",
  "readerUsageTip": "支持中英双语概率统计术语与常见缩写互搜（clt 对应中心极限定理/characteristic function、ost 对应可选停时/martingale、umvue 对应最小方差无偏/rao-blackwell、mle 对应极大似然/fisher information、np 对应 neyman-pearson/glrt、kalman 对应卡尔曼滤波）；按 Ctrl/⌘ K 全局直达。",
  "problemSearchPlaceholder": "搜真题（特征函数、鞅停时、混合时间、UMVUE、Neyman-Pearson、Kalman、2026）…",
  "readerSearchPlaceholder": "输入中英文概率统计概念或书名（如 Borel-Cantelli、Lindeberg、Doob、Fisher information、Durrett、Vershynin、2026）…",
  "paletteCorpusHint": "跨 1,696 条提取正文 · Durrett 5e · Vershynin 2e · LPW · Gelman BDA3 · 12 部博士专著 · 25 份剑桥/UW-Madison/CU 博资考",
  "readerTabLabels": {
    "textbook": "8 部经典概率统计教材正文",
    "ppt": "官方大纲与剑桥 8 册深度讲义",
    "notesPdf": "官方历年真题与标准解答"
  },
  "materialsSub": "收录 121 份资料共 124.14 MB，含 25 份剑桥 Part III/UW-Madison 统计/CU Boulder 博资考原卷、12 部博士与研究级前沿专著、经典教材与 2010–2026 历年真题，均支持站内翻页与下载。",
  "cheatSheetTitle": "丘赛概率与统计 6 大模块核心定理、公式与参考书对照表",
  "cheatSheetSub": "汇总官方大纲 6 大模块、站内全本权威教材、关键定理不等式与考场自检要点（支持 A4 双栏打印）。",
  "mindMaps": [
    {
      "id": "overview",
      "label": "概率统计总纲",
      "file": "overview-mindmap.svg",
      "chapterId": "all",
      "caption": "丘成桐大学生数学竞赛（概率与统计方向 · 许宝騄奖）官方 6 大模块与 8 部核心教材全景图"
    },
    {
      "id": "ch1",
      "label": "1. 测度与特征函数",
      "file": "ch1-mindmap.svg",
      "chapterId": "ch1",
      "caption": "Module 1：概率空间、Borel–Cantelli、特征函数、Lévy 连续性与收敛模式"
    },
    {
      "id": "ch2",
      "label": "2. 极限定理与集中",
      "file": "ch2-mindmap.svg",
      "chapterId": "ch2",
      "caption": "Module 2：条件期望、强弱大数定律、Lindeberg–Feller CLT 与次高斯集中不等式"
    },
    {
      "id": "ch3",
      "label": "3. 鞅、马氏链与布朗",
      "file": "ch3-mindmap.svg",
      "chapterId": "ch3",
      "caption": "Module 3：鞅收敛与可选停时 OST、马氏链混合时间/谱隙、泊松过程与布朗运动"
    },
    {
      "id": "ch4",
      "label": "4. 点估计与 Fisher 信息",
      "file": "ch4-mindmap.svg",
      "chapterId": "ch4",
      "caption": "Module 4：抽样分布、指数族充分完备统计量、Lehmann–Scheffé UMVUE 与 Cramér–Rao 下界"
    },
    {
      "id": "ch5",
      "label": "5. 假设检验与线性模型",
      "file": "ch5-mindmap.svg",
      "chapterId": "ch5",
      "caption": "Module 5：Neyman–Pearson 引理、单调似然比 UMP、GLRT/Wilks 与 Gauss–Markov 线性模型"
    },
    {
      "id": "ch6",
      "label": "6. 贝叶斯与随机滤波",
      "file": "ch6-mindmap.svg",
      "chapterId": "ch6",
      "caption": "Module 6：共轭先验、Bayes/Minimax 决策、LAN/Bernstein–von Mises 与 Kalman–Bucy 滤波"
    }
  ],
  "quickStartPapers": [
    {
      "paperId": 1,
      "badge": "2026 最新",
      "tone": "accent",
      "title": "2026 第 17 届半决赛笔试原卷",
      "meta": "6 题全英文 · 覆盖条件期望、鞅、线性模型与统计推断"
    },
    {
      "paperId": 35,
      "badge": "名校博资考",
      "tone": "accent",
      "title": "剑桥 Part III 概率与随机分析真题卷 · 2024",
      "meta": "6 题原卷精解 · 高等概率 / 随机微积分 / SLE / 集中不等式"
    },
    {
      "paperId": 39,
      "badge": "引理拆解单选",
      "tone": "success",
      "title": "大题核心引理与步骤拆解 · 客观精练 I",
      "meta": "15 题即时判分 · 一键直达所属压轴大题"
    },
    {
      "paperId": 29,
      "badge": "博士研究超纲",
      "tone": "warning",
      "title": "博士资格考与研究前沿超纲卷 I",
      "meta": "6 题多问深度证明 · 随机矩阵 / 大偏差 / 矩阵集中"
    }
  ],
  "quickResources": [
    {
      "label": "Durrett《概率论：理论与例子》5e",
      "pdfUrl": "materials/textbooks/durrett-pte-5e.pdf",
      "title": "Rick Durrett, Probability: Theory and Examples (5th ed.)",
      "subtitle": "490 页官方指定教材 · 测度论、大数定律、CLT、鞅与布朗运动",
      "pages": 490,
      "fileName": "durrett-pte-5e.pdf",
      "docKey": "textbooks_042"
    },
    {
      "label": "Vershynin《高维概率论》2e",
      "pdfUrl": "materials/textbooks/vershynin-high-dimensional-probability-2e.pdf",
      "title": "Roman Vershynin, High-Dimensional Probability (2nd ed.)",
      "subtitle": "341 页开源名著 · 次高斯/次指数尾界、Hoeffding/Bernstein 与随机矩阵",
      "pages": 341,
      "fileName": "vershynin-high-dimensional-probability-2e.pdf",
      "docKey": "textbooks_049"
    },
    {
      "label": "LPW《马尔可夫链与混合时间》2e",
      "pdfUrl": "materials/textbooks/levin-peres-wilmer-markov-mixing-2e.pdf",
      "title": "Levin, Peres & Wilmer, Markov Chains and Mixing Times (2nd ed.)",
      "subtitle": "461 页权威专著 · 耦合、谱隙、松弛时间与总变差混合时间界",
      "pages": 461,
      "fileName": "levin-peres-wilmer-markov-mixing-2e.pdf",
      "docKey": "textbooks_046"
    },
    {
      "label": "Evans & Rosenthal《概率与统计》",
      "pdfUrl": "materials/textbooks/evans-rosenthal-probability-statistics-utoronto.pdf",
      "title": "M. Evans & J. Rosenthal, Probability and Statistics",
      "subtitle": "774 页多伦多开放全书 · 抽样分布、充分统计量、MLE 与假设检验",
      "pages": 774,
      "fileName": "evans-rosenthal-probability-statistics-utoronto.pdf",
      "docKey": "textbooks_043"
    },
    {
      "label": "Gelman《贝叶斯数据分析》BDA3",
      "pdfUrl": "materials/textbooks/gelman-bayesian-data-analysis-3e.pdf",
      "title": "Andrew Gelman et al., Bayesian Data Analysis (3rd ed.)",
      "subtitle": "677 页哥伦比亚权威全书 · 共轭后验、决策论、渐近正态与 MCMC",
      "pages": 677,
      "fileName": "gelman-bayesian-data-analysis-3e.pdf",
      "docKey": "textbooks_044"
    },
    {
      "label": "2022 丘赛官方 4 页标准解答",
      "pdfUrl": "materials/written/2022_probability_and_statistics_22s_soln.pdf",
      "title": "2022 第十三届丘赛 · 概率与统计半决赛官方标准解答",
      "subtitle": "4 页全英文官方解答 · 随机游走、条件期望、极大似然与大样本推导",
      "pages": 4,
      "fileName": "2022_probability_and_statistics_22s_soln.pdf",
      "docKey": "written_080"
    }
  ],
  "compareTables": [
    {
      "title": "官方大纲 6 大模块与站内 8 部权威全本教材 / 剑桥讲义对照",
      "headers": [
        "官方模块",
        "站内全本权威教材",
        "站内剑桥高阶讲义",
        "2019–2026 真题高频考点"
      ],
      "rows": [
        [
          "1. 概率空间、特征函数与收敛模式",
          "Durrett 5e (Ch.1, 3) · Grinstead–Snell",
          "Cambridge Part II Prob & Measure (95p) · Norris (50p)",
          "Borel–Cantelli、特征函数反演与 Lévy 连续性、四种收敛反例与 Scheffé 引理"
        ],
        [
          "2. 条件期望、大数定律、CLT 与集中不等式",
          "Durrett 5e (Ch.2, 4) · Vershynin 2e · van Handel APC550",
          "Cambridge Norris (50p) · Part II Prob & Measure",
          "条件期望正交投影、截断法证 SLLN、Lindeberg–Feller CLT、Hoeffding/Bernstein/McDiarmid 尾界"
        ],
        [
          "3. 鞅、马尔可夫链、泊松过程与布朗运动",
          "Durrett 5e (Ch.4, 5, 7) · LPW 2e (461p) · van Handel SCF",
          "Cambridge Part IB Markov Chains · Part III Adv Prob & Stoch Calc",
          "Doob 停时与一致可积鞅、细致平衡与混合时间/谱隙、布朗运动反射原理与 Itô 公式"
        ],
        [
          "4. 抽样分布、点估计、充分统计量与 Fisher 信息",
          "Evans–Rosenthal (774p) · Durrett 5e",
          "Cambridge Part IB Statistics (53p) · Nickl (132p)",
          "Cochran 定理、指数族充分完备统计量、Rao–Blackwell 与 Lehmann–Scheffé UMVUE、Cramér–Rao 下界"
        ],
        [
          "5. 假设检验、Neyman–Pearson 引理与线性模型",
          "Evans–Rosenthal (Ch.8–10)",
          "Cambridge Nickl Principles of Statistics · Part IB Statistics",
          "Neyman–Pearson 似然比、Karlin–Rubin 单调似然比 UMP、GLRT 与 Wilks 卡方渐近、Gauss–Markov 与 F 检验"
        ],
        [
          "6. 贝叶斯推断、决策论、大样本渐近与随机滤波",
          "Gelman BDA3 (677p) · van Handel SCF (265p)",
          "Cambridge Part III Modern Statistical Methods (67p) · Nickl",
          "共轭后验收缩、Bayes/Minimax 与 James–Stein 不可容许性、MLE 渐近效率、Delta 法与 Kalman 滤波增益"
        ]
      ]
    },
    {
      "title": "六大模块考场必背核心定理、不等式与自检要点（KaTeX 精排）",
      "headers": [
        "模块",
        "核心方程 / 不等式",
        "关键条件与常数",
        "考场自检要点"
      ],
      "rows": [
        [
          "概率与特征函数",
          "$\\varphi_X(t)=\\mathbb{E}[\\mathrm{e}^{\\mathrm{i}tX}],\\; \\varphi_{X+Y}(t)=\\varphi_X(t)\\varphi_Y(t)$",
          "$\\sum \\mathbb{P}(A_n)<\\infty\\Rightarrow \\mathbb{P}(A_n\\text{ i.o.})=0$；反演连续点",
          "确认第二 BC 引理的独立性；检验 $\\varphi_n(t)\\to\\varphi(t)$ 在 $t=0$ 连续"
        ],
        [
          "极限与集中",
          "$\\mathbb{P}(S_n-\\mathbb{E}S_n\\ge t)\\le \\exp\\!\\left(-\\frac{2t^2}{\\sum (b_i-a_i)^2}\\right)$",
          "Lindeberg：$\\frac{1}{s_n^2}\\sum \\mathbb{E}[X_{n,k}^2\\mathbf{1}_{|X_{n,k}|>\\varepsilon s_n}]\\to 0$",
          "独立同分布无二阶矩时检查截断与重尾 Cauchy 反例；区分 $I$ 与 $\\sigma$-代数"
        ],
        [
          "鞅、马氏链与布朗",
          "$\\mathbb{E}[M_\\tau]=\\mathbb{E}[M_0],\\; \\mathrm{d}f(B_t)=f'(B_t)\\mathrm{d}B_t+\\frac{1}{2}f''(B_t)\\mathrm{d}t$",
          "$\\tau\\le K$ 或有界增量 + $\\mathbb{E}[\\tau]<\\infty$；反射 $\\mathbb{P}(M_t\\ge a)=2\\mathbb{P}(B_t\\ge a)$",
          "使用 OST 前务必核验一致可积性或控制收敛条件；不可约+非周期证平稳收敛"
        ],
        [
          "点估计与 Fisher",
          "$\\operatorname{Var}_\\theta(\\hat\\theta)\\ge \\frac{(g'(\\theta))^2}{I_n(\\theta)},\\; I_n(\\theta)=nI_1(\\theta)=-\\mathbb{E}[\\ell''(\\theta)]$",
          "因子分解 $f_\\theta(x)=h(x)g_\\theta(T(x))$；满秩自然参数空间完备",
          "确认支集不依赖 $\\theta$ 才可用 Cramér–Rao；无偏+完备充分即唯一 UMVUE"
        ],
        [
          "假设检验与线性模型",
          "$\\Lambda(x)=\\frac{f_1(x)}{f_0(x)}>k,\\; -2\\log\\lambda_n\\xrightarrow{d}\\chi^2_r,\\; \\hat\\beta=(X^{\\top}X)^{-1}X^{\\top}y$",
          "NP 检验在尺寸 $\\alpha$ 下最大化功效；$\\operatorname{Cov}(\\hat\\beta)=\\sigma^2(X^{\\top}X)^{-1}$",
          "离散分布需在边界 $\\Lambda=k$ 处随机化；检查 $X$ 列满秩与投影矩阵幂等性"
        ],
        [
          "贝叶斯与滤波",
          "$\\sqrt{n}(\\hat\\theta_{\\mathrm{MLE}}-\\theta_0)\\xrightarrow{d}\\mathcal{N}(0, I_1(\\theta_0)^{-1}),\\; K_t=P_{t|t-1}H^{\\top}(HP_{t|t-1}H^{\\top}+R)^{-1}$",
          "平方损失 Bayes 估计为 $\\mathbb{E}[\\theta\\mid X]$；常风险 Bayes 即 Minimax",
          "高维均值 $p\\ge 3$ 警惕 James–Stein 支配；验证后验可积性与 Riccati 稳态"
        ]
      ]
    }
  ],
  "hotKeywords": [
    "Borel-Cantelli",
    "Characteristic Function",
    "Lindeberg",
    "Hoeffding",
    "Sub-Gaussian",
    "Martingale",
    "Optional Stopping",
    "Markov Chain",
    "Mixing Time",
    "Brownian Motion",
    "Ito",
    "Sufficient Statistic",
    "UMVUE",
    "Fisher Information",
    "Cramer-Rao",
    "Neyman-Pearson",
    "Wilks",
    "Bayes",
    "Kalman",
    "2026",
    "Wigner",
    "Large Deviations",
    "SPDE",
    "SLE",
    "Stein",
    "Fano",
    "LASSO",
    "Cambridge Part III",
    "UW-Madison Stat",
    "CU Boulder Prelim",
    "Novikov",
    "Girsanov",
    "Graphical Lasso",
    "Assouad"
  ],
  "synonymMap": {
    "clt": [
      "central limit theorem",
      "lindeberg",
      "characteristic function",
      "中心极限定理"
    ],
    "lln": [
      "law of large numbers",
      "slln",
      "wlln",
      "大数定律"
    ],
    "bc": [
      "borel-cantelli",
      "limsup",
      "infinitely often",
      "波莱尔"
    ],
    "ost": [
      "optional stopping",
      "stopping time",
      "martingale",
      "doob",
      "可选停时"
    ],
    "bm": [
      "brownian motion",
      "wiener",
      "reflection principle",
      "布朗运动"
    ],
    "ito": [
      "ito formula",
      "stochastic calculus",
      "quadratic variation",
      "伊藤"
    ],
    "mc": [
      "markov chain",
      "stationary",
      "mixing time",
      "spectral gap",
      "马尔可夫链"
    ],
    "umvue": [
      "lehmann-scheffe",
      "rao-blackwell",
      "complete sufficient",
      "最小方差无偏"
    ],
    "mle": [
      "maximum likelihood",
      "fisher information",
      "score function",
      "极大似然"
    ],
    "cr": [
      "cramer-rao",
      "fisher information",
      "efficiency",
      "克拉默"
    ],
    "np": [
      "neyman-pearson",
      "likelihood ratio",
      "ump",
      "glrt",
      "假设检验"
    ],
    "ols": [
      "gauss-markov",
      "linear model",
      "projection",
      "最小二乘"
    ],
    "kalman": [
      "kalman filter",
      "riccati",
      "state space",
      "filtering",
      "卡尔曼"
    ],
    "特征函数": [
      "characteristic function",
      "levy",
      "inversion",
      "fourier"
    ],
    "条件期望": [
      "conditional expectation",
      "tower property",
      "projection"
    ],
    "集中不等式": [
      "concentration",
      "hoeffding",
      "bernstein",
      "chernoff",
      "sub-gaussian"
    ],
    "鞅": [
      "martingale",
      "doob",
      "optional stopping",
      "submartingale"
    ],
    "充分统计量": [
      "sufficient statistic",
      "factorization",
      "exponential family",
      "complete"
    ],
    "贝叶斯": [
      "bayesian",
      "posterior",
      "conjugate",
      "minimax",
      "admissibility"
    ]
  },
  "pinyinInitials": {
    "tzhs": [
      "characteristic function",
      "特征函数"
    ],
    "tjqw": [
      "conditional expectation",
      "条件期望"
    ],
    "dsdl": [
      "law of large numbers",
      "大数定律"
    ],
    "zxjx": [
      "central limit theorem",
      "中心极限定理"
    ],
    "jzbds": [
      "concentration",
      "集中不等式"
    ],
    "kxts": [
      "optional stopping",
      "可选停时"
    ],
    "mekf": [
      "markov chain",
      "马尔可夫链"
    ],
    "blyd": [
      "brownian motion",
      "布朗运动"
    ],
    "cftjl": [
      "sufficient statistic",
      "充分统计量"
    ],
    "jdsr": [
      "maximum likelihood",
      "极大似然"
    ],
    "jsjy": [
      "hypothesis testing",
      "假设检验"
    ],
    "bys": [
      "bayesian",
      "贝叶斯"
    ],
    "kem": [
      "kalman",
      "卡尔曼"
    ]
  },
  "paperGroupOrder": [
    "半决赛笔试原卷 · 2019–2026",
    "清华总决赛面试原卷 · Individual / Overall / Team",
    "名校博士资格考与 Part III 真题卷",
    "大题核心引理与关键步骤拆解 · 客观与短证",
    "博士资格考与研究前沿超纲卷",
    "博士资格考超纲客观精测 · 自动判分",
    "6 大模块概念公式速测 · 自动判分"
  ],
  "staticPaperShortcuts": [
    {
      "id": 1,
      "title": "2026 年第十七届丘赛 · 概率与统计半决赛笔试（全真原卷）"
    },
    {
      "id": 2,
      "title": "2025 年第十六届丘赛 · 概率与统计半决赛笔试（全真原卷）"
    },
    {
      "id": 3,
      "title": "2024 年第十五届丘赛 · 概率与统计半决赛笔试（全真原卷）"
    },
    {
      "id": 4,
      "title": "2023 年第十四届丘赛 · 概率与统计半决赛笔试（全真原卷）"
    },
    {
      "id": 5,
      "title": "2022 年第十三届丘赛 · 概率与统计半决赛笔试（含官方标准解答）"
    },
    {
      "id": 6,
      "title": "2021 年第十二届丘赛 · 概率与统计半决赛笔试（含官方标准解答）"
    },
    {
      "id": 7,
      "title": "2020 年第十一届丘赛 · 概率与统计半决赛笔试（含官方标准解答）"
    },
    {
      "id": 8,
      "title": "2019 年第十届丘赛 · 概率与统计半决赛个人笔试（全真原卷）"
    },
    {
      "id": 9,
      "title": "2019 年第十届丘赛 · 概率与统计半决赛团体笔试（全真原卷）"
    },
    {
      "id": 10,
      "title": "2025 总决赛 · 概率与统计个人单项赛（Individual）"
    },
    {
      "id": 11,
      "title": "2024 总决赛 · 概率与统计个人单项赛（Individual）"
    },
    {
      "id": 12,
      "title": "2023 总决赛 · 概率与统计个人单项赛（Individual）"
    },
    {
      "id": 27,
      "title": "2021 年第十二届丘赛 · 概率统计总决赛个人单项赛（含官方解答精排）"
    },
    {
      "id": 28,
      "title": "2020 年第十一届丘赛 · 概率统计总决赛个人单项赛（原卷补全精解）"
    },
    {
      "id": 29,
      "title": "博士资格考与研究前沿超纲卷 I · 随机矩阵、大偏差与矩阵集中"
    },
    {
      "id": 30,
      "title": "博士资格考与研究前沿超纲卷 II · 随机分析、SPDE、SLE 与马尔可夫截断"
    },
    {
      "id": 31,
      "title": "博士资格考与研究前沿超纲卷 III · 极小极大下界、高维统计与信息论决策"
    },
    {
      "id": 32,
      "title": "博士资格考超纲客观精测 I · 随机矩阵、大偏差与 Stein 逼近"
    },
    {
      "id": 33,
      "title": "博士资格考超纲客观精测 II · 随机微积分、SPDE、SLE 与混合截断"
    },
    {
      "id": 34,
      "title": "博士资格考超纲客观精测 III · 极小极大信息论下界、高维稀疏与经验过程"
    },
    {
      "id": 23,
      "title": "模块 3 专项速测 · 鞅、马尔可夫链、泊松过程与布朗运动（10题自动判分）"
    },
    {
      "id": 24,
      "title": "模块 4 专项速测 · 抽样分布、点估计、充分统计量与 Fisher 信息（10题自动判分）"
    },
    {
      "id": 25,
      "title": "模块 5 专项速测 · 假设检验、Neyman-Pearson 引理与线性模型（10题自动判分）"
    },
    {
      "id": 26,
      "title": "模块 6 专项速测 · 贝叶斯推断、决策论、大样本渐近与随机滤波（10题自动判分）"
    },
    {
      "id": 35,
      "title": "剑桥 Part III 概率与随机分析真题卷 · 2024（原卷精解）"
    },
    {
      "id": 36,
      "title": "剑桥 Part III 现代统计与信息论真题卷 · 2024（原卷精解）"
    },
    {
      "id": 37,
      "title": "CU Boulder 概率与统计博士初试真题卷 · 2024–2025（原卷精解）"
    },
    {
      "id": 38,
      "title": "剑桥 Part III 2023 高等概率/贝叶斯 & CU Boulder 2023 精选真题卷（原卷精解）"
    },
    {
      "id": 39,
      "title": "大题核心引理与关键步骤拆解 · 客观精练 I（15 题自动判分）"
    },
    {
      "id": 40,
      "title": "大题核心引理与关键步骤拆解 · 客观精练 II（15 题自动判分）"
    },
    {
      "id": 41,
      "title": "大题核心引理独立证明专练（10 题短证拆解）"
    }
  ],
  "pptPdfMap": {
    "individual_2012_Probability_1_.pdf": {
      "pdfUrl": "materials/finals/individual_2012_Probability_1_.pdf",
      "totalSlides": 8,
      "displayName": "2012 丘赛清华总决赛（个人赛）"
    },
    "individual_2012_Probability_2_.pdf": {
      "pdfUrl": "materials/finals/individual_2012_Probability_2_.pdf",
      "totalSlides": 8,
      "displayName": "2012 丘赛清华总决赛（个人赛）"
    },
    "individual_2013_Probability_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2013_Probability_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2013 丘赛清华总决赛（个人赛）"
    },
    "individual_2014_Probability_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2014_Probability_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2014 丘赛清华总决赛（个人赛）"
    },
    "individual_2015_Probability_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2015_Probability_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2015 丘赛清华总决赛（个人赛）"
    },
    "individual_2016_Probability_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2016_Probability_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2016 丘赛清华总决赛（个人赛）"
    },
    "individual_2017_Probability_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2017_Probability_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2017 丘赛清华总决赛（个人赛）"
    },
    "individual_2018_Probability_and_Statistics_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2018_Probability_and_Statistics_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛清华总决赛（个人赛）"
    },
    "individual_2019_prob-individual.pdf": {
      "pdfUrl": "materials/finals/individual_2019_prob-individual.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（个人赛）"
    },
    "individual_2019_stat-individual.pdf": {
      "pdfUrl": "materials/finals/individual_2019_stat-individual.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（个人赛）"
    },
    "individual_2020_Probability_and_Statistics_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2020_Probability_and_Statistics_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2020 丘赛清华总决赛（个人赛）"
    },
    "individual_2021_Probability_Individual_Solutions_.pdf": {
      "pdfUrl": "materials/finals/individual_2021_Probability_Individual_Solutions_.pdf",
      "totalSlides": 5,
      "displayName": "2021 丘赛清华总决赛（个人赛）"
    },
    "individual_2022_Probability_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2022_Probability_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2022 丘赛清华总决赛（个人赛）"
    },
    "individual_2023_Prob_Stat_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2023_Prob_Stat_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2023 丘赛清华总决赛（个人赛）"
    },
    "individual_2024_Prob_Stat_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2024_Prob_Stat_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2024 丘赛清华总决赛（个人赛）"
    },
    "individual_2025_Prob_Stat_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2025_Prob_Stat_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2025 丘赛清华总决赛（个人赛）"
    },
    "overall_2013_Probability_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2013_Probability_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2013 丘赛清华总决赛（综合赛）"
    },
    "overall_2015_Probability_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2015_Probability_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2015 丘赛清华总决赛（综合赛）"
    },
    "overall_2016_Probability_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2016_Probability_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2016 丘赛清华总决赛（综合赛）"
    },
    "overall_2017_Probability_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2017_Probability_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2017 丘赛清华总决赛（综合赛）"
    },
    "overall_2018_Probability_and_Statistics_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2018_Probability_and_Statistics_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛清华总决赛（综合赛）"
    },
    "overall_2019_prob-personal-overall.pdf": {
      "pdfUrl": "materials/finals/overall_2019_prob-personal-overall.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（综合赛）"
    },
    "overall_2019_Stat-personal-overall.pdf": {
      "pdfUrl": "materials/finals/overall_2019_Stat-personal-overall.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（综合赛）"
    },
    "overall_2020_Probability_and_Statistics_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2020_Probability_and_Statistics_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2020 丘赛清华总决赛（综合赛）"
    },
    "overall_2021_Probability_Overall_S_.pdf": {
      "pdfUrl": "materials/finals/overall_2021_Probability_Overall_S_.pdf",
      "totalSlides": 3,
      "displayName": "2021 丘赛清华总决赛（综合赛）"
    },
    "overall_2022_Probability_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2022_Probability_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2022 丘赛清华总决赛（综合赛）"
    },
    "overall_2023_Prob_Stat_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2023_Prob_Stat_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2023 丘赛清华总决赛（综合赛）"
    },
    "overall_2024_Prob_Stat_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2024_Prob_Stat_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2024 丘赛清华总决赛（综合赛）"
    },
    "overall_2025_Prob_Stat_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2025_Prob_Stat_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2025 丘赛清华总决赛（综合赛）"
    },
    "team_2013_Probability_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2013_Probability_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2013 丘赛清华总决赛（团体赛）"
    },
    "team_2014_Probability_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2014_Probability_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2014 丘赛清华总决赛（团体赛）"
    },
    "team_2015_Probability_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2015_Probability_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2015 丘赛清华总决赛（团体赛）"
    },
    "team_2016_Probability_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2016_Probability_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2016 丘赛清华总决赛（团体赛）"
    },
    "team_2017_Probability_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2017_Probability_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2017 丘赛清华总决赛（团体赛）"
    },
    "team_2018_Probability_and_Statistics-team.pdf": {
      "pdfUrl": "materials/finals/team_2018_Probability_and_Statistics-team.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛清华总决赛（团体赛）"
    },
    "team_2019_prob-team.pdf": {
      "pdfUrl": "materials/finals/team_2019_prob-team.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（团体赛）"
    },
    "team_2019_stat-team.pdf": {
      "pdfUrl": "materials/finals/team_2019_stat-team.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（团体赛）"
    },
    "team_2023_Prob_Stat_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2023_Prob_Stat_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2023 丘赛清华总决赛（团体赛）"
    },
    "team_2024_Prob_Stat_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2024_Prob_Stat_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2024 丘赛清华总决赛（团体赛）"
    },
    "team_2025_Prob_Stat_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2025_Prob_Stat_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2025 丘赛清华总决赛（团体赛）"
    },
    "yau-probstat-official-syllabus.pdf": {
      "pdfUrl": "materials/syllabus/yau-probstat-official-syllabus.pdf",
      "totalSlides": 3,
      "displayName": "官方考试大纲"
    },
    "durrett-pte-5e.pdf": {
      "pdfUrl": "materials/textbooks/durrett-pte-5e.pdf",
      "totalSlides": 490,
      "displayName": "Rick Durrett《概率论：理论与例子》5e"
    },
    "evans-rosenthal-probability-statistics-utoronto.pdf": {
      "pdfUrl": "materials/textbooks/evans-rosenthal-probability-statistics-utoronto.pdf",
      "totalSlides": 774,
      "displayName": "Evans & Rosenthal《概率与统计》"
    },
    "gelman-bayesian-data-analysis-3e.pdf": {
      "pdfUrl": "materials/textbooks/gelman-bayesian-data-analysis-3e.pdf",
      "totalSlides": 677,
      "displayName": "Gelman 等《贝叶斯数据分析》BDA3"
    },
    "grinstead-snell-intro-probability.pdf": {
      "pdfUrl": "materials/textbooks/grinstead-snell-intro-probability.pdf",
      "totalSlides": 518,
      "displayName": "Grinstead & Snell《概率论导论》"
    },
    "levin-peres-wilmer-markov-mixing-2e.pdf": {
      "pdfUrl": "materials/textbooks/levin-peres-wilmer-markov-mixing-2e.pdf",
      "totalSlides": 461,
      "displayName": "Levin–Peres–Wilmer《马尔可夫链与混合时间》2e"
    },
    "van-handel-probability-high-dimension-princeton.pdf": {
      "pdfUrl": "materials/textbooks/van-handel-probability-high-dimension-princeton.pdf",
      "totalSlides": 326,
      "displayName": "Ramon van Handel《高维概率》Princeton APC550"
    },
    "van-handel-stochastic-calculus-filtering-control.pdf": {
      "pdfUrl": "materials/textbooks/van-handel-stochastic-calculus-filtering-control.pdf",
      "totalSlides": 265,
      "displayName": "Ramon van Handel《随机微积分、滤波与随机控制》"
    },
    "vershynin-high-dimensional-probability-2e.pdf": {
      "pdfUrl": "materials/textbooks/vershynin-high-dimensional-probability-2e.pdf",
      "totalSlides": 341,
      "displayName": "Vershynin《高维概率论》2e"
    },
    "cambridge-nickl-principles-of-statistics.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-nickl-principles-of-statistics.pdf",
      "totalSlides": 132,
      "displayName": "剑桥 Richard Nickl《统计学原理》"
    },
    "cambridge-norris-prob-measure.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-norris-prob-measure.pdf",
      "totalSlides": 50,
      "displayName": "剑桥 James Norris《概率与测度》"
    },
    "cambridge-part1b-markov-chains.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-part1b-markov-chains.pdf",
      "totalSlides": 42,
      "displayName": "剑桥 Part IB《马尔可夫链》讲义"
    },
    "cambridge-part1b-statistics-lent.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-part1b-statistics-lent.pdf",
      "totalSlides": 53,
      "displayName": "剑桥 Part IB《数理统计》讲义"
    },
    "cambridge-part2-probability-and-measure.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-part2-probability-and-measure.pdf",
      "totalSlides": 95,
      "displayName": "剑桥 Part II《概率与测度》讲义"
    },
    "cambridge-part3-advanced-probability.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-part3-advanced-probability.pdf",
      "totalSlides": 61,
      "displayName": "剑桥 Part III《高等概率论》讲义"
    },
    "cambridge-part3-modern-statistical-methods.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-part3-modern-statistical-methods.pdf",
      "totalSlides": 67,
      "displayName": "剑桥 Part III《现代统计方法》讲义"
    },
    "cambridge-part3-stochastic-calc-lent.pdf": {
      "pdfUrl": "materials/uni-notes/cambridge-part3-stochastic-calc-lent.pdf",
      "totalSlides": 51,
      "displayName": "剑桥 Part III《随机微积分与应用》讲义"
    },
    "2010_Applied_Computational_Probability_and_Statistics-individual.pdf": {
      "pdfUrl": "materials/written/2010_Applied_Computational_Probability_and_Statistics-individual.pdf",
      "totalSlides": 2,
      "displayName": "2010 丘赛半决赛个人笔试原卷"
    },
    "2010_Applied_Computational_Probability_and_Statistics-team.pdf": {
      "pdfUrl": "materials/written/2010_Applied_Computational_Probability_and_Statistics-team.pdf",
      "totalSlides": 3,
      "displayName": "2010 丘赛半决赛团体卷"
    },
    "2011_2.AppliedMathProb-Individual-2011.pdf": {
      "pdfUrl": "materials/written/2011_2.AppliedMathProb-Individual-2011.pdf",
      "totalSlides": 3,
      "displayName": "2011 丘赛半决赛个人笔试原卷"
    },
    "2011_6.AppliedMathProb-Team-2011.pdf": {
      "pdfUrl": "materials/written/2011_6.AppliedMathProb-Team-2011.pdf",
      "totalSlides": 2,
      "displayName": "2011 丘赛半决赛团体卷"
    },
    "2012_Probability2012_individual_.pdf": {
      "pdfUrl": "materials/written/2012_Probability2012_individual_.pdf",
      "totalSlides": 2,
      "displayName": "2012 丘赛半决赛个人笔试原卷"
    },
    "2012_Probability2012_team_.pdf": {
      "pdfUrl": "materials/written/2012_Probability2012_team_.pdf",
      "totalSlides": 2,
      "displayName": "2012 丘赛半决赛团体卷"
    },
    "2013_probability2013_individual_.pdf": {
      "pdfUrl": "materials/written/2013_probability2013_individual_.pdf",
      "totalSlides": 2,
      "displayName": "2013 丘赛半决赛个人笔试原卷"
    },
    "2013_TeamProblems2013.pdf": {
      "pdfUrl": "materials/written/2013_TeamProblems2013.pdf",
      "totalSlides": 12,
      "displayName": "2013 丘赛半决赛团体卷"
    },
    "2014_probability2014_individual_.pdf": {
      "pdfUrl": "materials/written/2014_probability2014_individual_.pdf",
      "totalSlides": 2,
      "displayName": "2014 丘赛半决赛个人笔试原卷"
    },
    "2014_probability2014_team_.pdf": {
      "pdfUrl": "materials/written/2014_probability2014_team_.pdf",
      "totalSlides": 2,
      "displayName": "2014 丘赛半决赛团体卷"
    },
    "2015_probability2015-individual.pdf": {
      "pdfUrl": "materials/written/2015_probability2015-individual.pdf",
      "totalSlides": 1,
      "displayName": "2015 丘赛半决赛个人笔试原卷"
    },
    "2015_team-probability2015.pdf": {
      "pdfUrl": "materials/written/2015_team-probability2015.pdf",
      "totalSlides": 2,
      "displayName": "2015 丘赛半决赛团体卷"
    },
    "2016_probability2016-individual.pdf": {
      "pdfUrl": "materials/written/2016_probability2016-individual.pdf",
      "totalSlides": 1,
      "displayName": "2016 丘赛半决赛个人笔试原卷"
    },
    "2017_probability2017-individual.pdf": {
      "pdfUrl": "materials/written/2017_probability2017-individual.pdf",
      "totalSlides": 2,
      "displayName": "2017 丘赛半决赛个人笔试原卷"
    },
    "2018_probability2018-individual.pdf": {
      "pdfUrl": "materials/written/2018_probability2018-individual.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛半决赛个人笔试原卷"
    },
    "2019_ProbaStat2019-individual.pdf": {
      "pdfUrl": "materials/written/2019_ProbaStat2019-individual.pdf",
      "totalSlides": 2,
      "displayName": "2019 丘赛半决赛个人笔试原卷"
    },
    "2019_ProbaStat2019-team.pdf": {
      "pdfUrl": "materials/written/2019_ProbaStat2019-team.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛半决赛团体卷"
    },
    "2020_probability_and_statistics_20.pdf": {
      "pdfUrl": "materials/written/2020_probability_and_statistics_20.pdf",
      "totalSlides": 2,
      "displayName": "2020 丘赛半决赛个人笔试原卷"
    },
    "2020_probability_and_statistics_soln_20.pdf": {
      "pdfUrl": "materials/written/2020_probability_and_statistics_soln_20.pdf",
      "totalSlides": 5,
      "displayName": "2020 丘赛半决赛官方解答"
    },
    "2021_probability_and_statistics_21s.pdf": {
      "pdfUrl": "materials/written/2021_probability_and_statistics_21s.pdf",
      "totalSlides": 2,
      "displayName": "2021 丘赛半决赛个人笔试原卷"
    },
    "2021_probability_and_statistics_21s_soln.pdf": {
      "pdfUrl": "materials/written/2021_probability_and_statistics_21s_soln.pdf",
      "totalSlides": 5,
      "displayName": "2021 丘赛半决赛官方解答"
    },
    "2022_probability_and_statistics_22s.pdf": {
      "pdfUrl": "materials/written/2022_probability_and_statistics_22s.pdf",
      "totalSlides": 2,
      "displayName": "2022 丘赛半决赛个人笔试原卷"
    },
    "2022_probability_and_statistics_22s_soln.pdf": {
      "pdfUrl": "materials/written/2022_probability_and_statistics_22s_soln.pdf",
      "totalSlides": 4,
      "displayName": "2022 丘赛半决赛官方解答"
    },
    "2023_probability_statistics.pdf": {
      "pdfUrl": "materials/written/2023_probability_statistics.pdf",
      "totalSlides": 2,
      "displayName": "2023 丘赛半决赛个人笔试原卷"
    },
    "2024_2024_statistics.pdf": {
      "pdfUrl": "materials/written/2024_2024_statistics.pdf",
      "totalSlides": 2,
      "displayName": "2024 丘赛半决赛个人笔试原卷"
    },
    "2025_statistics.pdf": {
      "pdfUrl": "materials/written/2025_statistics.pdf",
      "totalSlides": 2,
      "displayName": "2025 丘赛半决赛个人笔试原卷"
    },
    "2026_2026_statistics.pdf": {
      "pdfUrl": "materials/written/2026_2026_statistics.pdf",
      "totalSlides": 2,
      "displayName": "2026 丘赛半决赛个人笔试原卷"
    }
  },
  "chapterToDeck": {
    "ch1": "cambridge-part2-probability-and-measure.pdf",
    "ch2": "cambridge-norris-prob-measure.pdf",
    "ch3": "cambridge-part3-advanced-probability.pdf",
    "ch4": "cambridge-part1b-statistics-lent.pdf",
    "ch5": "cambridge-nickl-principles-of-statistics.pdf",
    "ch6": "cambridge-part3-modern-statistical-methods.pdf"
  }
};

export const SITE_CONFIG: SiteConfig = {
  ...RAW,
  examSchedule: {
    ...RAW.examSchedule,
    status: RAW.examSchedule.status as 'projected' | 'official',
  },
  classifyPaperGroup(p: MockPaper) {
    if (p.title.includes('大题核心引理') || p.title.includes('引理独立证明') || p.title.includes('步骤拆解')) {
      return '大题核心引理与关键步骤拆解 · 客观与短证';
    }
    if (/(MIT|剑桥 Part III|UC 伯克利|哈佛数学系|CU Boulder|UIowa)/.test(p.title)) {
      return '名校博士资格考与 Part III 真题卷';
    }
    if (p.title.includes('超纲客观精测')) {
      return '博士资格考超纲客观精测 · 自动判分';
    }
    if (p.title.includes('博士资格考与研究前沿') || p.title.includes('研究前沿超纲')) {
      return '博士资格考与研究前沿超纲卷';
    }
    if (p.title.includes('专项速测') || p.title.includes('自动判分')) {
      return '6 大模块概念公式速测 · 自动判分';
    }
    if (p.title.includes('总决赛')) {
      return '清华总决赛面试原卷 · Individual / Overall / Team';
    }
    return '半决赛笔试原卷 · 2019–2026';
  },
};
