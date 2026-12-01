import { Trade, BehavioralPattern, KillZoneType, RiskSettings } from '../types';

export function calculateTradeMetrics(trades: Trade[]) {
  if (!trades || trades.length === 0) {
    return {
      totalTrades: 0,
      winCount: 0,
      lossCount: 0,
      breakevenCount: 0,
      winRatePct: 0,
      totalPnL: 0,
      totalR: 0,
      profitFactor: 0,
      avgExecutionScore: 0,
      followedPlanPct: 0,
      avgWinR: 0,
      avgLossR: 0,
    };
  }

  const completed = trades.filter((t) => t.result !== 'OPEN');
  const winCount = completed.filter((t) => t.result === 'WIN').length;
  const lossCount = completed.filter((t) => t.result === 'LOSS').length;
  const breakevenCount = completed.filter((t) => t.result === 'BREAKEVEN').length;
  const winRatePct = completed.length > 0 ? (winCount / completed.length) * 100 : 0;

  const totalPnL = trades.reduce((acc, t) => acc + (t.pnlDollar || 0), 0);
  const totalR = trades.reduce((acc, t) => acc + (t.rMultiple || 0), 0);

  const winsPnL = trades.filter((t) => (t.pnlDollar || 0) > 0).reduce((acc, t) => acc + (t.pnlDollar || 0), 0);
  const lossesPnL = Math.abs(trades.filter((t) => (t.pnlDollar || 0) < 0).reduce((acc, t) => acc + (t.pnlDollar || 0), 0));

  const profitFactor = lossesPnL > 0 ? winsPnL / lossesPnL : winsPnL > 0 ? 99.9 : 0;

  const avgExecutionScore =
    trades.length > 0 ? trades.reduce((acc, t) => acc + (t.executionScore || 0), 0) / trades.length : 0;

  const followedPlanCount = trades.filter((t) => t.followedPlan).length;
  const followedPlanPct = trades.length > 0 ? (followedPlanCount / trades.length) * 100 : 0;

  const winRSum = trades.filter((t) => (t.rMultiple || 0) > 0).reduce((acc, t) => acc + (t.rMultiple || 0), 0);
  const lossRSum = Math.abs(trades.filter((t) => (t.rMultiple || 0) < 0).reduce((acc, t) => acc + (t.rMultiple || 0), 0));

  const avgWinR = winCount > 0 ? winRSum / winCount : 0;
  const avgLossR = lossCount > 0 ? lossRSum / lossCount : 0;

  return {
    totalTrades: trades.length,
    winCount,
    lossCount,
    breakevenCount,
    winRatePct: Math.round(winRatePct * 10) / 10,
    totalPnL,
    totalR: Math.round(totalR * 100) / 100,
    profitFactor: Math.round(profitFactor * 100) / 100,
    avgExecutionScore: Math.round(avgExecutionScore * 10) / 10,
    followedPlanPct: Math.round(followedPlanPct * 10) / 10,
    avgWinR: Math.round(avgWinR * 100) / 100,
    avgLossR: Math.round(avgLossR * 100) / 100,
  };
}

