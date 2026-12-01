import React from 'react';
import { Trade, RiskSettings } from '../types';
import {
  getIctDayState,
  formatNyOnly,
  formatMinutes,
  ICT_KILL_ZONES,
  ICT_MACROS,
  ICT_SILVER_BULLETS,
  buildRiskSnapshot,
} from '../utils/ictUtils';
import { riskVetoReasons } from '../../server/responseMode';
import { useNow, useCalendar, upcomingHighImpact, fmtNyEventTime } from '../hooks/useMarket';

interface MarketRailProps {
  trades: Trade[];
  riskSettings: RiskSettings;
  accountBalance?: number;
}

const DAY = 1440;
const pct = (min: number) => `${(min / DAY) * 100}%`;

/** The ICT day in New York time: kill zones, silver bullets, macros and a "now" marker. */
const SessionTimeline: React.FC<{ nyMinutes: number }> = ({ nyMinutes }) => (
  <div className="relative h-16 select-none" role="img" aria-label="ICT-dygnet i New York-tid med Kill Zones, Silver Bullets och Macros">
    {/* Kill zone labels */}
    {ICT_KILL_ZONES.map((k) => (
      <span
        key={k.name}
        className="absolute top-0 text-[10.5px] text-slate-400 whitespace-nowrap -translate-x-1/2"
        style={{ left: pct((k.start + k.end) / 2) }}
      >
        {k.name}
      </span>
    ))}

    {/* Track */}
    <div className="absolute left-0 right-0 top-[22px] h-3 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
      {ICT_KILL_ZONES.map((k) => (
        <div key={k.name} className="absolute inset-y-0 bg-cyan-400/20" style={{ left: pct(k.start), width: pct(k.end - k.start) }} />
      ))}
      {ICT_SILVER_BULLETS.map((s) => (
        <div
          key={s.name}
          className="absolute inset-y-0 bg-cyan-400/45"
          style={{ left: pct(s.start), width: pct(s.end - s.start) }}
          title={`${s.name} ${formatNyOnly(s)}`}
        />
      ))}
    </div>

    {/* Macro ticks */}
    {ICT_MACROS.map((m) => (
      <div
        key={m.name}
        className="absolute top-[38px] h-1.5 w-0.5 rounded-full bg-emerald-400/80"
        style={{ left: pct(m.start) }}
        title={`${m.name} ${formatNyOnly(m)}`}
      />
    ))}

    {/* Now */}
    <div className="absolute top-[16px] h-[30px] w-0.5 bg-slate-100 rounded-full" style={{ left: pct(nyMinutes) }} aria-hidden="true" />

    {/* Hours */}
    {[0, 6, 12, 18, 24].map((h) => (
      <span
        key={h}
        className={`absolute bottom-0 text-[10px] text-slate-500 ${h === 0 ? '' : h === 24 ? '-translate-x-full' : '-translate-x-1/2'}`}
        style={{ left: pct(h * 60) }}
      >
        {String(h).padStart(2, '0')}
      </span>
    ))}
  </div>
);

const Row: React.FC<{ label: string; value: React.ReactNode; tone?: string }> = ({ label, value, tone }) => (
  <div className="flex items-baseline justify-between gap-3 py-1.5">
    <span className="text-slate-400">{label}</span>
    <span className={tone || 'text-slate-100'}>{value}</span>
  </div>
);

/**
 * Right-hand market panel on wide screens (27" and ultrawide): the ICT day,
 * upcoming high-impact news and today's risk, all from real data.
 */
