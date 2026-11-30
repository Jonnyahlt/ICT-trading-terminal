// Upgrades data saved by older versions of the app (in the browser and in
// Firestore). Code updates never rewrite saved data on their own, so without
// this, old names, wrong kill zone times and the old example "memories" stay
// forever. Every step only touches values that still equal an old default;
// anything the user wrote or changed is left as it is.
import { MentorProfile, Trade, ChatMessage, SourceItem } from '../types';
import { resolveTone } from '../data/mentorTeam';
import { initialTrades, WELCOME_TEXT } from '../data/mockData';
import { isValidKillZone, killZoneAt } from './ictUtils';

const OLD_DEFAULT_NAMES = new Set(['ICT Mentor Michael']);
const OLD_DEFAULT_TITLES = new Set([
  'Seniormomentor & ICT Struktur-Analytiker',
  'Seniormomentor för Price Action & Risk',
  'The Inner Circle Trader (Klassisk YouTube-Rant & Ego)',
  'Disciplinlärare & Hård Risk-Instruktör',
  'Sokratisk Marknadsstruktör & Smart Money-Teoretiker',
  'Tradepsykolog & Fyllig Närvaro-Coach',
  'Kvantitativ Modellanalytiker & Edge-Matematiker',
  'Peppande Tradingpartner & Motivation-Coach',
  'The Degen Crypto & 100x Leverage Legend',
  'Seniormomentor & ICT Precision Genius',
  'Seniormomentor för Risk, Discipline & Account Preservation',
  'Makroekonomisk Nyhets- & Volatilitetsanalytiker',
  'Kvant, Makro & Sokratisk Institutionell Expert',
]);
const OLD_PERSONA_NAMES = new Set([
  'Michael J. Huddleston',
  'ICT Partner & Balance Coach',
  "Kapten 'Zero Tolerance' Vance",
  'Dr. Julian - Institutional Analyst',
  'Master Kenzo - Mindset & Zen Guide',
  'Niklas - Quant & Risk Specialist',
  'Alex - The Energetic Trading Partner',
  'Retail Rick',
  'Lumi - ICT Algorithmic Prodigy',
  'Sophia - Institutional Risk & Discipline Coach',
  'Marcus - Global Macro Specialist',
  'Dr. Viktor - Master Tri-Hybrid Strategist',
]);

// Example "memories" that shipped as defaults. The mentor read them as facts
// about the user ("tends to revenge trade", "82% win rate"), which they are not.
const FAKE_DEFAULT_MEMORY_TEXT = [
  'Användaren har en tendens till hämnd-trading (Revenge) om första traden under NY Open slutar i stop loss.',
  'Högst vinstfrekvens (82%) uppnås på 1m FVG efter 15m Liquidity Sweep under Silver Bullet fönstret (13:00-16:00 CET).',
  'När användaren gör sin Disciplin-Check före entry hålls risken strikt på 1% och disciplinpoängen snittar 9.2/10.',
];

// Wrong times in default texts → corrected text.
const TEXT_FIXES: [string, string][] = [
  [
    '1. Trada ENDAST under London Open (08-11 CET) eller NY Silver Bullet (13-16 CET).',
    '1. Trada ENDAST under London Open (02-05 NY / 08-11 svensk tid) eller NY AM Kill Zone (08:30-11 NY / 14:30-17 svensk tid; NY AM Silver Bullet 10-11 NY).',
  ],
  ['2. TIME & KILL ZONE: (e.g. "13:45 CET, NY AM Killzone")', '2. TIME & KILL ZONE: (e.g. "15:52 svensk tid, NY AM Kill Zone – Macro 2")'],
  ['3. LIQUIDITY SWEEP: (e.g. "Asia High swept at 13:40")', '3. LIQUIDITY SWEEP: (e.g. "London Low swept at 15:31")'],
];

const fixText = (s: string) => TEXT_FIXES.reduce((acc, [from, to]) => acc.split(from).join(to), s);

export function migrateMentorProfile(p: MentorProfile): MentorProfile {
  const next: MentorProfile = { ...p };
  if (!next.name || OLD_DEFAULT_NAMES.has(next.name) || OLD_PERSONA_NAMES.has(next.name)) next.name = 'ICT Mentor';
  if (!next.title || OLD_DEFAULT_TITLES.has(next.title)) next.title = 'Mentorteam';
  if (!next.tone) next.tone = resolveTone(p);
  if (!next.roleLock) next.roleLock = 'AUTO';
  next.memories = (p.memories || []).filter((m) => !FAKE_DEFAULT_MEMORY_TEXT.includes(m.insight));
  next.coreSources = (p.coreSources || []).map((s) => (typeof s.content === 'string' ? { ...s, content: fixText(s.content) } : s));
  next.customButtons = p.customButtons?.map((b) => ({ ...b, templateText: fixText(b.templateText) }));
  return next;
}

export function migrateSources(sources: SourceItem[]): SourceItem[] {
  return (sources || []).map((s) => (typeof s.content === 'string' ? { ...s, content: fixText(s.content) } : s));
}

const DEMO_TRADE_IDS = new Set(initialTrades.map((t) => t.id));

/** Example trades shipped with the app (guest mode). They must never count as the user's statistics. */
// Older saved copies of the example trades have the same id, date and prices (times were corrected later).
export const isDemoTrade = (t: Trade) =>
  t.isDemo === true ||
  (DEMO_TRADE_IDS.has(t.id) && initialTrades.some((d) => d.id === t.id && d.date === t.date && d.entryPrice === t.entryPrice));

export function migrateTrades(trades: Trade[]): Trade[] {
  return (trades || []).map((t) => {
    let next = t;
    // Kill zone values that are not valid ids (e.g. the old default "NY Open / Silver Bullet (13-16 CET)")
    // are recomputed from the trade's own Swedish date/time.
    if (!isValidKillZone(t.killZone)) next = { ...next, killZone: killZoneAt(t.date, t.time) };
    if (!next.isDemo && isDemoTrade(next)) next = { ...next, isDemo: true };
    return next;
  });
}

const OLD_WELCOME_START = 'Välkommen till din ICT Trading Partner! 📈\n\nJAG ÄR REDO ATT BOLLA IDÉER';

export function migrateChatMessages(msgs: ChatMessage[]): ChatMessage[] {
  return (msgs || []).map((m) =>
    m.id === 'm1' && m.sender === 'assistant' && m.text.startsWith(OLD_WELCOME_START) ? { ...m, text: WELCOME_TEXT } : m,
  );
}
