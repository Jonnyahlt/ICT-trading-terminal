import React, { useState } from 'react';
import { Trade, WeeklyReport, UserApiSettings } from '../types';
import { User } from '../firebase';
import { calculateTradeMetrics } from '../utils/ictUtils';
import { Award, Sparkles, CheckCircle, AlertTriangle, Target, Loader2, Calendar, TrendingUp, ShieldCheck, Key } from 'lucide-react';

interface WeeklyReviewProps {
  trades: Trade[];
  reports: WeeklyReport[];
  onSaveReport: (report: WeeklyReport) => void;
  userApiSettings?: UserApiSettings;
  currentUser?: User | null;
  onOpenSettings?: () => void;
  onUpdateUserApiSettings?: (settings: UserApiSettings) => void;
}

export const WeeklyReview: React.FC<WeeklyReviewProps> = ({
  trades,
  reports,
  onSaveReport,
  userApiSettings,
  currentUser,
  onOpenSettings,
  onUpdateUserApiSettings,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeReport, setActiveReport] = useState<WeeklyReport | null>(reports[0] || null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentMetrics = calculateTradeMetrics(trades);

  const handleGenerateWeeklyReport = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/weekly-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trades: trades.slice(0, 15), // send recent trades
          metrics: currentMetrics,
          userApiKey: userApiSettings?.userApiKey,
          userEmail: currentUser?.email || undefined,
          userId: currentUser?.uid || undefined,
          grantedHostApiKeyAccess: userApiSettings?.grantedHostApiKeyAccess,
          freeQueriesUsed: userApiSettings?.freeQueriesUsed || 0,
        }),
      });

      if (response.status === 403) {
        const errData = await response.json();
        if (errData.error === 'FREE_QUERIES_EXHAUSTED') {
          setErrorMsg('Provfrågor slut: Du har förbrukat dina 10 kostnadsfria testfrågor. Lägg till din egen gratis API-nyckel i Inställningar för obegränsad användning!');
          setIsLoading(false);
          return;
        }
      }

      if (!response.ok) {
        throw new Error('Misslyckades med att nå AI-servern för veckorapport.');
      }

      const aiCritiqueData = await response.json();

      if (aiCritiqueData.freeQueriesRemaining !== undefined && onUpdateUserApiSettings && userApiSettings) {
        onUpdateUserApiSettings({
          ...userApiSettings,
          freeQueriesUsed: 10 - aiCritiqueData.freeQueriesRemaining,
        });
      }

      const newReport: WeeklyReport = {
        id: `w_${Date.now()}`,
        weekNumber: 30,
        year: 2026,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
        totalTrades: currentMetrics.totalTrades,
        winCount: currentMetrics.winCount,
        lossCount: currentMetrics.lossCount,
        breakevenCount: currentMetrics.breakevenCount,
        winRatePct: currentMetrics.winRatePct,
        totalR: currentMetrics.totalR,
        netPnL: currentMetrics.totalPnL,
        profitFactor: currentMetrics.profitFactor,
        executionAvgScore: currentMetrics.avgExecutionScore,
        followedPlanPct: currentMetrics.followedPlanPct,
        aiCritique: aiCritiqueData,
      };

      onSaveReport(newReport);
      setActiveReport(newReport);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Ett fel uppstod vid genereringen av veckorapporten.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-[1920px] mx-auto p-3 sm:p-6 lg:p-8 space-y-6">
      {/* Title & Generate CTA */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">Veckostatistik & Konstruktiv AI-Kritik</h2>
            <p className="text-xs text-slate-400">
              Få en djupgående utvärdering av din handel för veckan, identifiera vad som gav avkastning och få konkreta läxor inför nästa vecka.
            </p>
          </div>
        </div>

        <button
          onClick={handleGenerateWeeklyReport}
          disabled={isLoading}
          className="px-5 py-3 bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-600/20 transition flex items-center justify-center space-x-2 whitespace-nowrap"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>AI Sammanställer Veckokritik...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generera Ny AI Veckorapport</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-red-950/80 border border-red-800 text-red-200 rounded-xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
          {onOpenSettings && (errorMsg.includes('Provfrågor') || errorMsg.includes('API-nyckel')) && (
            <button
              onClick={onOpenSettings}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition text-xs shrink-0 flex items-center gap-1.5 shadow"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Öppna Inställningar</span>
            </button>
          )}
        </div>
      )}

      {/* Report View */}
      {activeReport ? (
        <div className="space-y-6">
          {/* Week Overview Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Totalt Trades</span>
              <div className="text-xl font-black text-white mt-1">{activeReport.totalTrades}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Win Rate</span>
              <div className="text-xl font-black text-emerald-400 mt-1">{activeReport.winRatePct}%</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Totalt R</span>
              <div className="text-xl font-black text-emerald-400 mt-1">+{activeReport.totalR}R</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Net PnL</span>
              <div className="text-xl font-black text-emerald-400 mt-1">${activeReport.netPnL.toLocaleString()}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Profit Factor</span>
              <div className="text-xl font-black text-cyan-400 mt-1">{activeReport.profitFactor}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Exekvering</span>
              <div className="text-xl font-black text-amber-400 mt-1">{activeReport.executionAvgScore}/10</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Följde Plan</span>
              <div className="text-xl font-black text-cyan-300 mt-1">{activeReport.followedPlanPct}%</div>
            </div>
          </div>

          {/* AI Constructive Critique Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
            <div className="border-b border-slate-800 pb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                Konstruktiv AI-Kritik & Prestandaanalys (Vecka {activeReport.weekNumber})
              </h3>
              <span className="text-xs text-slate-400 font-mono">{activeReport.startDate} — {activeReport.endDate}</span>
            </div>

            {/* AI Summary Statement */}
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 text-xs text-slate-200 leading-relaxed font-medium">
              {activeReport.aiCritique?.summary}
            </div>

            {/* Strengths & Weaknesses Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Strengths */}
              <div className="bg-emerald-950/30 border border-emerald-800/60 rounded-xl p-4">
                <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Veckans Styrkor & Framsteg
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {activeReport.aiCritique?.strengths.map((str, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Weaknesses */}
              <div className="bg-red-950/30 border border-red-800/60 rounded-xl p-4">
                <h4 className="text-xs font-bold text-red-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  Disciplinläckor & Förbättringsområden
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {activeReport.aiCritique?.weaknesses.map((wk, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-red-400 font-bold">•</span>
                      <span>{wk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action Items for Next Week */}
            <div className="bg-cyan-950/30 border border-cyan-800/60 rounded-xl p-5">
              <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-cyan-400" />
                Konkreta Fokusläxor Inför Nästa Vecka
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeReport.aiCritique?.actionItemsForNextWeek.map((item, idx) => (
                  <div key={idx} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 flex items-start gap-2">
                    <span className="px-2 py-0.5 bg-cyan-600 text-white font-extrabold rounded text-[10px]">{idx + 1}</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Final Discipline Verdict */}
            <div className="bg-slate-800/80 border border-amber-500/40 rounded-xl p-4 flex items-center space-x-3">
              <ShieldCheck className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider block">Slutgiltigt Omdöme:</span>
                <p className="text-xs text-slate-200 mt-0.5 font-medium">{activeReport.aiCritique?.disciplineVerdict}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-xs">
          Ingen veckorapport genererad ännu. Klicka på knappen "Generera Ny AI Veckorapport" ovan!
        </div>
      )}
    </div>
  );
};