export function detectBehavioralPatterns(trades: Trade[]): BehavioralPattern[] {
  const patterns: BehavioralPattern[] = [];

  if (trades.length < 3) {
    return [
      {
        id: 'p0',
        type: 'INSIGHT',
        title: 'Samlar in data',
        description: 'Logga minst 5-10 trades för att låsa upp djupgående AI-analys av dina psykologiska mönster.',
        impact: 'Pågående',
        actionItem: 'Fortsätt logga varje trade med känslotagg och exekveringspoäng.',
      },
    ];
  }

  // Check Killzone performance
  const outsideKillZone = trades.filter((t) => t.killZone === 'Outside Kill Zone');
  const insideKillZone = trades.filter((t) => t.killZone !== 'Outside Kill Zone');

  if (outsideKillZone.length > 0) {
    const outsidePnL = outsideKillZone.reduce((acc, t) => acc + (t.pnlDollar || 0), 0);
    const outsideWins = outsideKillZone.filter((t) => t.result === 'WIN').length;
    const outsideWR = Math.round((outsideWins / outsideKillZone.length) * 100);

    if (outsidePnL < 0 || outsideWR < 40) {
      patterns.push({
        id: 'p-kz-leak',
        type: 'WARNING',
        title: '⚠️ Läckage utanför Kill Zones',
        description: `Du har ${outsideKillZone.length} trades utanför godkända ICT Kill Zones med ${outsideWR}% winrate.`,
        impact: `${outsidePnL < 0 ? outsidePnL.toLocaleString() + ' $' : outsideWR + '% WR'}`,
        actionItem: `Trada enbart inom Kill Zones: London Open (${formatNyWindow(ICT_KILL_ZONES[1])}) eller NY AM (${formatNyWindow(ICT_KILL_ZONES[2])}).`,
      });
    }
  }

  // Check Revenge Trading / Emotion impact
  const fomoOrRevenge = trades.filter((t) => t.emotion === 'FOMO / Stress' || t.emotion === 'Hämnd-trade (Revenge)');
  if (fomoOrRevenge.length > 0) {
    const emotionLoss = fomoOrRevenge.reduce((acc, t) => acc + (t.pnlDollar || 0), 0);
    patterns.push({
      id: 'p-emotion',
      type: 'WARNING',
      title: '🚨 Emotionella Trades (FOMO & Hämnd)',
      description: `När du loggar 'FOMO' eller 'Hämnd' är din PnL hårt drabbad över ${fomoOrRevenge.length} trades.`,
      impact: `${emotionLoss.toLocaleString()} $`,
      actionItem: 'Sätt en regel: Ta 15 minuters paus direkt vid en förlust för att nollställa sinnet.',
    });
  }

  // Check Best Setup
  const setupWins: Record<string, { win: number; total: number; pnl: number }> = {};
  trades.forEach((t) => {
    t.ictConcepts.forEach((c) => {
      if (!setupWins[c]) setupWins[c] = { win: 0, total: 0, pnl: 0 };
      setupWins[c].total += 1;
      if (t.result === 'WIN') setupWins[c].win += 1;
      setupWins[c].pnl += t.pnlDollar || 0;
    });
  });

  let bestSetup = '';
  let bestSetupWR = 0;
  let bestSetupPnL = 0;
  Object.entries(setupWins).forEach(([setup, data]) => {
    if (data.total >= 2) {
      const wr = (data.win / data.total) * 100;
      if (wr > bestSetupWR || (wr === bestSetupWR && data.pnl > bestSetupPnL)) {
        bestSetupWR = wr;
        bestSetup = setup;
        bestSetupPnL = data.pnl;
      }
    }
  });

  if (bestSetup) {
    patterns.push({
      id: 'p-best-setup',
      type: 'STRENGTH',
      title: `🔥 Din Superkraft: ${bestSetup}`,
      description: `Med ${Math.round(bestSetupWR)}% vinstprocent på ${bestSetup} har du hittat ditt Edge.`,
      impact: `+${bestSetupPnL.toLocaleString()} $`,
      actionItem: `Fokusera 80% av din uppmärksamhet på att enbart invänta ${bestSetup} setups.`,
    });
  }

  // Check Execution Score vs Win Rate
  const highExec = trades.filter((t) => t.executionScore >= 8);
  if (highExec.length > 0) {
    const highExecWin = highExec.filter((t) => t.result === 'WIN').length;
    const highExecWR = Math.round((highExecWin / highExec.length) * 100);
    patterns.push({
      id: 'p-exec-discipline',
      type: 'INSIGHT',
      title: '🎯 Disciplin ger Direkt Vinst',
      description: `När din exekveringspoäng är 8-10/10 har du hela ${highExecWR}% vinstfrekvens.`,
      impact: `${highExecWR}% Win Rate`,
      actionItem: 'Sluta utvärdera trades efter PnL – utvärdera enbart på om du följde din plan (Execution Score).',
    });
  }

  return patterns;
}

// ── ICT time engine ───────────────────────────────────────────
// ICT defines every window in New York local time. We compute everything in
// America/New_York and only translate to the viewer's Swedish time for display,
// so the windows stay correct for users outside Sweden and during the weeks
// each spring/autumn when the US and EU change clocks on different dates.

const NY_TZ = 'America/New_York';
const LOCAL_TZ = 'Europe/Stockholm';

interface Window {
  name: string;
  start: number; // minutes after NY midnight
  end: number;
}

const hm = (h: number, m = 0) => h * 60 + m;

