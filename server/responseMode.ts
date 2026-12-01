// Response modes: the mentor picks answer length and format from the situation,
// so a 1m NQ/ES screenshot in a Kill Zone gets entry options, "läget?" gets a
// short status, and an HTF question gets the full walkthrough.
//
// The server makes a first guess from facts it can see (the text, number of
// images, whether a Kill Zone is active, the user's explicit choice). The model
// confirms it by reading the chart's timeframe in the image.

export type ResponseMode = 'LIVE_ENTRY' | 'TOP_DOWN' | 'STATUS' | 'HTF_DEEP' | 'COACH' | 'LEARN' | 'CHART_AUTO' | 'DEFAULT';
export type UserLengthChoice = 'AUTO' | 'SHORT' | 'DEEP';

interface ModeInput {
  text: string;
  imageCount: number;
  killZoneActive: boolean;
  userChoice?: UserLengthChoice;
  /** HTF/LTF group per attached chart from the user's timeframe tags (null = Auto/unknown). */
  imageGroups?: ('HTF' | 'LTF' | null)[];
}

// Word matcher that also treats å/ä/ö as letters (JS \b does not).
const W = '[a-zåäö0-9]';
const kw = (alts: string[]) => new RegExp(`(?:^|[^a-zåäö0-9])(?:${alts.join('|')})(?=$|[^a-zåäö0-9])`, 'i');

const ENTRY = kw(['1m', '1 ?min', '2m', '3m', '5m', 'entry', 'entries', 'ingång', 'gå in', 'in nu', 'long\\?', 'short\\?', 'smt', 'silver bullet', 'scalp' + W + '*', 'trigger']);
const STATUS = kw(['läget', 'status', 'uppdater' + W + '*', 'vad händer', 'update', 'lägesrapport', 'hur ser det ut']);
const HTF = kw(['htf', 'daily', 'weekly', 'dagsgraf' + W + '*', 'veckograf' + W + '*', 'veckan', 'veckoplan' + W + '*', '4h', '4 h', '1d', '1w', 'bias', 'narrativ' + W + '*', 'pre-?session', 'plan för dagen', 'dagens plan', 'topp-?down', 'top-?down']);
const COACH = kw(['förlust' + W + '*', 'förlor' + W + '*', 'tilt' + W + '*', 'stress' + W + '*', 'fomo', 'hämnd' + W + '*', 'känner', 'frustr' + W + '*', 'ångest', 'dålig dag', 'journal' + W + '*', 'granska min trade', 'review', 'misslyck' + W + '*']);
const LEARN = kw(['vad är', 'förklara', 'hur fungerar', 'varför', 'lär mig', 'vad betyder', 'skillnad' + W + '* mellan']);

export function detectResponseMode({ text, imageCount, killZoneActive, userChoice, imageGroups = [] }: ModeInput): { mode: ResponseMode; reason: string } {
  const t = (text || '').toLowerCase();
  const short = t.trim().length < 80;

  const wantsEntry = ENTRY.test(t);
  const wantsStatus = STATUS.test(t);
  const wantsHtf = HTF.test(t);
  const wantsCoach = COACH.test(t);
  const wantsLearn = LEARN.test(t);

  if (userChoice === 'DEEP') return { mode: 'HTF_DEEP', reason: 'användaren valde "Utförlig"' };
  if (userChoice === 'SHORT') {
    if (imageCount > 0 || wantsEntry) return { mode: 'LIVE_ENTRY', reason: 'användaren valde "Kort" och delar graf/frågar om entry' };
    return { mode: 'STATUS', reason: 'användaren valde "Kort"' };
  }

  if (wantsCoach) return { mode: 'COACH', reason: 'frågan handlar om känslor, förlust eller granskning' };

  // Timeframe tags on the charts are the strongest signal of what the user wants.
  const hasHtf = imageGroups.includes('HTF');
  const hasLtf = imageGroups.includes('LTF');
  if (hasHtf && hasLtf) return { mode: 'TOP_DOWN', reason: 'graferna är märkta med både HTF och LTF' };
  if (hasLtf && !wantsHtf) return { mode: 'LIVE_ENTRY', reason: 'graferna är märkta som LTF' };
  if (hasHtf && !wantsEntry) return { mode: 'HTF_DEEP', reason: 'graferna är märkta som HTF' };
  if (wantsEntry && wantsHtf) return { mode: 'LIVE_ENTRY', reason: 'entry på låg tidsram med HTF-kontext' };
  if (wantsEntry) return { mode: 'LIVE_ENTRY', reason: 'frågan gäller entry eller låg tidsram' };
  if (wantsHtf) return { mode: 'HTF_DEEP', reason: 'frågan gäller högre tidsram/bias/plan' };
  if (wantsStatus) return { mode: 'STATUS', reason: 'användaren vill ha en lägesuppdatering' };
  if (wantsLearn && imageCount === 0) return { mode: 'LEARN', reason: 'användaren vill förstå ett koncept' };
  if (imageCount === 2 && short) return { mode: 'LIVE_ENTRY', reason: 'två grafer med kort text (t.ex. NQ/ES sida vid sida)' };
  if (imageCount > 0) return { mode: 'CHART_AUTO', reason: killZoneActive ? 'graf delad under aktiv Kill Zone' : 'graf delad' };
  if (short && killZoneActive && t.includes('?')) return { mode: 'STATUS', reason: 'kort fråga under aktiv Kill Zone' };
  return { mode: 'DEFAULT', reason: 'ingen tydlig signal' };
}

