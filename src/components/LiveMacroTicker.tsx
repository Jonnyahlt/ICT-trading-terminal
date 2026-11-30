import React, { useState, useEffect } from 'react';
import { getCurrentKillZoneInfo } from '../utils/ictUtils';
import { AlertTriangle, Clock, Zap, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface NewsEvent {
  id: string;
  title: string;
  currency: string;
  timeEst: string;
  timeCet: string;
  impact: 'HIGH' | 'MEDIUM';
}

const TODAY_NEWS_EVENTS: NewsEvent[] = [
  { id: 'n1', title: 'US CPI & Core Inflation YoY', currency: 'USD', timeEst: '08:30', timeCet: '14:30', impact: 'HIGH' },
  { id: 'n2', title: 'US Non-Farm Payrolls (NFP)', currency: 'USD', timeEst: '08:30', timeCet: '14:30', impact: 'HIGH' },
  { id: 'n3', title: 'FOMC Rate Decision & Press Conference', currency: 'USD', timeEst: '14:00', timeCet: '20:00', impact: 'HIGH' },
  { id: 'n4', title: 'US Initial Unemployment Claims', currency: 'USD', timeEst: '08:30', timeCet: '14:30', impact: 'HIGH' },
  { id: 'n5', title: 'US ISM Services PMI', currency: 'USD', timeEst: '10:00', timeCet: '16:00', impact: 'MEDIUM' },
];

export const LiveMacroTicker: React.FC = () => {
  const [info, setInfo] = useState(getCurrentKillZoneInfo());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [lastMacroPlayed, setLastMacroPlayed] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const updated = getCurrentKillZoneInfo();
      setInfo(updated);

      if (soundEnabled && updated.activeMacro && updated.activeMacro !== lastMacroPlayed) {
        setLastMacroPlayed(updated.activeMacro);
        playMacroChime();
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [soundEnabled, lastMacroPlayed]);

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

  const now = new Date();
  const currentMinutesVal = now.getHours() * 60 + now.getMinutes();

  const activeOrUpcomingNews = TODAY_NEWS_EVENTS.map((evt) => {
    const [h, m] = evt.timeCet.split(':').map(Number);
    const evtMinutes = h * 60 + m;
    const diffMin = evtMinutes - currentMinutesVal;
    return { ...evt, diffMin };
  }).filter((evt) => evt.diffMin >= -30 && evt.diffMin <= 120)[0];

  return (
    <div className="bg-slate-950 border-b border-slate-800/80 text-slate-200 text-xs overflow-hidden relative shadow-inner">
      <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950">
        
        {/* Streamlined Live Radar Ticker Bar */}
        <div className="flex items-center space-x-2.5 overflow-x-auto no-scrollbar py-0.5">
          {/* Badge */}
          <div className="flex items-center gap-1.5 bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 px-2 py-0.5 rounded-full font-extrabold text-[10px] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
            <span>REALTIME RADAR</span>
          </div>

          {/* EST & CET Clock */}
          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300 shrink-0 bg-slate-900/80 px-2.5 py-0.5 rounded-lg border border-slate-800">
            <Clock className="w-3 h-3 text-cyan-400" />
            <span>
              <strong className="text-white">CET:</strong> {info.timeCet}
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong className="text-cyan-300">EST:</strong> {info.timeEst}
            </span>
          </div>

          {/* Session / Silver Bullet / Macro Status */}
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
              <strong className="text-cyan-300 font-bold">{info.activeZone}</strong>
            </div>
          )}

          {/* Macro Window Hint */}
          <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-900/60 px-2.5 py-0.5 rounded-lg border border-slate-800/80 shrink-0">
            <Zap className="w-3 h-3 text-cyan-400" />
            <span>NY AM Macros: 14:50-15:10 & 15:50-16:10 CET</span>
          </div>

          {/* High Impact News Warning Ticker */}
          {activeOrUpcomingNews && (
            <div
              className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold shrink-0 ${
                activeOrUpcomingNews.diffMin <= 15 && activeOrUpcomingNews.diffMin >= -15
                  ? 'bg-red-950/90 text-red-200 border-red-500 animate-pulse'
                  : 'bg-amber-950/70 text-amber-200 border-amber-600/70'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                <strong>NYHET:</strong> {activeOrUpcomingNews.title} kl {activeOrUpcomingNews.timeCet} CET
                {activeOrUpcomingNews.diffMin > 0
                  ? ` (om ${activeOrUpcomingNews.diffMin}m)`
                  : ' (PÅGÅR)'}
              </span>
              <span className="text-[9px] bg-red-900/80 px-1 py-0.2 rounded text-red-200 font-black uppercase">
                Ej Exekvering ±15m
              </span>
            </div>
          )}
        </div>

        {/* Audio Toggle */}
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