export const ICT_KILL_ZONES: (Window & { zone: KillZoneType })[] = [
  { name: 'Asia', start: hm(20), end: hm(24), zone: 'Asia Session (20-00 EST / 02-06 CET)' },
  { name: 'London Open', start: hm(2), end: hm(5), zone: 'London Open (02-05 EST / 08-11 CET)' },
  // Indices NY AM Kill Zone starts with the 08:30 news, as in the mentor's rules.
  // (The KillZoneType id below is kept unchanged so existing journal entries still match.)
  { name: 'NY AM', start: hm(8, 30), end: hm(11), zone: 'NY AM Session (09:30-11 EST / 15:30-17 CET)' },
  { name: 'NY PM', start: hm(13, 30), end: hm(16), zone: 'NY PM Session (13:30-16 EST / 19:30-22 CET)' },
];

export const ICT_SILVER_BULLETS: Window[] = [
  { name: 'London Silver Bullet', start: hm(3), end: hm(4) },
  { name: 'NY AM Silver Bullet', start: hm(10), end: hm(11) },
  { name: 'NY PM Silver Bullet', start: hm(14), end: hm(15) },
];

export const ICT_MACROS: Window[] = [
  { name: 'London Macro 1', start: hm(2, 33), end: hm(3) },
  { name: 'London Macro 2', start: hm(4, 3), end: hm(4, 30) },
  { name: 'NY AM Macro 1', start: hm(8, 50), end: hm(9, 10) },
  { name: 'NY AM Macro 2', start: hm(9, 50), end: hm(10, 10) },
  { name: 'NY AM Macro 3', start: hm(10, 50), end: hm(11, 10) },
  { name: 'NY Lunch Macro', start: hm(11, 50), end: hm(12, 10) },
  { name: 'NY PM Macro', start: hm(13, 10), end: hm(13, 40) },
  { name: 'NY Last Hour Macro', start: hm(15, 15), end: hm(15, 45) },
];

function minutesInZone(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}

function zoneAbbrev(date: Date, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' }).formatToParts(date).find((p) => p.type === 'timeZoneName')?.value ?? '';
}