const MODE_TEXT: Record<Exclude<ResponseMode, 'CHART_AUTO'>, string> = {
  LIVE_ENTRY: `LIVE_ENTRY – användaren sitter i marknaden och vill ha beslut, inte teori.
- Max ca 120 ord. Ingen inledning, ingen sammanfattning, inga ICT-förklaringar.
- Nämner användaren HTF/bias: högst 2 rader HTF-kontext först.
- Rad 1: bias + DOL i en mening (t.ex. "Bullish mot otagen London High 21 455 – SSL under Asia Low är tagen.").
- Sedan 1–3 entry-alternativ, varje på max 2 rader:
  **A) Modell** (t.ex. Silver Bullet / 2022-modellen / Unicorn / SMT + FVG / OTE): trigger → entry · SL · TP · R:R
- Avsluta med en rad: "Ingen trade om: …" (invalidation eller vad som saknas).
- Finns ingen giltig setup: skriv det i en mening och säg exakt vad du väntar på. Hitta inte på en setup.
- NQ/ES sida vid sida: säg i en rad om det finns SMT (vilken som gör högre high / lägre low) och vilken som är starkast att handla.`,
  TOP_DOWN: `TOP_DOWN – HTF-grafer för kontext, LTF-grafer för entry.
- Max ca 180 ord totalt.
- Först HTF i högst 4 rader sammanlagt för alla HTF-grafer: bias, primär DOL med pris, vad som redan är taget, nyckel-PD-array.
- Sedan LTF i LIVE_ENTRY-format: 1–3 rangordnade entry-alternativ (**A) Modell**: trigger → entry · SL · TP · R:R) och en rad "Ingen trade om: …".
- Hänvisa till graferna med deras etikett (t.ex. "4H", "1m") när det hjälper.`,
  STATUS: `STATUS – en lägesuppdatering, inte en analys.
- 3–5 korta punkter, max ca 80 ord totalt:
  • Session/tid (Kill Zone, Macro, minuter till nästa HIGH-nyhet)
  • Var priset är mot DOL och vad som redan är taget
  • Vad du väntar på härnäst (konkret nivå eller händelse)
- Har inget förändrats sedan ditt förra svar: säg "Inget nytt sedan sist:" och bara det som skiljer.`,
  HTF_DEEP: `HTF_DEEP – full genomgång är önskad.
- Struktur: 1) HTF-läge och dealing range, 2) DOL och likviditetssekvens, 3) Primärt scenario med villkor, 4) Sekundärt scenario/invalidation, 5) Vad som ska hända i nästa Kill Zone.
- Använd rubriker och punkter. Var konkret med priser. Ingen utfyllnad även här.`,
  COACH: `COACH – användaren behöver en coach, inte en chartanalys.
- Max ca 150 ord. Utgå från användarens faktiska siffror i [RISK & STATISTIK] (dagens resultat, förluster i rad, tilt, mönster) – inte allmänna råd.
- Ett tydligt råd att göra NU (t.ex. stäng plattformen, minska risk till X, logga traden). En fråga max.`,
  LEARN: `LEARN – förklara konceptet.
- Max ca 200 ord: definition, hur du känner igen det på grafen, ett konkret exempel, vanligaste misstaget.`,
  DEFAULT: `DEFAULT – svara så kort som frågan tillåter. Ett kort svar på en kort fråga. Utveckla bara om frågan kräver det.`,
};

