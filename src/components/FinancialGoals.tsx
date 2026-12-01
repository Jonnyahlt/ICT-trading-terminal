import React, { useState } from 'react';
import { RiskSettings, GoalMilestone, Trade, TradingAccount } from '../types';
import { calculatePositionSize } from '../utils/ictUtils';
import { Target, TrendingUp, Calculator, ShieldCheck, Plus, CheckCircle, Trophy, Sparkles, DollarSign, ArrowUpRight, Award } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { BadgeSystem } from './BadgeSystem';

interface FinancialGoalsProps {
  riskSettings: RiskSettings;
  onUpdateRiskSettings: (settings: RiskSettings) => void;
  goals: GoalMilestone[];
  onAddGoal: (goal: GoalMilestone) => void;
  onToggleGoalAchieved: (id: string) => void;
  trades: Trade[];
  accounts?: TradingAccount[];
  activeAccountId?: string;
  language?: 'sv' | 'en';
}

export const FinancialGoals: React.FC<FinancialGoalsProps> = ({
  riskSettings,
  onUpdateRiskSettings,
  goals,
  onAddGoal,
  onToggleGoalAchieved,
  trades,
  accounts = [],
  activeAccountId = '',
  language = 'sv',
}) => {
  const [activeTab, setActiveTab] = useState<'GOALS' | 'BADGES'>('GOALS');
  // Calculator state
  const [calcRiskPct, setCalcRiskPct] = useState(riskSettings.maxRiskPerTradePct);
  const [calcEntryPrice, setCalcEntryPrice] = useState(20450);
  const [calcStopLossPrice, setCalcStopLossPrice] = useState(20430);

  // New goal state
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalAmount, setGoalAmount] = useState(60000);
  const [goalDate, setGoalDate] = useState('2026-12-31');

  // Compound Simulator state
  const [simRiskPct, setSimRiskPct] = useState(1.0);
  const [simWinRate, setSimWinRate] = useState(65);
  const [simAvgRR, setSimAvgRR] = useState(2.5);
  const [simTradeCount, setSimTradeCount] = useState(30);

  const posSizeResult = calculatePositionSize(
    riskSettings.accountBalance,
    calcRiskPct,
    calcEntryPrice,
    calcStopLossPrice
  );

  // Generate Equity Curve from trade history
  let runningBalance = 50000;
  const equityCurveData = [
    { trade: 'Start', balance: 50000, target: 50000 },
    ...trades
      .slice()
      .reverse()
      .map((t, idx) => {
        runningBalance += t.pnlDollar || 0;
        return {
          trade: `T${idx + 1}`,
          balance: runningBalance,
          target: 50000 + (idx + 1) * 450,
        };
      }),
  ];

  // Compound Simulation Calculation
  const runSimulation = () => {
    let simBal = riskSettings.accountBalance;
    const points = [{ trade: 0, balance: simBal }];
    const winTradesCount = Math.round(simTradeCount * (simWinRate / 100));

    for (let i = 1; i <= simTradeCount; i++) {
      const isWin = i <= winTradesCount;
      const riskAmount = simBal * (simRiskPct / 100);
      if (isWin) {
        simBal += riskAmount * simAvgRR;
      } else {
        simBal -= riskAmount;
      }
      points.push({ trade: i, balance: Math.round(simBal) });
    }
    return { finalBalance: Math.round(simBal), gainPct: Math.round(((simBal - riskSettings.accountBalance) / riskSettings.accountBalance) * 100) };
  };

  const simResult = runSimulation();

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle) return;

    const newGoal: GoalMilestone = {
      id: `g_${Date.now()}`,
      title: goalTitle,
      targetAmount: goalAmount,
      currentAmount: riskSettings.accountBalance,
      targetDate: goalDate,
      isAchieved: riskSettings.accountBalance >= goalAmount,
    };

    onAddGoal(newGoal);
    setIsGoalModalOpen(false);
    setGoalTitle('');
  };

  return (
    <div className="max-w-[1920px] min-[2800px]:max-w-[2400px] mx-auto p-3 sm:p-6 lg:p-8 space-y-6">
      {/* Sub-Tab Navigation Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab('GOALS')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center space-x-2 ${
              activeTab === 'GOALS'
                ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Mål & Riskoptimering</span>
          </button>
          <button
            onClick={() => setActiveTab('BADGES')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center space-x-2 ${
              activeTab === 'BADGES'
                ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Badges, Mål & Studietid (100h, 500h)</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl text-xs">
          <span className="text-slate-400">Aktivt Saldo:</span>
          <span className="font-mono font-bold text-emerald-400">${riskSettings.accountBalance.toLocaleString()}</span>
        </div>
      </div>

      {activeTab === 'BADGES' ? (
        <BadgeSystem
          trades={trades}
          accounts={accounts}
          activeAccountId={activeAccountId}
          language={language}
        />
      ) : (
        <>
          {/* Title */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">Finansiella Mål & Avkastningsoptimering</h2>
            <p className="text-xs text-slate-400">
              Följ din kapitalutveckling (Equity Curve), sätt upp milstolpar och simulera optimal positionsstorlek för säker långsiktig tillväxt.
            </p>
          </div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700 px-4 py-2.5 rounded-xl flex items-center space-x-3">
          <span className="text-xs text-slate-400">Nuvarande Kontosaldo:</span>
          <span className="text-xl font-black text-emerald-400">${riskSettings.accountBalance.toLocaleString()}</span>
        </div>
      </div>

      {/* Equity Curve Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Equity Curve (Kapitalutveckling vs Mål)
          </h3>
          <span className="text-xs text-slate-400">
            Mål: <strong className="text-cyan-400">${riskSettings.targetBalance.toLocaleString()}</strong>
          </span>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={equityCurveData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="trade" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} unit="$" domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                formatter={(val: any) => [`$${val.toLocaleString()}`, 'Saldo']}
              />
              <Line type="monotone" dataKey="balance" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} name="Aktivt Saldo" />
              <Line type="monotone" dataKey="target" stroke="#06b6d4" strokeWidth={2} strokeDasharray="5 5" name="Mål-Kurva" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Financial Goals Milestones & Position Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Goal Milestones List */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Finansiella Milstolpar
            </h3>
            <button
              onClick={() => setIsGoalModalOpen(true)}
              className="px-3 py-1.5 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 text-xs font-semibold rounded-xl transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ny Milstolpe</span>
            </button>
          </div>

          <div className="space-y-3">
            {goals.map((g) => {
              const pctAchieved = Math.min(100, Math.round((riskSettings.accountBalance / g.targetAmount) * 100));
              return (
                <div
                  key={g.id}
                  className={`border rounded-xl p-4 transition ${
                    g.isAchieved
                      ? 'bg-emerald-950/20 border-emerald-800/60'
                      : 'bg-slate-800/50 border-slate-700/80'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-white flex items-center gap-2">
                      <button onClick={() => onToggleGoalAchieved(g.id)}>
                        <CheckCircle className={`w-4 h-4 ${g.isAchieved ? 'text-emerald-400 fill-emerald-950' : 'text-slate-600'}`} />
                      </button>
                      {g.title}
                    </span>
                    <span className="text-xs font-mono font-bold text-cyan-300">${g.targetAmount.toLocaleString()}</span>
                  </div>

                  <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full transition-all duration-500 ${g.isAchieved ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                      style={{ width: `${pctAchieved}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Framsteg: {pctAchieved}%</span>
                    <span>Måldatum: {g.targetDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ICT Position Size Calculator */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Calculator className="w-4 h-4 text-cyan-400" />
            ICT Positionsstorleks-Kalkylator
          </h3>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-400 mb-1">Risk per Trade (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={calcRiskPct}
                  onChange={(e) => setCalcRiskPct(parseFloat(e.target.value) || 1.0)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Entry Pris</label>
                <input
                  type="number"
                  value={calcEntryPrice}
                  onChange={(e) => setCalcEntryPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Stop Loss Pris</label>
                <input
                  type="number"
                  value={calcStopLossPrice}
                  onChange={(e) => setCalcStopLossPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 font-mono"
                />
              </div>
            </div>

            {/* Calculated Output Box */}
            <div className="bg-slate-800/80 border border-cyan-500/30 rounded-xl p-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Max Risk ($)</span>
                <div className="text-lg font-black text-red-400">${posSizeResult.dollarRisk}</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Kontrakt / Lots</span>
                <div className="text-lg font-black text-cyan-300">{posSizeResult.positionSizeContracts}</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">SL Avstånd</span>
                <div className="text-lg font-black text-amber-400">{posSizeResult.stopLossDistance} p</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Avkastningsoptimering & Compounding Simulator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          <h3 className="text-base font-bold text-white">Avkastningsoptimering & Tillväxt-Simulator</h3>
        </div>
        <p className="text-xs text-slate-400">
          Simulera hur din valda risknivå och R:R-kvot bygger ditt konto över nästa {simTradeCount} trades med ränta-på-ränta effekt.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-300 mb-1">Simulerad Risk/Trade %</label>
            <input
              type="number"
              step="0.5"
              value={simRiskPct}
              onChange={(e) => setSimRiskPct(parseFloat(e.target.value) || 1.0)}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 font-bold"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Förväntad Win Rate %</label>
            <input
              type="number"
              value={simWinRate}
              onChange={(e) => setSimWinRate(parseInt(e.target.value) || 50)}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 font-bold"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Genomsnittlig R:R</label>
            <input
              type="number"
              step="0.1"
              value={simAvgRR}
              onChange={(e) => setSimAvgRR(parseFloat(e.target.value) || 2.0)}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 font-bold"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Antal Trades</label>
            <input
              type="number"
              value={simTradeCount}
              onChange={(e) => setSimTradeCount(parseInt(e.target.value) || 30)}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 font-bold"
            />
          </div>
        </div>

        {/* Simulation Output Banner */}
        <div className="bg-gradient-to-r from-slate-800 to-cyan-950 border border-cyan-500/40 rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block">Projekterat Saldo efter {simTradeCount} trades:</span>
            <div className="text-2xl font-black text-emerald-400 mt-1">${simResult.finalBalance.toLocaleString()}</div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block">Projekterad Avkastning:</span>
            <div className="text-2xl font-black text-cyan-300 mt-1">+{simResult.gainPct}%</div>
          </div>
        </div>
      </div>

      {/* CREATE GOAL MODAL */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Skapa Ny Finansiell Milstolpe
            </h3>

            <form onSubmit={handleCreateGoal} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Titel på Målet</label>
                <input
                  type="text"
                  placeholder="t.ex. Passera $75k konto"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Målbelopp ($)</label>
                <input
                  type="number"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(parseFloat(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Måldatum</label>
                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsGoalModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                >
                  Avbryt
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 text-white font-bold rounded-xl shadow-md"
                >
                  Spara Mål
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