const fmtMin = (min: number) => {
  const v = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

/** Minutes the viewer's Swedish clock is ahead of New York right now (normally 360, 300 in DST gap weeks). */
export function getNyToLocalOffsetMinutes(now: Date = new Date()): number {
  return (((minutesInZone(now, LOCAL_TZ) - minutesInZone(now, NY_TZ)) % 1440) + 1440) % 1440;
}

/** "08:30–11:00 EST / 14:30–17:00 CET" for a window given in NY minutes. */
export function formatNyWindow(w: { start: number; end: number }, now: Date = new Date()): string {
  const off = getNyToLocalOffsetMinutes(now);
  const ny = zoneAbbrev(now, NY_TZ, 'en-US');
  const local = zoneAbbrev(now, LOCAL_TZ, 'sv-SE');
  return `${fmtMin(w.start)}–${fmtMin(w.end)} ${ny} / ${fmtMin(w.start + off)}–${fmtMin(w.end + off)} ${local}`;
}

const inWindow = (min: number, w: { start: number; end: number }) => min >= w.start && min < w.end;

export function getCurrentKillZoneInfo(now: Date = new Date()): {
  activeZone: KillZoneType | string;
  /** Human-readable label with correct NY and Swedish times, for display and AI context. */
  activeZoneLabel: string;
  statusText: string;
  timeEst: string;
  timeCet: string;
  isKillZoneActive: boolean;
  activeMacro: string | null;
  activeSilverBullet: string | null;
} {
  const nyMin = minutesInZone(now, NY_TZ);
  const localMin = minutesInZone(now, LOCAL_TZ);
  const timeEst = `${fmtMin(nyMin)} ${zoneAbbrev(now, NY_TZ, 'en-US')}`;
  const timeCet = `${fmtMin(localMin)} ${zoneAbbrev(now, LOCAL_TZ, 'sv-SE')}`;

  const macro = ICT_MACROS.find((w) => inWindow(nyMin, w));
  const silverBullet = ICT_SILVER_BULLETS.find((w) => inWindow(nyMin, w));
  const activeMacro = macro ? `${macro.name} (${formatNyWindow(macro, now)})` : null;
  const activeSilverBullet = silverBullet ? `${silverBullet.name} (${formatNyWindow(silverBullet, now)})` : null;

  const kz = ICT_KILL_ZONES.find((w) => inWindow(nyMin, w));
  if (!kz) {
    return {
      activeZone: 'Outside Kill Zone',
      activeZoneLabel: 'Utanför Kill Zone',
      statusText: '🛑 Utanför ICT Kill Zones. Rekommendation: Avstå trading & förbered kartor.',
      timeEst,
      timeCet,
      isKillZoneActive: false,
      activeMacro,
      activeSilverBullet,
    };
  }

  const defaultText: Record<string, string> = {
    Asia: '🌙 Asia Session Aktiv. Sätt ut Asia High & Asia Low inför London Sweep.',
    'London Open': '🟢 London Kill Zone Aktiv! Sök Liquidity Sweeps och OBs.',
    'NY AM': '🔥 NY AM Kill Zone Aktiv! Högsta volym och tydligaste PD-Arrays.',
    'NY PM': '🟢 NY PM Session Aktiv. Sök Continuation eller Power Hour.',
  };

  return {
    activeZone: kz.zone,
    activeZoneLabel: `${kz.name} Kill Zone (${formatNyWindow(kz, now)})`,
    statusText: activeMacro
      ? `🔥 AKTIV MACRO: ${activeMacro}`
      : activeSilverBullet
      ? `⚡ AKTIV SILVER BULLET: ${activeSilverBullet}`
      : `${defaultText[kz.name]} (${formatNyWindow(kz, now)})`,
    timeEst,
    timeCet,
    isKillZoneActive: true,
    activeMacro,
    activeSilverBullet,
  };
}

export function calculatePositionSize(
  accountBalance: number,
  riskPercent: number,
  entryPrice: number,
  stopLossPrice: number
): {
  dollarRisk: number;
  positionSizeContracts: number;
  stopLossDistance: number;
} {
  const dollarRisk = (accountBalance * (riskPercent / 100));
  const stopLossDistance = Math.abs(entryPrice - stopLossPrice);

  if (stopLossDistance === 0) {
    return { dollarRisk, positionSizeContracts: 0, stopLossDistance: 0 };
  }

  // Position size in units / contracts
  const positionSizeContracts = dollarRisk / stopLossDistance;

  return {
    dollarRisk: Math.round(dollarRisk * 100) / 100,
    positionSizeContracts: Math.round(positionSizeContracts * 100) / 100,
    stopLossDistance: Math.round(stopLossDistance * 100) / 100,
  };
}

export interface TiltIndexResult {
  score: number; // 0 to 100
  status: 'OPTIMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  statusText: string;
  color: string;
  factors: string[];
  recommendation: string;
}

export function calculateTiltIndex(trades: Trade[]): TiltIndexResult {
  let score = 0;
  const factors: string[] = [];

  if (!trades || trades.length === 0) {
    return {
      score: 0,
      status: 'OPTIMAL',
      statusText: 'Optimalt Lugn & Stabil',
      color: 'text-emerald-400',
      factors: ['Inga förluster registrerade ännu.'],
      recommendation: 'Sinnet är helt nollställt. Invänta en kvalitativ ICT setup under en giltig Kill Zone.',
    };
  }

  const recent = trades.slice(0, 5); // 5 most recent trades
  const recentConsecutiveLosses = (function () {
    let count = 0;
    for (const t of recent) {
      if (t.result === 'LOSS') count++;
      else break;
    }
    return count;
  })();

  // Factor 1: Consecutive losses
  if (recentConsecutiveLosses >= 3) {
    score += 45;
    factors.push(`${recentConsecutiveLosses} förluster i rad (Hög risk för hämndtrading)`);
  } else if (recentConsecutiveLosses === 2) {
    score += 25;
    factors.push('2 förluster i rad');
  } else if (recentConsecutiveLosses === 1) {
    score += 10;
    factors.push('Senaste traden var en förlust');
  }

  // Factor 2: Negative emotional tags in recent trades
  const recentEmotional = recent.filter(
    (t) => t.emotion === 'FOMO / Stress' || t.emotion === 'Hämnd-trade (Revenge)' || t.emotion === 'Tveksam / Rädd' || t.emotion === 'Övermodig / Girig'
  );
  if (recentEmotional.length >= 2) {
    score += 30;
    factors.push(`${recentEmotional.length} nyligen loggade trades med FOMO/Hämnd-taggar`);
  } else if (recentEmotional.length === 1) {
    score += 15;
    factors.push('1 nyligen loggad trade med känslomässig tagg');
  }

  // Factor 3: Execution Score
  const lowExecution = recent.filter((t) => t.executionScore && t.executionScore < 5);
  if (lowExecution.length >= 2) {
    score += 20;
    factors.push('Låg regelefterlevnad (Execution score < 5/10)');
  }

  // Factor 4: Trades outside Kill Zones
  const outsideKz = recent.filter((t) => t.killZone === 'Outside Kill Zone');
  if (outsideKz.length >= 2) {
    score += 15;
    factors.push('Upprepade trades utanför godkända ICT Kill Zones');
  }

  // Cap score at 100
  score = Math.min(100, score);

  let status: 'OPTIMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'OPTIMAL';
  let statusText = 'Optimalt Lugn & Stabil';
  let color = 'text-emerald-400';
  let recommendation = 'Ditt psykologiska tillstånd är i balans. Behåll din disciplin och följ din plan.';

  if (score >= 70) {
    status = 'CRITICAL';
    statusText = '🚨 KRITISK TILT-RISK (Högt Hämndbegär)';
    color = 'text-red-400';
    recommendation = 'STOPPA TRADINGEN OMEDELBART! Ta 30 minuters promenad eller kör Pre-Session Mindset Protocol för att återfå fullständig kontroll.';
  } else if (score >= 45) {
    status = 'HIGH';
    statusText = '⚠️ Förhöjd Tilt & Frustration';
    color = 'text-amber-400';
    recommendation = 'Känn efter: Tradar du marknaden eller ditt förlorade kapital? Kör Pre-Session Rutin innan nästa order.';
  } else if (score >= 20) {
    status = 'MODERATE';
    statusText = '🟡 Måttlig Känslopåverkan';
    color = 'text-yellow-300';
    recommendation = 'Var extra noggrann med riskkontrollen. Invänta enbart A+ setups under Kill Zone.';
  }

  if (factors.length === 0) {
    factors.push('Stabil handelsföljsamhet & goda känslomässiga resultat');
  }

  return {
    score,
    status,
    statusText,
    color,
    factors,
    recommendation,
  };
}

/**
 * The user's real risk state and journal statistics, sent with AI requests so the
 * mentor reasons from facts (and can veto new trades when limits are hit) instead
 * of generic advice. Trades are stored newest first.
 */
export function buildRiskSnapshot(allTrades: Trade[], risk: RiskSettings, accountBalance?: number) {
  // Example trades (guest mode) are not the user's history.
  const trades = allTrades.filter((t) => !t.isDemo);
  const today = localDateString(); // YYYY-MM-DD in Swedish time, same format as Trade.date
  const todays = trades.filter((t) => t.date === today);
  const todayPnl = todays.reduce((acc, t) => acc + (t.pnlDollar || 0), 0);

  let consecutiveLosses = 0;
  for (const t of trades) {
    if (t.result === 'OPEN') continue;
    if (t.result === 'LOSS') consecutiveLosses++;
    else break;
  }

  const m = calculateTradeMetrics(trades);
  const withR = trades.filter((t) => t.result !== 'OPEN' && typeof t.rMultiple === 'number');
  const expectancyR = withR.length > 0 ? withR.reduce((acc, t) => acc + (t.rMultiple || 0), 0) / withR.length : undefined;
  const tilt = calculateTiltIndex(trades);
  const patterns = trades.length >= 3 ? detectBehavioralPatterns(trades) : [];
  const best = patterns.find((p) => p.type === 'STRENGTH');
  const worst = patterns.find((p) => p.type === 'WARNING');
  const balance = accountBalance ?? risk.accountBalance;

  return {
    accountBalance: balance,
    maxRiskPerTradePct: risk.maxRiskPerTradePct,
    tradesToday: todays.length,
    maxTradesPerDay: risk.maxTradesPerDay,
    todayPnl,
    dailyLossLimit: risk.dailyPnlLockout ? Math.abs(risk.dailyPnlLockout) : (balance * (risk.maxDailyLossPct || 0)) / 100,
    consecutiveLosses,
    tiltScore: tilt.score,
    tiltStatus: tilt.status,
    totalTrades: m.totalTrades,
    winRatePct: m.winRatePct,
    avgWinR: m.avgWinR,
    avgLossR: m.avgLossR,
    expectancyR,
    profitFactor: m.profitFactor,
    followedPlanPct: m.followedPlanPct,
    bestSetup: best ? `${best.title} (${best.impact})` : undefined,
    worstPattern: worst ? `${worst.title}: ${worst.description} (${worst.impact})` : undefined,
  };
}

// ── Wall-clock helpers (trade times are stored as Swedish local time) ──────

/** The instant when the clock in `timeZone` shows `date` (YYYY-MM-DD) `time` (HH:mm). */
export function zonedWallTimeToDate(date: string, time: string, timeZone: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
  const t = /^(\d{1,2}):(\d{2})/.exec(time || '');
  if (!d || !t) return null;
  const wall = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
  const offsetAt = (ts: number) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(ts));
    const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - ts;
  };
  let ts = wall - offsetAt(wall);
  ts = wall - offsetAt(ts); // second pass handles DST transitions
  return new Date(ts);
}