export const MarketRail: React.FC<MarketRailProps> = ({ trades, riskSettings, accountBalance }) => {
  const now = useNow(15000);
  const day = getIctDayState(now);
  const { events, available } = useCalendar();
  const news = upcomingHighImpact(events, now, ['USD'], 60).slice(0, 6);
  const risk = buildRiskSnapshot(trades, riskSettings, accountBalance);
  const vetoes = riskVetoReasons(risk);

  const current = day.killZone || day.silverBullet;
  const minutesLeft = current ? ((current.end - day.nyMinutes) % DAY + DAY) % DAY : null;
  const lossUsed = risk.dailyLossLimit > 0 ? Math.min(1, Math.max(0, -risk.todayPnl / risk.dailyLossLimit)) : 0;
  const riskPerTrade = ((risk.accountBalance || 0) * (risk.maxRiskPerTradePct || 0)) / 100;

  return (
    <aside className="w-[340px] min-[2800px]:w-[400px] shrink-0 border-l border-slate-800 bg-slate-950 overflow-y-auto" aria-label="Marknadsläge">
      <div className="p-5 space-y-7 text-[12.5px]">
        {/* The ICT day */}
        <section>
          <h2 className="text-[12px] font-medium text-slate-400 mb-2">ICT-dygnet, New York-tid</h2>
          <div className="mb-3">
            <div className="text-[16px] font-semibold text-slate-50 tracking-tight">
              {day.killZone ? `${day.killZone.name} Kill Zone` : 'Utanför Kill Zone'}
            </div>
            <div className="text-slate-400 mt-0.5">
              {current && minutesLeft !== null
                ? `${formatNyOnly(current)}, ${formatMinutes(minutesLeft)} kvar`
                : day.next
                ? `Nästa: ${day.next.name} ${formatNyOnly(day.next)}`
                : ''}
            </div>
          </div>
          <SessionTimeline nyMinutes={day.nyMinutes} />
          <div className="mt-3 space-y-1">
            {day.macro && (
              <div className="flex justify-between text-emerald-300">
                <span>{day.macro.name}</span>
                <span>{formatNyOnly(day.macro)}</span>
              </div>
            )}
            {day.silverBullet && (
              <div className="flex justify-between text-cyan-300">
                <span>{day.silverBullet.name}</span>
                <span>{formatNyOnly(day.silverBullet)}</span>
              </div>
            )}
            {day.next && (
              <div className="flex justify-between text-slate-400">
                <span>
                  Nästa: {day.next.name}
                </span>
                <span>om {formatMinutes(day.next.inMin)}</span>
              </div>
            )}
          </div>
        </section>

        {/* News */}
        <section>
          <h2 className="text-[12px] font-medium text-slate-400 mb-2">High-impact USD, New York-tid</h2>
          {news.length === 0 ? (
            <p className="text-slate-500">{available === false ? 'Kalendern är inte tillgänglig. Kontrollera nyheterna manuellt.' : 'Inga fler high-impact-nyheter den här veckan.'}</p>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {news.map((group) => {
                const e = group[0];
                const hot = e.diffMin <= 15 && e.diffMin >= -15;
                const soon = e.diffMin > 15 && e.diffMin <= 120;
                return (
                  <li key={e.date} className="py-2 flex items-start gap-3" title={group.map((g) => `${g.title}: prognos ${g.forecast || '–'}, föreg. ${g.previous || '–'}`).join('\n')}>
                    <span className={`w-16 shrink-0 ${hot ? 'text-red-300' : 'text-slate-300'}`}>{fmtNyEventTime(e.date)}</span>
                    <span className="flex-1 min-w-0">
                      <span className={`block truncate ${hot ? 'text-red-200' : 'text-slate-100'}`}>{e.title}</span>
                      {group.length > 1 && <span className="block truncate text-slate-500">+ {group.slice(1).map((g) => g.title).join(', ')}</span>}
                    </span>
                    <span className={`shrink-0 ${hot ? 'text-red-300 font-medium' : soon ? 'text-amber-300' : 'text-slate-500'}`}>
                      {e.diffMin <= 0 ? 'släppt' : e.diffMin <= 24 * 60 ? formatMinutes(e.diffMin) : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Risk today */}
        <section>
          <h2 className="text-[12px] font-medium text-slate-400 mb-2">Risk idag</h2>
          {vetoes.length > 0 && (
            <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-200">
              Inga fler trades idag: {vetoes.join(', ')}.
            </div>
          )}
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-slate-400">Resultat idag</span>
            <span className={`text-[16px] font-semibold ${risk.todayPnl > 0 ? 'text-emerald-400' : risk.todayPnl < 0 ? 'text-red-400' : 'text-slate-100'}`}>
              {risk.todayPnl > 0 ? '+' : ''}
              {Math.round(risk.todayPnl).toLocaleString('sv-SE')} $
            </span>
          </div>
          {risk.dailyLossLimit > 0 && (
            <div className="mb-2">
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden" aria-hidden="true">
                <div
                  className={`h-full rounded-full ${lossUsed >= 1 ? 'bg-red-500' : lossUsed >= 0.6 ? 'bg-amber-400' : 'bg-slate-500'}`}
                  style={{ width: `${lossUsed * 100}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {Math.round(lossUsed * 100)} % av dagens förlustgräns ({Math.round(risk.dailyLossLimit).toLocaleString('sv-SE')} $)
              </div>
            </div>
          )}
          <div className="divide-y divide-slate-800/80">
            <Row
              label="Trades idag"
              value={`${risk.tradesToday} av ${risk.maxTradesPerDay}`}
              tone={risk.tradesToday >= risk.maxTradesPerDay ? 'text-red-300' : 'text-slate-100'}
            />
            <Row label="Förluster i rad" value={risk.consecutiveLosses} tone={risk.consecutiveLosses >= 2 ? 'text-amber-300' : 'text-slate-100'} />
            <Row
              label="Tilt"
              value={`${risk.tiltScore}/100`}
              tone={risk.tiltScore >= 70 ? 'text-red-300' : risk.tiltScore >= 40 ? 'text-amber-300' : 'text-slate-100'}
            />
            {riskPerTrade > 0 && <Row label="Risk per trade" value={`${Math.round(riskPerTrade).toLocaleString('sv-SE')} $`} />}
            {risk.totalTrades > 0 && typeof risk.expectancyR === 'number' && (
              <Row label={`Expectancy (${risk.totalTrades} trades)`} value={`${risk.expectancyR.toFixed(2)} R`} tone={risk.expectancyR >= 0 ? 'text-slate-100' : 'text-red-300'} />
            )}
          </div>
        </section>
      </div>
    </aside>
  );
};
