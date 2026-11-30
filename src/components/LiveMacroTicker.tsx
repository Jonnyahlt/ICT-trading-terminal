import React, { useState, useEffect, useRef } from 'react';
import { getCurrentKillZoneInfo, formatNyWindow, ICT_MACROS } from '../utils/ictUtils';
import { AlertTriangle, Clock, Zap, Sparkles, Volume2, VolumeX, CalendarX } from 'lucide-react';

interface CalendarEvent {
  title: string;
  currency: string;
  date: string; // ISO with offset
  impact: string;
  forecast: string;
  previous: string;
}

// ES/NQ react to USD news. Change here to also show e.g. EUR/GBP.
const TICKER_CURRENCIES = ['USD'];
const CALENDAR_REFRESH_MS = 30 * 60 * 1000;

const fmtLocal = (iso: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));

export const LiveMacroTicker: React.FC = () => {
  const [info, setInfo] = useState(getCurrentKillZoneInfo());
  const [now, setNow] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const lastMacroPlayed = useRef<string | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [calendarAvailable, setCalendarAvailable] = useState<boolean | null>(null);

  // Clock, kill zones and macro chime
  useEffect(() => {
    const timer = setInterval(() => {
      const updated = getCurrentKillZoneInfo();
      setInfo(updated);
      setNow(Date.now());
      if (soundEnabled && updated.activeMacro && updated.activeMacro !== lastMacroPlayed.current) {
        lastMacroPlayed.current = updated.activeMacro;
        playMacroChime();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [soundEnabled]);

  // Real economic calendar from our server
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/calendar');
        const data = await res.json();
        if (cancelled) return;
        setCalendarAvailable(!!data.available);
        setEvents(Array.isArray(data.events) ? data.events : []);
      } catch {
        if (!cancelled) setCalendarAvailable(false);
      }
    };
    load();
    const t = setInterval(load, CALENDAR_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  const playMacroChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  };

  // Next relevant high-impact event: one in progress (released < 30 min ago) or the next upcoming.
  const highImpact = events
    .filter((e) => e.impact === 'High' && TICKER_CURRENCIES.includes(e.currency))
    .map((e) => ({ ...e, diffMin: Math.round((Date.parse(e.date) - now) / 60000) }))
    .filter((e) => e.diffMin >= -30);
  // Events released at the same minute (e.g. NFP + Unemployment Rate) are shown together,
  // headed by the one that moves index futures most.
  const PRIORITY = [/non-?farm/i, /\bcpi\b/i, /fomc|federal funds|rate decision|powell|fed chair/i, /\bpce\b/i, /\bgdp\b/i, /\bppi\b/i, /unemployment rate/i, /retail sales/i, /ism/i, /jolts/i];
  const rank = (title: string) => {
    const i = PRIORITY.findIndex((re) => re.test(title));
    return i === -1 ? PRIORITY.length : i;
  };
  const sameTime = highImpact.length ? highImpact.filter((e) => e.date === highImpact[0].date).sort((a, b) => rank(a.title) - rank(b.title)) : [];
  const nextNews = sameTime[0];
  const newsTitle = sameTime.length > 1 ? `${nextNews.title} +${sameTime.length - 1}` : nextNews?.title;
  const isHot = nextNews && nextNews.diffMin <= 15 && nextNews.diffMin >= -15;
  const isSoon = nextNews && nextNews.diffMin <= 120;

  return (
    <div className="bg-slate-950 border-b border-slate-800/80 text-slate-200 text-xs overflow-hidden relative shadow-inner">
      <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950">
        <div className="flex items-center space-x-2.5 overflow-x-auto no-scrollbar py-0.5 min-w-0">
          <div className="flex items-center gap-1.5 bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 px-2 py-0.5 rounded-full font-extrabold text-[10px] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
            <span>REALTIME RADAR</span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300 shrink-0 bg-slate-900/80 px-2.5 py-0.5 rounded-lg border border-slate-800">
            <Clock className="w-3 h-3 text-cyan-400" />
            <span>
              <strong className="text-white">SE:</strong> {info.timeCet}
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong className="text-cyan-300">NY:</strong> {info.timeEst}
            </span>
          </div>

          {info.activeMacro ? (
            <div className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-950 to-cyan-950 text-emerald-300 border border-emerald-500/80 px-2.5 py-0.5 rounded-full font-extrabold text-[11px] shrink-0 animate-pulse">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>MACRO AKTIV: {info.activeMacro}</span>
            </div>
          ) : info.activeSilverBullet ? (
            <div className="flex items-center gap-1.5 bg-amber-950/80 text-amber-300 border border-amber-500/80 px-2.5 py-0.5 rounded-full font-extrabold text-[11px] shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>SILVER BULLET: {info.activeSilverBullet}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-slate-900/90 text-slate-200 border border-slate-800 px-2.5 py-0.5 rounded-full text-[11px] shrink-0 font-medium">
              <span className="text-slate-400">Session:</span>
              <strong className="text-cyan-300 font-bold">{info.activeZoneLabel}</strong>
            </div>
          )}

          <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-900/60 px-2.5 py-0.5 rounded-lg border border-slate-800/80 shrink-0">
            <Zap className="w-3 h-3 text-cyan-400" />
            <span>NY AM Macros: {formatNyWindow(ICT_MACROS[2])} & {formatNyWindow(ICT_MACROS[3])}</span>
          </div>

          {nextNews ? (
            <div
              className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold shrink-0 ${
                isHot
                  ? 'bg-red-950/90 text-red-200 border-red-500 animate-pulse'
                  : isSoon
                  ? 'bg-amber-950/70 text-amber-200 border-amber-600/70'
                  : 'bg-slate-900/80 text-slate-300 border-slate-700'
              }`}
              title={sameTime.map((e) => `${e.title} (prognos ${e.forecast || '–'}, föreg. ${e.previous || '–'})`).join('\n')}
            >
              <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${isSoon ? 'text-amber-400' : 'text-slate-500'}`} />
              <span>
                <strong>{isSoon ? 'NYHET:' : 'NÄSTA HIGH IMPACT:'}</strong> {nextNews.currency} {newsTitle} {fmtLocal(nextNews.date)}
                {nextNews.diffMin > 0 ? (isSoon ? ` (om ${nextNews.diffMin}m)` : '') : ' (PÅGÅR)'}
              </span>
              {isHot && (
                <span className="text-[9px] bg-red-900/80 px-1 py-0.2 rounded text-red-200 font-black uppercase">Ej exekvering ±15m</span>
              )}
            </div>
          ) : calendarAvailable === false ? (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-slate-700 text-[11px] text-slate-400 shrink-0">
              <CalendarX className="w-3.5 h-3.5" />
              <span>Kalender ej tillgänglig – kolla nyheter manuellt</span>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-1 rounded-md text-xs border transition ${
              soundEnabled
                ? 'bg-cyan-950/80 border-cyan-500/60 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
            title={soundEnabled ? 'Ljudsignal för Macro start aktiverad' : 'Ljudsignal avstängd'}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