/** Converts a wall-clock date/time from one time zone to another. */
export function convertWallTime(date: string, time: string, fromTz: string, toTz: string): { date: string; time: string } | null {
  const instant = zonedWallTimeToDate(date, time, fromTz);
  if (!instant) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: toTz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(instant);
  const g = (k: string) => parts.find((p) => p.type === k)?.value ?? '';
  return { date: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour')}:${g('minute')}` };
}

/** Kill zone for a trade logged in Swedish local time. */
export function killZoneAt(date: string, time: string, timeZone = 'Europe/Stockholm'): KillZoneType {
  const instant = zonedWallTimeToDate(date, time, timeZone);
  return instant ? (getCurrentKillZoneInfo(instant).activeZone as KillZoneType) : 'Outside Kill Zone';
}

const VALID_KILL_ZONES = new Set<string>([...ICT_KILL_ZONES.map((k) => k.zone), 'Outside Kill Zone']);
export const isValidKillZone = (kz: unknown): kz is KillZoneType => typeof kz === 'string' && VALID_KILL_ZONES.has(kz);

/** Short display name for a stored kill zone id (the ids keep old time text for compatibility). */
export function killZoneLabel(kz?: string): string {
  const k = ICT_KILL_ZONES.find((z) => z.zone === kz);
  if (k) return `${k.name} Kill Zone`;
  if (kz === 'Outside Kill Zone') return 'Utanför Kill Zone';
  return (kz || '').split(' (')[0] || 'Okänd';
}

/** Today's date as YYYY-MM-DD in Swedish local time (not UTC). */
export const localDateString = (d: Date = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });

