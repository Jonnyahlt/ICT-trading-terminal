// Economic calendar for the ticker and for the mentor's live context.
//
// Source: the public weekly JSON export of the Forex Factory calendar
// (nfs.faireconomy.media). It needs no API key. It is unofficial, so it is
// cached for an hour and, if a refresh fails, the last good copy is kept for
// up to a day. If nothing is available the app says so instead of showing
// made-up events.

const FEED_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
const REFRESH_MS = 60 * 60 * 1000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;

export interface CalendarEvent {
  title: string;
  currency: string;
  /** ISO timestamp with offset, e.g. 2026-12-04T08:30:00-05:00 */
  date: string;
  impact: 'High' | 'Medium' | 'Low' | 'Holiday' | string;
  forecast: string;
  previous: string;
}

export interface CalendarPayload {
  events: CalendarEvent[];
  fetchedAt: string | null;
  stale: boolean;
  available: boolean;
}

let cache: { events: CalendarEvent[]; fetchedAt: number } | null = null;
let inflight: Promise<void> | null = null;

async function refresh(): Promise<void> {
  const res = await fetch(FEED_URL, { headers: { 'User-Agent': 'ict-trading-partner/1.0' } });
  if (!res.ok) throw new Error(`Calendar feed returned ${res.status}`);
  const raw = (await res.json()) as any[];
  if (!Array.isArray(raw)) throw new Error('Calendar feed was not an array');
  const events: CalendarEvent[] = raw
    .filter((e) => e && typeof e.title === 'string' && typeof e.date === 'string')
    .map((e) => ({
      title: e.title,
      currency: e.country,
      date: e.date,
      impact: e.impact,
      forecast: e.forecast ?? '',
      previous: e.previous ?? '',
    }))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  cache = { events, fetchedAt: Date.now() };
}

export async function getCalendar(): Promise<CalendarPayload> {
  const fresh = cache && Date.now() - cache.fetchedAt < REFRESH_MS;
  if (!fresh) {
    inflight ??= refresh()
      .catch((err) => console.warn('[calendar] refresh failed:', (err as Error).message))
      .finally(() => {
        inflight = null;
      });
    await inflight;
  }
  if (!cache || Date.now() - cache.fetchedAt > MAX_STALE_MS) {
    return { events: [], fetchedAt: null, stale: false, available: false };
  }
  return {
    events: cache.events,
    fetchedAt: new Date(cache.fetchedAt).toISOString(),
    stale: Date.now() - cache.fetchedAt >= REFRESH_MS,
    available: true,
  };
}

const fmtTime = (d: Date, timeZone: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);

/**
 * Text block for the mentor's system prompt: high/medium-impact events for the
 * given currencies from 2 hours ago to 36 hours ahead, with minutes to release.
 */
export async function calendarContextForPrompt(currencies: string[] = ['USD'], now = new Date()): Promise<string> {
  const cal = await getCalendar();
  if (!cal.available) {
    return '[EKONOMISK KALENDER]: Ej tillgänglig just nu. Påminn användaren att själv kontrollera high-impact-nyheter innan entry.\n';
  }
  const from = now.getTime() - 2 * 60 * 60 * 1000;
  const to = now.getTime() + 36 * 60 * 60 * 1000;
  const relevant = cal.events.filter((e) => {
    const t = Date.parse(e.date);
    return t >= from && t <= to && currencies.includes(e.currency) && (e.impact === 'High' || e.impact === 'Medium');
  });
  if (relevant.length === 0) {
    return `[EKONOMISK KALENDER (${currencies.join('/')})]: Inga high/medium-impact-nyheter de närmaste 36 timmarna.\n`;
  }
  const lines = relevant.map((e) => {
    const d = new Date(e.date);
    const mins = Math.round((d.getTime() - now.getTime()) / 60000);
    const when = mins >= 0 ? `om ${mins} min` : `för ${-mins} min sedan`;
    const fc = [e.forecast && `prognos ${e.forecast}`, e.previous && `föreg. ${e.previous}`].filter(Boolean).join(', ');
    return `- ${e.impact.toUpperCase()} ${e.currency} ${e.title}: ${fmtTime(d, 'America/New_York')} NY / ${fmtTime(d, 'Europe/Stockholm')} SE (${when})${fc ? ` [${fc}]` : ''}`;
  });
  return `[EKONOMISK KALENDER (${currencies.join('/')}), riktig data]:\n${lines.join('\n')}\n` +
    `Regel: inom ±15 min från en HIGH-nyhet ska du avråda från ny entry. Före en HIGH-nyhet: räkna med att likviditet på båda sidor kan tas (stop runs) och att Kill Zone-setups före nyheten ofta är manipulation.\n`;
}
