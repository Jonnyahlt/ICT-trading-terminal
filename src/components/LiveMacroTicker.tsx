import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getIctDayState, formatNyOnly, formatMinutes } from '../utils/ictUtils';
import { useNow, useCalendar, upcomingHighImpact, fmtNyEventTime } from '../hooks/useMarket';

// ES/NQ react to USD news. Add e.g. 'EUR' here to also show euro events.
const STATUS_CURRENCIES = ['USD'];

/**
 * Status bar under the header. The clock shows both Swedish and New York time;
 * every event (kill zone, macro, news) is shown in New York time only, which
 * is how ICT defines them. Status is shown with color, not motion.
 */
export const LiveMacroTicker: React.FC = () => {
  const now = useNow(5000);
  const day = getIctDayState(now);
  const { events, available } = useCalendar();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const lastMacroPlayed = useRef<string | null>(null);

  // A soft chime when a macro starts (the only attention cue in the bar).
  useEffect(() => {
    const key = day.macro ? `${day.macro.name}-${now.toDateString()}` : null;
    if (soundEnabled && key && key !== lastMacroPlayed.current) {
      lastMacroPlayed.current = key;
      playChime();
    }
    if (!key) lastMacroPlayed.current = null;
  }, [day.macro?.name, soundEnabled]);

  const nextNews = upcomingHighImpact(events, now, STATUS_CURRENCIES)[0];
  const head = nextNews?.[0];
  const newsHot = !!head && head.diffMin <= 15 && head.diffMin >= -15;
  const newsSoon = !!head && head.diffMin <= 120;

  const session = day.killZone
    ? { text: `${day.killZone.name} Kill Zone`, sub: formatNyOnly(day.killZone), tone: 'text-slate-100' }
    : {
        text: 'Utanför Kill Zone',
        sub: day.next ? `${day.next.name} om ${formatMinutes(day.next.inMin)}` : '',
        tone: 'text-slate-400',
      };
  const active = day.macro
    ? { label: day.macro.name, w: day.macro }
    : day.silverBullet
    ? { label: day.silverBullet.name, w: day.silverBullet }
    : null;

  return (
    <div className="shrink-0 h-8 bg-slate-950 border-b border-slate-800 text-[12px] text-slate-300">
      <div className="h-full flex items-center gap-4 px-3 sm:px-4 lg:px-5 min-w-0">
        {/* Clock: both time zones */}
        <div className="flex items-center gap-2 shrink-0" title="Live-klocka">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          <span className="text-slate-100">{day.localTime}</span>
          <span className="text-slate-500 hidden sm:inline">{day.localZone}</span>
          <span className="text-slate-600">/</span>
          <span className="text-slate-100">{day.nyTime}</span>
          <span className="text-slate-500">NY</span>
        </div>

        <span className="h-3.5 w-px bg-slate-800 shrink-0" aria-hidden="true" />

        {/* Session (NY time) */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`${session.tone} whitespace-nowrap`}>{session.text}</span>
          {session.sub && <span className="text-slate-500 whitespace-nowrap hidden xl:inline">{session.sub}</span>}
        </div>

        {active && (
          <span className="shrink-0 hidden sm:inline-flex items-center gap-1.5 px-2 h-5 rounded-md bg-emerald-500/10 text-emerald-300 whitespace-nowrap">
            {active.label}
            <span className="text-emerald-300/70 hidden lg:inline">{formatNyOnly(active.w)}</span>
          </span>
        )}

        <div className="flex-1 min-w-0" />

        {/* Next high-impact news (NY time). Shrinks first when space is tight. */}
        {head ? (
          <div
            className={`min-w-0 hidden md:flex items-center gap-2 px-2 h-5 rounded-md ${
              newsHot ? 'bg-red-500/15 text-red-200' : newsSoon ? 'text-amber-200' : 'text-slate-400'
            }`}
            title={nextNews!.map((e) => `${e.title} (prognos ${e.forecast || '–'}, föreg. ${e.previous || '–'})`).join('\n')}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${newsHot ? 'bg-red-400' : newsSoon ? 'bg-amber-400' : 'bg-slate-600'}`}
              aria-hidden="true"
            />
            <span className="truncate min-w-0 max-w-[360px]">
              {head.title}
              {nextNews!.length > 1 ? ` +${nextNews!.length - 1}` : ''}
            </span>
            <span className={`whitespace-nowrap ${newsHot ? 'text-red-200' : 'text-slate-500'}`}>
              {fmtNyEventTime(head.date)} NY
              {head.diffMin > 0 && head.diffMin <= 24 * 60 ? `, om ${formatMinutes(head.diffMin)}` : head.diffMin <= 0 ? ', släppt' : ''}
            </span>
            {newsHot && <span className="font-semibold whitespace-nowrap">Ingen entry ±15 min</span>}
          </div>
        ) : available === false ? (
          <span className="shrink-0 hidden sm:inline text-slate-500">Kalendern är inte tillgänglig</span>
        ) : null}

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          className="shrink-0 h-6 w-6 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition"
          title={soundEnabled ? 'Ljud vid Macro-start: på' : 'Ljud vid Macro-start: av'}
          aria-label={soundEnabled ? 'Stäng av ljud vid Macro-start' : 'Slå på ljud vid Macro-start'}
          aria-pressed={soundEnabled}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.85);
  } catch {
    /* audio not available */
  }
}