export function modeInstructions(mode: ResponseMode, reason: string): string {
  const chartRule =
    mode === 'CHART_AUTO'
      ? `Läs först varje grafs tidsram (ICT PANEL rad 1 eller TradingViews tidsetikett) och välj läge själv:
- Bara 1m–5m → LIVE_ENTRY nedan.
- 15m → LIVE_ENTRY men med en extra rad om HTF-kontext.
- Bara 1H och högre → HTF_DEEP nedan.
- Blandat (både 1H+ och 15m eller lägre) → TOP_DOWN nedan.

${MODE_TEXT.LIVE_ENTRY}

${MODE_TEXT.TOP_DOWN}

${MODE_TEXT.HTF_DEEP}`
      : MODE_TEXT[mode];
  return `
[SVARSLÄGE – följ detta före allt annat om längd och format]
Föreslaget läge: ${mode} (${reason}). Om bilden tydligt visar något annat (t.ex. en 1m-graf när läget är HTF_DEEP) väljer du det läge som passar bilden.
${chartRule}

[STRIKTA REGLER MOT UTFYLLNAD]
- Gör DOL-MOTORNS steg internt. Skriv bara ut det svarsläget kräver.
- Inget beröm som "bra jobbat", "grymt spottat", "snyggt" om det inte pekar på en konkret sak användaren gjorde rätt – och då max en mening, och inte i varje svar.
- Upprepa inte användarens fråga, inte regler du redan sagt i denna konversation, och inte samma råd som i dina senaste svar.
- Inga allmänna disclaimers eller "kom ihåg att trading är riskabelt".
- Avsluta inte med en motfråga om du inte verkligen behöver ett svar för att kunna hjälpa.
- Tonen styr hur du låter, aldrig längden: svarsläget ovan bestämmer längden.
`;
}

export interface RiskSnapshot {
  todayPnl?: number;
  tradesToday?: number;
  maxTradesPerDay?: number;
  dailyLossLimit?: number; // positive dollar amount
  consecutiveLosses?: number;
  tiltScore?: number;
  tiltStatus?: string;
  accountBalance?: number;
  maxRiskPerTradePct?: number;
  totalTrades?: number;
  winRatePct?: number;
  avgWinR?: number;
  avgLossR?: number;
  expectancyR?: number;
  profitFactor?: number;
  followedPlanPct?: number;
  bestSetup?: string;
  worstPattern?: string;
}

/** Reasons the user should not take more trades today (empty when none). */
export function riskVetoReasons(r: RiskSnapshot | undefined): string[] {
  if (!r) return [];
  const pnl = typeof r.todayPnl === 'number' ? Math.round(r.todayPnl) : undefined;
  const vetoes: string[] = [];
  if (r.dailyLossLimit && pnl !== undefined && pnl <= -Math.abs(r.dailyLossLimit)) vetoes.push(`dagens förlust (${pnl} $) har nått förlustgränsen`);
  if (r.maxTradesPerDay && r.tradesToday !== undefined && r.tradesToday >= r.maxTradesPerDay) vetoes.push(`max antal trades idag (${r.maxTradesPerDay}) är nått`);
  if ((r.tiltScore ?? 0) >= 70) vetoes.push(`tilt-index är kritiskt (${r.tiltScore}/100)`);
  return vetoes;
}

/** Facts about the user's own trading for the prompt, plus a hard risk veto when limits are hit. */
export function riskContextBlock(r: RiskSnapshot | undefined): string {
  if (!r) return '';
  const n = (v: number | undefined, digits = 2) => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toFixed(digits)) : undefined);
  const lines: string[] = [];
  if (r.accountBalance !== undefined) lines.push(`Konto: ${n(r.accountBalance, 0)} $, max risk/trade ${n(r.maxRiskPerTradePct)}% (= ${n(((r.accountBalance || 0) * (r.maxRiskPerTradePct || 0)) / 100, 0)} $)`);
  if (r.tradesToday !== undefined) lines.push(`Idag: ${r.tradesToday} trades av max ${r.maxTradesPerDay ?? '?'}, PnL ${n(r.todayPnl, 0)} $ (daglig förlustgräns ${n(r.dailyLossLimit, 0)} $)`);
  if (r.consecutiveLosses !== undefined) lines.push(`Förluster i rad: ${r.consecutiveLosses}. Tilt-index: ${r.tiltScore ?? 0}/100 (${r.tiltStatus ?? 'okänt'})`);
  if (r.totalTrades) {
    lines.push(
      `Statistik (${r.totalTrades} trades): win rate ${n(r.winRatePct, 1)}%, snitt vinst ${n(r.avgWinR)}R, snitt förlust ${n(r.avgLossR)}R, expectancy ${n(r.expectancyR)}R/trade, profit factor ${n(r.profitFactor)}, följde planen ${n(r.followedPlanPct, 0)}%`,
    );
  }
  if (r.bestSetup) lines.push(`Bästa setup enligt journalen: ${r.bestSetup}`);
  if (r.worstPattern) lines.push(`Största läckan enligt journalen: ${r.worstPattern}`);

  const vetoes = riskVetoReasons(r);

  let block = `\n[RISK & STATISTIK – användarens egna verkliga siffror, använd dem i stället för allmänna råd. Räkna aldrig med siffror som inte står här.]\n${lines.map((l) => `- ${l}`).join('\n')}\n`;
  if (vetoes.length) {
    block += `[RISK-VETO]: ${vetoes.join('; ')}. Första raden i ditt svar ska säga att användaren inte ska ta fler trades idag, med skälet. Ge inga nya entry-förslag. Detta gäller oavsett personlighet och svarsläge.\n`;
  }
  return block;
}
