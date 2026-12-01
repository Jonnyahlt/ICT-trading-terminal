import { useEffect, useState } from 'react';

/** Re-renders every `intervalMs` with the current time. */
export function useNow(intervalMs = 15000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export interface CalendarEvent {
  title: string;
  currency: string;
  date: string; // ISO with offset
  impact: string;
  forecast: string;
  previous: string;
}

interface CalendarState {
  events: CalendarEvent[];
  available: boolean | null; // null = still loading
}

// One shared fetch for the status bar, market panel and pre-session checklist.
const REFRESH_MS = 30 * 60 * 1000;
let cache: CalendarState = { events: [], available: null };
let lastFetch = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<(s: CalendarState) => void>();

function load(): Promise<void> {
  if (inflight) return inflight;
  inflight = fetch('/api/calendar')
    .then((r) => r.json())
    .then((data) => {
      cache = { events: Array.isArray(data?.events) ? data.events : [], available: !!data?.available };
    })
    .catch(() => {
      cache = { events: cache.events, available: cache.events.length > 0 };
    })
    .finally(() => {
      lastFetch = Date.now();
      inflight = null;
      listeners.forEach((l) => l(cache));
    });
  return inflight;
}

export function useCalendar(): CalendarState {
  const [state, setState] = useState<CalendarState>(cache);
  useEffect(() => {
    listeners.add(setState);
    if (Date.now() - lastFetch > REFRESH_MS) load();
    const t = setInterval(() => {
      if (Date.now() - lastFetch > REFRESH_MS) load();
    }, 60 * 1000);
    return () => {
      listeners.delete(setState);
      clearInterval(t);
    };
  }, []);
  return state;
}

/** Index futures react most to these; used to pick the headline when several release together. */
const PRIORITY = [/non-?farm/i, /\bcpi\b/i, /fomc|federal funds|rate decision|powell|fed chair/i, /\bpce\b/i, /\bgdp\b/i, /\bppi\b/i, /unemployment rate/i, /retail sales/i, /ism/i, /jolts/i];
export const newsRank = (title: string) => {
  const i = PRIORITY.findIndex((re) => re.test(title));
  return i === -1 ? PRIORITY.length : i;
};

export const fmtNyEventTime = (iso: string, withDay = true) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/New_York',
    ...(withDay ? { weekday: 'short' as const } : {}),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));

/** Upcoming high-impact events for the given currencies, grouped by release time (headline first). */
export function upcomingHighImpact(events: CalendarEvent[], now: Date, currencies = ['USD'], fromMinutesAgo = 30) {
  const groups = new Map<string, (CalendarEvent & { diffMin: number })[]>();
  for (const e of events) {
    if (e.impact !== 'High' || !currencies.includes(e.currency)) continue;
    const diffMin = Math.round((Date.parse(e.date) - now.getTime()) / 60000);
    if (diffMin < -fromMinutesAgo) continue;
    const list = groups.get(e.date) || [];
    list.push({ ...e, diffMin });
    groups.set(e.date, list);
  }
  return [...groups.values()]
    .map((list) => list.sort((a, b) => newsRank(a.title) - newsRank(b.title)))
    .sort((a, b) => a[0].diffMin - b[0].diffMin);
}