// ── Structured ICT day (for the status bar and the market panel) ─────────

export interface IctWindowState {
  name: string;
  start: number; // minutes after NY midnight
  end: number;
}

/** "08:30–11:00 NY" – events are shown in New York time only. */
export function formatNyOnly(w: { start: number; end: number }): string {
  return `${fmtMin(w.start)}–${fmtMin(w.end)} NY`;
}

/** Minutes after NY midnight right now. */
export function nyMinutesNow(now: Date = new Date()): number {
  return minutesInZone(now, NY_TZ);
}

/**
 * Where we are in the ICT day: active kill zone, macro and silver bullet, plus the
 * next window that opens (kill zone, silver bullet or macro) and minutes until it.
 */
export function getIctDayState(now: Date = new Date()) {
  const m = minutesInZone(now, NY_TZ);
  const killZone = ICT_KILL_ZONES.find((w) => inWindow(m, w)) || null;
  const macro = ICT_MACROS.find((w) => inWindow(m, w)) || null;
  const silverBullet = ICT_SILVER_BULLETS.find((w) => inWindow(m, w)) || null;

  const upcoming = [
    ...ICT_KILL_ZONES.map((w) => ({ ...w, kind: 'Kill Zone' as const })),
    ...ICT_SILVER_BULLETS.map((w) => ({ ...w, kind: 'Silver Bullet' as const })),
    ...ICT_MACROS.map((w) => ({ ...w, kind: 'Macro' as const })),
  ]
    .map((w) => ({ ...w, inMin: ((w.start - m) % 1440 + 1440) % 1440 }))
    .filter((w) => w.inMin > 0)
    .sort((a, b) => a.inMin - b.inMin);

  return {
    nyMinutes: m,
    nyTime: fmtMin(m),
    localTime: fmtMin(minutesInZone(now, LOCAL_TZ)),
    nyZone: zoneAbbrev(now, NY_TZ, 'en-US'),
    localZone: zoneAbbrev(now, LOCAL_TZ, 'sv-SE'),
    killZone,
    macro,
    silverBullet,
    next: upcoming[0] || null,
  };
}

/** "1 h 05 min" / "12 min". */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${String(r).padStart(2, '0')} min` : `${h} h`;
}
