import React from 'react';
import { Trade } from '../types';
import { detectBehavioralPatterns, calculateTiltIndex } from '../utils/ictUtils';
import { Brain, AlertTriangle, Sparkles, TrendingUp, ShieldAlert, Zap, Target, Flame, Activity, ShieldCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

interface BehavioralAnalyticsProps {
  trades: Trade[];
  onOpenPreSession?: () => void;
}

export const BehavioralAnalytics: React.FC<BehavioralAnalyticsProps> = ({ trades, onOpenPreSession }) => {
  const patterns = detectBehavioralPatterns(trades);
  const tiltInfo = calculateTiltIndex(trades);

  // Data processing for charts

  // 1. Performance by Kill Zone
  const killzoneMap: Record<string, { win: number; total: number; pnl: number }> = {};
  trades.forEach((t) => {
    const kz = t.killZone.split(' (')[0];
    if (!killzoneMap[kz]) killzoneMap[kz] = { win: 0, total: 0, pnl: 0 };
    killzoneMap[kz].total += 1;
    if (t.result === 'WIN') killzoneMap[kz].win += 1;
    killzoneMap[kz].pnl += t.pnlDollar || 0;
  });

  // What the user's own data says about trading inside vs outside kill zones (no fixed claim).
  const closed = trades.filter((t) => t.result !== 'OPEN');
  const insideKz = closed.filter((t) => t.killZone !== 'Outside Kill Zone');
  const outsideKz = closed.filter((t) => t.killZone === 'Outside Kill Zone');
  const wr = (arr: typeof closed) => (arr.length ? Math.round((arr.filter((t) => t.result === 'WIN').length / arr.length) * 100) : null);
  const insideWr = wr(insideKz);
  const outsideWr = wr(outsideKz);
  const killzoneInsight =
    insideWr === null || outsideWr === null
      ? 'Logga trades både inom och utanför Kill Zones för att se skillnaden i din egen data.'
      : `Din data: ${insideWr}% win rate inom Kill Zones (${insideKz.length} trades) mot ${outsideWr}% utanför (${outsideKz.length} trades)${
          insideKz.length + outsideKz.length < 30 ? ' – för få trades för säkra slutsatser ännu.' : '.'
        }`;

  const killzoneChartData = Object.entries(killzoneMap).map(([name, data]) => ({
    name,
    winRate: data.total > 0 ? Math.round((data.win / data.total) * 100) : 0,
    pnl: data.pnl,
    total: data.total,
  }));

  // 2. Performance by Emotion
  const emotionMap: Record<string, { win: number; total: number; pnl: number }> = {};
  trades.forEach((t) => {
    const em = t.emotion;
    if (!emotionMap[em]) emotionMap[em] = { win: 0, total: 0, pnl: 0 };
    emotionMap[em].total += 1;
    if (t.result === 'WIN') emotionMap[em].win += 1;
    emotionMap[em].pnl += t.pnlDollar || 0;
  });

  const emotionChartData = Object.entries(emotionMap).map(([name, data]) => ({
    name: name.split(' ')[0], // short name
    fullEmotion: name,
    pnl: data.pnl,
    winRate: data.total > 0 ? Math.round((data.win / data.total) * 100) : 0,
    total: data.total,
  }));

  // 3. Performance by ICT Concept
  const conceptMap: Record<string, { win: number; total: number; pnl: number }> = {};
  trades.forEach((t) => {
    t.ictConcepts.forEach((c) => {
      const conceptName = c.replace(/\s*\(.*?\)\s*/g, ''); // strip brackets for chart
      if (!conceptMap[conceptName]) conceptMap[conceptName] = { win: 0, total: 0, pnl: 0 };
      conceptMap[conceptName].total += 1;
      if (t.result === 'WIN') conceptMap[conceptName].win += 1;
      conceptMap[conceptName].pnl += t.pnlDollar || 0;
    });
  });

  const conceptChartData = Object.entries(conceptMap).map(([name, data]) => ({
    name,
    winRate: data.total > 0 ? Math.round((data.win / data.total) * 100) : 0,
    pnl: data.pnl,
  }));

  return (
    <div className="max-w-[1920px] mx-auto p-3 sm:p-6 lg:p-8 space-y-6">
      {/* Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">Beteendeanalys & Psykologiska Mönster</h2>
            <p className="text-xs text-slate-400">
              AI-motorn analyserar kontinuerligt dina handelsloggar för att identifiera känslomässiga fällor, vanor utanför Kill Zones och dina starkaste setups.
            </p>
          </div>
        </div>
      </div>

      {/* Tilt Detection Index (AI-Analys av Mentalt Tillstånd) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-xl border ${
              tiltInfo.status === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse' :
              tiltInfo.status === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' :
              'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
            }`}>
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-black text-white">Tilt Detection Index (Mentalt Tillstånd)</h3>
                <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 px-2 py-0.5 rounded-full font-bold">
                  AI Realtime Guard
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Mäter din förlustfrekvens, handelsstämning och risk för hämndtrading i realtid.
              </p>
            </div>
          </div>

          {onOpenPreSession && (
            <button
              onClick={onOpenPreSession}
              className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-emerald-500 hover:from-cyan-500 hover:to-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-cyan-500/20 flex items-center justify-center space-x-1.5 shrink-0"
            >
              <Sparkles className="w-4 h-4 fill-slate-950" />
              <span>Kör Pre-Session Rutin</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          {/* Dial / Progress Meter */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-1">
              <span>Tilt-Nivå</span>
              <span className={`font-black ${tiltInfo.color}`}>{tiltInfo.score}%</span>
            </div>
            <div className="w-full bg-slate-800 h-3.5 rounded-full overflow-hidden p-0.5 border border-slate-700">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  tiltInfo.score >= 70 ? 'bg-red-500' : tiltInfo.score >= 45 ? 'bg-amber-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${tiltInfo.score}%` }}
              />
            </div>
            <span className={`text-xs font-black block pt-1 ${tiltInfo.color}`}>
              {tiltInfo.statusText}
            </span>
          </div>

          {/* Key Trigger Factors */}
          <div className="md:col-span-2 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Identifierade Psykologiska Påverkansfaktorer:
            </span>
            <ul className="space-y-1.5">
              {tiltInfo.factors.map((factor, idx) => (
                <li key={idx} className="flex items-center text-slate-300 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mr-2 shrink-0" />
                  <span>{factor}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 border-t border-slate-800 text-[11px] text-cyan-300 font-medium flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
              <span><strong>AI Rekommendation:</strong> {tiltInfo.recommendation}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Pattern Alert Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {patterns.map((p) => (
          <div
            key={p.id}
            className={`border rounded-2xl p-5 shadow-lg flex flex-col justify-between ${
              p.type === 'WARNING'
                ? 'bg-red-950/30 border-red-800/80'
                : p.type === 'STRENGTH'
                ? 'bg-emerald-950/30 border-emerald-800/80'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-white flex items-center gap-2">
                  {p.type === 'WARNING' && <ShieldAlert className="w-4 h-4 text-red-400" />}
                  {p.type === 'STRENGTH' && <Zap className="w-4 h-4 text-emerald-400" />}
                  {p.type === 'INSIGHT' && <Sparkles className="w-4 h-4 text-cyan-400" />}
                  {p.title}
                </span>
                <span
                  className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
                    p.type === 'WARNING'
                      ? 'bg-red-900/60 text-red-300 border-red-700'
                      : p.type === 'STRENGTH'
                      ? 'bg-emerald-900/60 text-emerald-300 border-emerald-700'
                      : 'bg-cyan-900/60 text-cyan-300 border-cyan-700'
                  }`}
                >
                  {p.impact}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{p.description}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center gap-2">
              <Target className="w-4 h-4 text-cyan-400 shrink-0" />
              <span><strong>Fokus-Åtgärd:</strong> {p.actionItem}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Winrate per Kill Zone */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            Vinstprocent % per Kill Zone
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={killzoneChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val: any) => [`${val}%`, 'Win Rate']}
                />
                <Bar dataKey="winRate" radius={[8, 8, 0, 0]}>
                  {killzoneChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.name.includes('Outside') ? '#ef4444' : '#10b981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 text-center">
            {killzoneInsight}
          </p>
        </div>

        {/* Chart 2: PnL Impact by Emotion */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Ekonomisk Påverkan ($) per Sinnstämning
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={emotionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} unit="$" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val: any) => [`$${val}`, 'Net PnL']}
                />
                <Bar dataKey="pnl" radius={[8, 8, 0, 0]}>
                  {emotionChartData.map((entry, index) => (
                    <Cell
                      key={`cell-em-${index}`}
                      fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 text-center">
            När sinnstämningen är lugn och disciplinerad genereras vinst. FOMO och hämnd ger förlust.
          </p>
        </div>

        {/* Chart 3: Win Rate per ICT Concept */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            Prestanda per ICT Concept Setup
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conceptChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val: any) => [`${val}%`, 'Win Rate']}
                />
                <Bar dataKey="winRate" fill="#06b6d4" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
