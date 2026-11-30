import { Trade, BehavioralPattern, KillZoneType } from '../types';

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
        actionItem: 'Trada enbart under London Open (08-11 CET) eller NY Silver Bullet (13-16 CET).',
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

export function getCurrentKillZoneInfo(): {
  activeZone: KillZoneType | string;
  statusText: string;
  timeEst: string;
  timeCet: string;
  isKillZoneActive: boolean;
  activeMacro: string | null;
  activeSilverBullet: string | null;
} {
  const now = new Date();

  // Get hours and minutes in Stockholm/CET
  const cetHours = now.getHours();
  const cetMinutes = now.getMinutes();

  const timeCet = `${String(cetHours).padStart(2, '0')}:${String(cetMinutes).padStart(2, '0')} CET`;

  // EST is CET - 6 hours
  let estHours = (cetHours - 6 + 24) % 24;
  const timeEst = `${String(estHours).padStart(2, '0')}:${String(cetMinutes).padStart(2, '0')} EST`;

  const timeValCET = cetHours + cetMinutes / 60;

  // Active Macro Calculation
  let activeMacro: string | null = null;
  if (timeValCET >= 8.55 && timeValCET < 9.0) activeMacro = 'London Macro 1 (08:33 - 09:00 CET / 02:33 - 03:00 EST)';
  else if (timeValCET >= 10.05 && timeValCET < 10.5) activeMacro = 'London Macro 2 (10:03 - 10:30 CET / 04:03 - 04:30 EST)';
  else if (timeValCET >= 14.833 && timeValCET < 15.167) activeMacro = 'NY AM Macro 1 (14:50 - 15:10 CET / 08:50 - 09:10 EST)';
  else if (timeValCET >= 15.833 && timeValCET < 16.167) activeMacro = 'NY AM Macro 2 (15:50 - 16:10 CET / 09:50 - 10:10 EST)';
  else if (timeValCET >= 16.833 && timeValCET < 17.167) activeMacro = 'NY AM Macro 3 (16:50 - 17:10 CET / 10:50 - 11:10 EST)';
  else if (timeValCET >= 17.833 && timeValCET < 18.167) activeMacro = 'NY Lunch Macro (17:50 - 18:10 CET / 11:50 - 12:10 EST)';
  else if (timeValCET >= 19.167 && timeValCET < 19.667) activeMacro = 'NY PM Macro (19:10 - 19:40 CET / 13:10 - 13:40 EST)';
  else if (timeValCET >= 21.25 && timeValCET < 21.75) activeMacro = 'NY Last Hour Macro (21:15 - 21:45 CET / 15:15 - 15:45 EST)';

  // Active Silver Bullet Calculation
  let activeSilverBullet: string | null = null;
  if (timeValCET >= 9.0 && timeValCET < 10.0) activeSilverBullet = 'London Silver Bullet (09:00 - 10:00 CET / 03:00 - 04:00 EST)';
  else if (timeValCET >= 16.0 && timeValCET < 17.0) activeSilverBullet = 'NY AM Silver Bullet (16:00 - 17:00 CET / 10:00 - 11:00 EST)';
  else if (timeValCET >= 20.0 && timeValCET < 21.0) activeSilverBullet = 'NY PM Silver Bullet (20:00 - 21:00 CET / 14:00 - 15:00 EST)';

  // ICT Killzones based on EST / CET alignment
  if (timeValCET >= 8.0 && timeValCET < 11.0) {
    return {
      activeZone: 'London Open (02-05 EST / 08-11 CET)',
      statusText: activeMacro
        ? `🔥 AKTIV MACRO: ${activeMacro}! Högsta algoritmisk leverans.`
        : activeSilverBullet
        ? `⚡ AKTIV SILVER BULLET: ${activeSilverBullet}`
        : '🟢 London Kill Zone Aktiv (02:00 - 05:00 EST)! Sök Liquidity sweeps och OBs.',
      timeEst,
      timeCet,
      isKillZoneActive: true,
      activeMacro,
      activeSilverBullet,
    };
  } else if (timeValCET >= 15.5 && timeValCET < 17.0) {
    return {
      activeZone: 'NY AM Session (09:30-11 EST / 15:30-17 CET)',
      statusText: activeMacro
        ? `🔥 AKTIV MACRO: ${activeMacro}! Sök FVG & Re-balancing.`
        : activeSilverBullet
        ? `⚡ AKTIV SILVER BULLET: ${activeSilverBullet}`
        : '🔥 NY AM Killzone Aktiv (09:30 - 11:00 EST)! Högsta volym och tydligaste PD-Arrays.',
      timeEst,
      timeCet,
      isKillZoneActive: true,
      activeMacro,
      activeSilverBullet,
    };
  } else if (timeValCET >= 19.5 && timeValCET < 22.0) {
    return {
      activeZone: 'NY PM Session (13:30-16 EST / 19:30-22 CET)',
      statusText: activeMacro
        ? `🔥 AKTIV MACRO: ${activeMacro}`
        : '🟢 NY PM Session Aktiv (13:30 - 16:00 EST). Sök efter Continuation eller Power Hour.',
      timeEst,
      timeCet,
      isKillZoneActive: true,
      activeMacro,
      activeSilverBullet,
    };
  } else if (timeValCET >= 2.0 && timeValCET < 6.0) {
    return {
      activeZone: 'Asia Session (20-00 EST / 02-06 CET)',
      statusText: '🌙 Asia Session Aktiv (20:00 - 00:00 EST). Sätt ut Asia High & Asia Low för London Sweep.',
      timeEst,
      timeCet,
      isKillZoneActive: true,
      activeMacro,
      activeSilverBullet,
    };
  } else {
    return {
      activeZone: 'Outside Kill Zone',
      statusText: '🛑 Utanför ICT Kill Zones. Rekommendation: Avstå trading & förbered kartor.',
      timeEst,
      timeCet,
      isKillZoneActive: false,
      activeMacro,
      activeSilverBullet,
    };
  }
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
