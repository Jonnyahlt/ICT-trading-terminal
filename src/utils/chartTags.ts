// Timeframe tags on charts attached in the chat. The user sets one per image
// (or leaves Auto, and the mentor reads the timeframe from the chart). Shared
// by the app and the server.

export const CHART_TIMEFRAME_TAGS = ['AUTO', '1m', '3m', '5m', '15m', '1H', '4H', 'D', 'W', 'M'] as const;
export type ChartTimeframeTag = (typeof CHART_TIMEFRAME_TAGS)[number];

/** Enough for a typical top-down set: 3 HTF + 3 LTF charts, with room to spare. */
export const MAX_CHAT_IMAGES = 8;

const LTF = new Set(['1m', '3m', '5m', '15m']);
const HTF = new Set(['1H', '4H', 'D', 'W', 'M']);

/** HTF for 1H and above, LTF for 15m and below, null when unknown (Auto). */
export function timeframeGroup(tag?: string): 'HTF' | 'LTF' | null {
  if (!tag) return null;
  if (LTF.has(tag)) return 'LTF';
  if (HTF.has(tag)) return 'HTF';
  return null;
}

export function chartTagLabel(tag: string | undefined, index: number): string {
  if (!tag || tag === 'AUTO') return `Graf ${index + 1}`;
  const g = timeframeGroup(tag);
  return g ? `${tag} · ${g}` : tag;
}

export function isChartTimeframeTag(v: unknown): v is ChartTimeframeTag {
  return typeof v === 'string' && (CHART_TIMEFRAME_TAGS as readonly string[]).includes(v);
}
