export type ICTConcept =
  | 'Fair Value Gap (FVG)'
  | 'Order Block (OB)'
  | 'Liquidity Sweep (BSL/SSL)'
  | 'Market Structure Shift (MSS)'
  | 'Silver Bullet'
  | 'Optimal Trade Entry (OTE)'
  | 'Breaker Block'
  | 'Inversion FVG'
  | 'Power of 3 (AMD)'
  | 'Turtle Soup'
  | 'SMT Divergence'
  | 'Judas Swing'
  | 'Unicorn'
  | '2022-modellen'
  | 'Balanced Price Range (BPR)';

export type KillZoneType =
  | 'Asia Session (20-00 EST / 02-06 CET)'
  | 'London Open (02-05 EST / 08-11 CET)'
  | 'NY AM Session (09:30-11 EST / 15:30-17 CET)'
  | 'NY PM Session (13:30-16 EST / 19:30-22 CET)'
  | 'Outside Kill Zone';

export type EmotionState =
  | 'Lugn & Disciplinerad'
  | 'FOMO / Stress'
  | 'Hämnd-trade (Revenge)'
  | 'Tveksam / Rädd'
  | 'Övermodig / Girig';

export type TradeResult = 'WIN' | 'LOSS' | 'BREAKEVEN' | 'OPEN';

export interface TakeProfitLevel {
  id: string;
  price: number;
  percentage: number; // e.g. 50% for TP1, 50% for TP2
  label?: string; // e.g. "TP1 (Sweep)", "TP2 (HTF OB)"
  hit?: boolean;
}

export interface AccountPayout {
  id: string;
  amount: number;
  date: string;
  notes?: string;
  processedBy?: string;
}

export type PropAccountCategory =
  | 'Eval / Challenge'
  | 'Paid Account / Funded'
  | 'Live (Prop Firm)'
  | 'Personal Account';

export type DrawdownType =
  | 'Trailing Drawdown'
  | 'EOD Drawdown'
  | 'Static Drawdown';

export interface TradingAccount {
  id: string;
  name: string; // e.g. "Topstep 50k Funded #1", "Apex 150k Eval"
  balance: number;
  initialBalance: number;
  currency: string; // '$', 'SEK', '€', '£'
  accountType?: PropAccountCategory | string;
  drawdownType?: DrawdownType | string;
  maxDrawdownAmount?: number; // e.g. 2000 for $2,000 max drawdown
  drawdownFloor?: number; // e.g. 48000 for $50k account with $2k max DD
  payouts?: AccountPayout[];
  totalPayouts?: number;
  profitTarget?: number; // e.g. 53000 for $3k profit target
  isBust: boolean;
  bustDate?: string;
  createdAt: string;
  notes?: string;
}

export interface Trade {
  id: string;
  /** Example trade shipped for guest mode. Never counted in the user's statistics. */
  isDemo?: boolean;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  symbol: string; // e.g. NQ, ES, EURUSD, BTCUSD
  type: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number; // Primary TP
  takeProfits?: TakeProfitLevel[]; // Multiple TPs
  exitPrice?: number;
  timeframe: string; // e.g. 1m, 5m, 15m, 1h, 4h
  ictConcepts: ICTConcept[];
  killZone: KillZoneType;
  pnlDollar?: number;
  rMultiple?: number;
  result: TradeResult;
  emotion: EmotionState;
  executionScore: number; // 1-10
  followedPlan: boolean;
  accountId?: string;
  screenshotUrl?: string;
  notes?: string;
  lessons?: string;
}

export type SourceType = 'FILE' | 'TEXT' | 'URL';

export interface SourceItem {
  id: string;
  title: string;
  type: SourceType;
  content: string; // Text content, document text or URL description
  url?: string;
  fileName?: string;
  fileSize?: string;
  createdAt: string;
  isActive: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  text: string;
  /** Which mentor-team role led this answer (STRATEGIST, EXECUTOR, RISK, COACH, or CHART = by timeframe). */
  mentorRole?: string;
  /** Response mode the server used (LIVE_ENTRY, STATUS, HTF_DEEP, …). */
  responseMode?: string;
  imageUrl?: string;
  imageUrls?: string[];
  /** Timeframe tag per attached chart (same order as imageUrls), e.g. '4H', '1m', 'AUTO'. */
  imageTags?: string[];
  attachedSources?: { title: string; type: SourceType; url?: string }[];
  ictAnalysis?: {
    setupQuality?: 'HÖG' | 'MEDEL' | 'LÅG / UNDVIK';
    confluenceScore?: number;
    conceptsFound?: string[];
    riskReward?: number;
    recommendation?: string;
  };
}

export interface ChartAnalysisResult {
  title: string;
  marketBias: 'Bullish' | 'Bearish' | 'Neutral / Sideways';
  setupQuality: 'HÖG' | 'MEDEL' | 'LÅG / UNDVIK';
  confluenceScore: number; // 1-10
  smtAnalysis?: {
    hasDivergence: boolean;
    divergenceType: string;
    strongerSymbol: string;
    explanation: string;
  };
  identifiedConcepts: {
    concept: string;
    description: string;
  }[];
  keyLevels: {
    type: 'BSL' | 'SSL' | 'FVG' | 'OB' | 'EQ';
    priceLevel: string;
  }[];
  suggestedTrade?: {
    type: 'LONG' | 'SHORT';
    entryRange: string;
    stopLoss: string;
    takeProfit: string;
    estimatedRR: number;
  } | null;
  /** Where price is most likely drawn next, per the DOL engine in the mentor prompt. */
  drawOnLiquidity?: {
    primaryTarget: string;
    targetPrice?: string;
    whyThisTarget: string;
    firstLikelySweep?: string;
    alreadyTaken?: string[];
    invalidation: string;
    confidence: number;
    missingConfirmation?: string;
  };
  /** Low-timeframe analyses (1m–5m): ranked, concrete entry alternatives. Empty = no valid setup now. */
  entryOptions?: {
    model: string;
    trigger: string;
    entry: string;
    stopLoss: string;
    takeProfit: string;
    rr?: number;
    validUntil?: string;
  }[];
  /** ICT_PANEL when the screenshot carried the ICT Levels Panel table. */
  dataSource?: 'ICT_PANEL' | 'IMAGE_ONLY';
  psychologicalWarning?: string;
  fullAnalysisText: string;
}

export interface MentorMemory {
  id: string;
  date: string;
  category: 'DISCIPLINE' | 'STRATEGY' | 'EMOTION' | 'PATTERN';
  insight: string;
  confidence: 'HIGH' | 'MEDIUM';
  autoGenerated?: boolean;
}

export type MentorPersonalityId =
  | 'MICHAEL_ICT'
  | 'STANDARD_ICT'
  | 'DRILL_SERGEANT'
  | 'SOCRATIC_ANALYST'
  | 'ZEN_PSYCHOLOGIST'
  | 'QUANT_RISK_MATH'
  | 'ENCOURAGING_BRO'
  | 'RETAIL_RICK'
  | 'LUMI_ICT_PRODIGY'
  | 'SOPHIA_RISK_DISCIPLINE'
  | 'MACRO_FUNDAMENTAL'
  | 'SOCRATIC_QUANT_MACRO_HYBRID';

export interface CustomPromptButton {
  id: string;
  label: string;
  templateText: string;
  enabled: boolean;
}

export interface MentorProfile {
  name: string;
  title: string;
  /** Legacy (12 personalities). Mapped to a tone by resolveTone() for existing users. */
  personalityId?: MentorPersonalityId;
  /** Mentor team: AUTO picks the role per situation; a role id locks it (a risk veto still overrides). */
  roleLock?: 'AUTO' | 'STRATEGIST' | 'EXECUTOR' | 'RISK' | 'COACH';
  tone?: 'PRO' | 'DIRECT' | 'TEACHER' | 'HARD' | 'ICT_PURIST';
  avatarStyle?: string;
  language?: 'sv' | 'en';
  coreSources: SourceItem[];
  memories: MentorMemory[];
  customButtons?: CustomPromptButton[];
}

export interface BehavioralPattern {
  id: string;
  type: 'WARNING' | 'STRENGTH' | 'INSIGHT';
  title: string;
  description: string;
  impact: string; // e.g. "-2.4R totalt", "+4.2R vinst"
  actionItem: string;
}

export interface WeeklyReport {
  id: string;
  weekNumber: number;
  year: number;
  startDate: string;
  endDate: string;
  totalTrades: number;
  winCount: number;
  lossCount: number;
  breakevenCount: number;
  winRatePct: number;
  totalR: number;
  netPnL: number;
  profitFactor: number;
  executionAvgScore: number;
  followedPlanPct: number;
  aiCritique: {
    summary: string;
    strengths: string[];
    weaknesses: string[];
    actionItemsForNextWeek: string[];
    disciplineVerdict: string;
  };
}

export interface RiskSettings {
  accountBalance: number;
  targetBalance: number;
  maxDailyLossPct: number; // e.g. 2%
  maxRiskPerTradePct: number; // e.g. 1%
  maxTradesPerDay: number; // e.g. 3
  dailyPnlLockout: number; // e.g. -$500 -> stop trading today
}

export type DisciplineMode = 'SOFT' | 'STANDARD' | 'STRICT' | 'MANUAL' | 'DISABLED';

export interface DisciplineSettings {
  disciplineMode?: DisciplineMode;
  triggerAfterChartAnalysis: boolean;
  triggerInactivityTimer: boolean;
  triggerAfterLoss: boolean;
  triggerPreTrade: boolean;
  inactivityMinutes: number;
  enableTiltDetectionIndex: boolean;
  enablePreSessionChecklist: boolean;
  enablePreSessionMindsetProtocol: boolean;
  preSessionProtocolMinutes: number; // e.g. 1, 3, 5
}

export interface GoalMilestone {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  isAchieved: boolean;
  notes?: string;
}

export interface UserApiSettings {
  userApiKey?: string;
  grantedHostApiKeyAccess?: boolean;
  freeQueriesUsed?: number;
  language?: 'sv' | 'en';
  compactMode?: boolean;
}

export interface TradingBadge {
  id: string;
  title: string;
  titleEn: string;
  category: 'TIME' | 'TRADES' | 'STREAK' | 'DISCIPLINE' | 'ACCOUNT';
  description: string;
  descriptionEn: string;
  iconName: string; // 'Clock' | 'Trophy' | 'Award' | 'Zap' | 'ShieldCheck' | 'Target' | 'Flame' | 'DollarSign'
  requiredValue: number;
  currentValue: number;
  unit: 'hours' | 'trades' | 'streak' | 'pct' | 'count';
  isUnlocked: boolean;
  unlockedAt?: string;
}

export interface StudyLogItem {
  id: string;
  date: string;
  hours: number;
  topic: string; // e.g. "ICT 2022 Mentorship Ep 4", "Backtesting NQ Silver Bullet"
  notes?: string;
}
