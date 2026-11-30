import React, { useState, useEffect } from 'react';
import { Trade, ICTConcept, KillZoneType, EmotionState, TradeResult, TakeProfitLevel, TradingAccount, DisciplineSettings } from '../types';
import { ICT_KILL_ZONES, formatNyWindow, killZoneAt, killZoneLabel, isValidKillZone, localDateString } from '../utils/ictUtils';
import { calculateTradeMetrics } from '../utils/ictUtils';
import { Plus, Search, Filter, BookOpen, Trash2, Calendar, DollarSign, CheckCircle2, XCircle, AlertCircle, Award, Frown, Smile, Layers, Wallet, Target, ShieldAlert, Zap, Sparkles, Pencil } from 'lucide-react';

// AI prices come as text like "27,150.25 - 27,160" or "ca 7 350". Take the first number.
const parsePrice = (text: string): number => {
  const m = String(text).replace(/(\d)[\s,](?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
};

interface TradeJournalProps {
  trades: Trade[];
  onAddTrade: (trade: Trade) => void;
  onUpdateTrade?: (trade: Trade) => void;
  onDeleteTrade: (id: string) => void;
  preFilledData?: any;
  accounts?: TradingAccount[];
  activeAccountId?: string;
  disciplineSettings?: DisciplineSettings;
  onTriggerMindsetCheck?: (reason?: 'CHART_ANALYSIS' | 'INACTIVITY' | 'LOSS_COOL_DOWN' | 'MANUAL' | 'PRE_TRADE') => void;
  onOpenAutoImport?: () => void;
  /** Removes the example trades shown in guest mode. */
  onClearDemoTrades?: () => void;
  /** Planned risk per trade in $ (account × risk %), used to estimate PnL from R when no exact $ is entered. */
  riskPerTradeDollar?: number;
}

export const TradeJournal: React.FC<TradeJournalProps> = ({
  trades,
  onAddTrade,
  onUpdateTrade,
  onDeleteTrade,
  preFilledData,
  accounts = [],
  activeAccountId,
  disciplineSettings,
  onTriggerMindsetCheck,
  onOpenAutoImport,
  onClearDemoTrades,
  riskPerTradeDollar,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(!!preFilledData);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [debriefTrade, setDebriefTrade] = useState<Trade | null>(null);
  // Filters
  const [filterAccountId, setFilterAccountId] = useState<string>(activeAccountId || 'ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterResult, setFilterResult] = useState<string>('ALL');
  const [filterKillzone, setFilterKillzone] = useState<string>('ALL');

  // Form State
  const [selectedAccountId, setSelectedAccountId] = useState<string>(activeAccountId || (accounts[0]?.id || ''));

  React.useEffect(() => {
    if (activeAccountId) {
      setFilterAccountId(activeAccountId);
      setSelectedAccountId(activeAccountId);
    }
  }, [activeAccountId]);

  const [tradeDate, setTradeDate] = useState<string>(localDateString());
  const [tradeTime, setTradeTime] = useState<string>(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [customPnlDollar, setCustomPnlDollar] = useState<string>('');
  const [symbol, setSymbol] = useState(preFilledData?.symbol || 'NQ (Nasdaq)');
  const [type, setType] = useState<'LONG' | 'SHORT'>(preFilledData?.suggestedTrade?.type || 'LONG');
  const [entryPrice, setEntryPrice] = useState(preFilledData?.suggestedTrade?.entryRange ? parsePrice(preFilledData.suggestedTrade.entryRange) || 20450 : 20450);
  const [stopLoss, setStopLoss] = useState(preFilledData?.suggestedTrade?.stopLoss ? parsePrice(preFilledData.suggestedTrade.stopLoss) || 20430 : 20430);
  const [takeProfit, setTakeProfit] = useState(preFilledData?.suggestedTrade?.takeProfit ? parsePrice(preFilledData.suggestedTrade.takeProfit) || 20500 : 20500);

  // Multiple Take Profits state
  const [takeProfitList, setTakeProfitList] = useState<TakeProfitLevel[]>([
    {
      id: 'tp_1',
      price: preFilledData?.suggestedTrade?.takeProfit ? parsePrice(preFilledData.suggestedTrade.takeProfit) || 20500 : 20500,
      percentage: 50,
      label: 'TP1 (Liquidity Sweep)',
    },
    {
      id: 'tp_2',
      price: preFilledData?.suggestedTrade?.takeProfit ? (parsePrice(preFilledData.suggestedTrade.takeProfit) || 20500) + 50 : 20550,
      percentage: 50,
      label: 'TP2 (HTF Target)',
    },
  ]);

  const [exitPrice, setExitPrice] = useState<number>(20500);
  const [result, setResult] = useState<TradeResult>('WIN');
  const [selectedConcepts, setSelectedConcepts] = useState<ICTConcept[]>([
    'Fair Value Gap (FVG)',
    'Silver Bullet',
  ]);
  const [killZone, setKillZone] = useState<KillZoneType>(() => killZoneAt(localDateString(), new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })));
  // Kill zone follows the trade's date/time until the user picks one by hand.
  const [killZoneManual, setKillZoneManual] = useState(false);
  useEffect(() => {
    if (!killZoneManual) setKillZone(killZoneAt(tradeDate, tradeTime));
  }, [tradeDate, tradeTime, killZoneManual]);
  const [timeframe, setTimeframe] = useState('5m');
  const [emotion, setEmotion] = useState<EmotionState>('Lugn & Disciplinerad');
  const [executionScore, setExecutionScore] = useState<number>(9);
  const [followedPlan, setFollowedPlan] = useState<boolean>(true);
  const [notes, setNotes] = useState('');
  const [lessons, setLessons] = useState('');

  const handleOpenNewModal = () => {
    setEditingTrade(null);
    setTradeDate(localDateString());
    setTradeTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    setCustomPnlDollar('');
    setSymbol('NQ (Nasdaq)');
    setType('LONG');
    setEntryPrice(20450);
    setStopLoss(20430);
    setExitPrice(20500);
    setTakeProfit(20500);
    setTakeProfitList([
      { id: 'tp_1', price: 20500, percentage: 50, label: 'TP1 (Liquidity Sweep)' },
      { id: 'tp_2', price: 20550, percentage: 50, label: 'TP2 (HTF Target)' },
    ]);
    setResult('WIN');
    setSelectedConcepts(['Fair Value Gap (FVG)', 'Silver Bullet']);
    setKillZoneManual(false);
    setTimeframe('5m');
    setEmotion('Lugn & Disciplinerad');
    setExecutionScore(9);
    setFollowedPlan(true);
    setNotes('');
    setLessons('');
    setSelectedAccountId(activeAccountId || accounts[0]?.id || '');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (t: Trade) => {
    setEditingTrade(t);
    setTradeDate(t.date || localDateString());
    setTradeTime(t.time || '12:00');
    setCustomPnlDollar(t.pnlDollar !== undefined ? String(t.pnlDollar) : '');
    setSymbol(t.symbol);
    setType(t.type);
    setEntryPrice(t.entryPrice);
    setStopLoss(t.stopLoss);
    setExitPrice(t.exitPrice !== undefined ? t.exitPrice : t.entryPrice);
    setTakeProfit(t.takeProfit);
    setTakeProfitList(t.takeProfits && t.takeProfits.length > 0 ? t.takeProfits : [
      { id: 'tp_1', price: t.takeProfit, percentage: 100, label: 'TP1' }
    ]);
    setResult(t.result);
    setSelectedConcepts(t.ictConcepts || []);
    setKillZone(isValidKillZone(t.killZone) ? t.killZone : killZoneAt(t.date, t.time));
    setKillZoneManual(true);
    setTimeframe(t.timeframe || '5m');
    setEmotion(t.emotion || 'Lugn & Disciplinerad');
    setExecutionScore(t.executionScore || 10);
    setFollowedPlan(t.followedPlan !== false);
    setNotes(t.notes || '');
    setLessons(t.lessons || '');
    setSelectedAccountId(t.accountId || activeAccountId || accounts[0]?.id || '');
    setIsModalOpen(true);
  };

  const allICTConcepts: ICTConcept[] = [
    'Fair Value Gap (FVG)',
    'Order Block (OB)',
    'Liquidity Sweep (BSL/SSL)',
    'Market Structure Shift (MSS)',
    'Silver Bullet',
    'Optimal Trade Entry (OTE)',
    'Breaker Block',
    'Inversion FVG',
    'Power of 3 (AMD)',
    'Turtle Soup',
    'SMT Divergence',
    'Judas Swing',
    'Unicorn',
    '2022-modellen',
    'Balanced Price Range (BPR)',
  ];

  const handleAddTpLevel = () => {
    const nextIdx = takeProfitList.length + 1;
    const lastTp = takeProfitList[takeProfitList.length - 1];
    const newPrice = lastTp ? (type === 'LONG' ? lastTp.price + 30 : lastTp.price - 30) : 20600;

    setTakeProfitList([
      ...takeProfitList,
      {
        id: `tp_${Date.now()}`,
        price: newPrice,
        percentage: 25,
        label: `TP${nextIdx}`,
      },
    ]);
  };

  const handleRemoveTpLevel = (id: string) => {
    if (takeProfitList.length <= 1) return;
    setTakeProfitList(takeProfitList.filter((tp) => tp.id !== id));
  };

  const handleUpdateTpLevel = (id: string, field: keyof TakeProfitLevel, value: any) => {
    setTakeProfitList(
      takeProfitList.map((tp) => (tp.id === id ? { ...tp, [field]: value } : tp))
    );
  };

  const toggleConcept = (c: ICTConcept) => {
    if (selectedConcepts.includes(c)) {
      setSelectedConcepts(selectedConcepts.filter((item) => item !== c));
    } else {
      setSelectedConcepts([...selectedConcepts, c]);
    }
  };

  const handleSaveTrade = (e: React.FormEvent) => {
    e.preventDefault();

    // Calculate R multiple and PnL
    const riskAmount = Math.abs(entryPrice - stopLoss);
    const rewardAmount = Math.abs(exitPrice - entryPrice);
    let rMultiple = riskAmount > 0 ? rewardAmount / riskAmount : 0;
    if (result === 'LOSS') rMultiple = -1.0;
    if (result === 'BREAKEVEN') rMultiple = 0;

    // Estimated $ PnL = R × planned risk per trade (from the user's risk settings).
    // Enter the exact $ amount from the broker for real numbers.
    const riskPerR = riskPerTradeDollar && riskPerTradeDollar > 0 ? riskPerTradeDollar : 0;
    const calculatedPnl = Math.round(rMultiple * riskPerR * 100) / 100;

    let finalPnl = result === 'OPEN' ? 0 : calculatedPnl;
    if (customPnlDollar !== '' && !isNaN(parseFloat(customPnlDollar))) {
      finalPnl = parseFloat(customPnlDollar);
    }

    const primaryTp = takeProfitList[0]?.price || takeProfit;

    if (editingTrade) {
      const updatedTrade: Trade = {
        ...editingTrade,
        date: tradeDate,
        time: tradeTime,
        symbol,
        type,
        entryPrice,
        stopLoss,
        takeProfit: primaryTp,
        takeProfits: takeProfitList,
        exitPrice: result === 'OPEN' ? undefined : exitPrice,
        timeframe,
        ictConcepts: selectedConcepts,
        killZone,
        pnlDollar: finalPnl,
        rMultiple: result === 'OPEN' ? 0 : Math.round(rMultiple * 100) / 100,
        result,
        emotion,
        executionScore,
        followedPlan,
        accountId: selectedAccountId,
        notes,
        lessons,
      };

      if (onUpdateTrade) {
        onUpdateTrade(updatedTrade);
      } else {
        onAddTrade(updatedTrade);
      }
    } else {
      const newTrade: Trade = {
        id: `t_${Date.now()}`,
        date: tradeDate,
        time: tradeTime,
        symbol,
        type,
        entryPrice,
        stopLoss,
        takeProfit: primaryTp,
        takeProfits: takeProfitList,
        exitPrice: result === 'OPEN' ? undefined : exitPrice,
        timeframe,
        ictConcepts: selectedConcepts,
        killZone,
        pnlDollar: finalPnl,
        rMultiple: result === 'OPEN' ? 0 : Math.round(rMultiple * 100) / 100,
        result,
        emotion,
        executionScore,
        followedPlan,
        accountId: selectedAccountId,
        notes,
        lessons,
      };

      onAddTrade(newTrade);
    }

    setIsModalOpen(false);
    setEditingTrade(null);

    if (result === 'LOSS' && disciplineSettings?.triggerAfterLoss && onTriggerMindsetCheck) {
      onTriggerMindsetCheck('LOSS_COOL_DOWN');
    }
  };

  // Filtered trades list
  const filteredTrades = trades.filter((t) => {
    const matchesAccount =
      filterAccountId === 'ALL' ||
      t.accountId === filterAccountId ||
      (!t.accountId && (filterAccountId === 'acc_main' || filterAccountId === accounts[0]?.id));

    const matchesSearch =
      t.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.ictConcepts.some((c) => c.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesResult = filterResult === 'ALL' || t.result === filterResult;
    const matchesKillzone = filterKillzone === 'ALL' || t.killZone === filterKillzone;

    return matchesAccount && matchesSearch && matchesResult && matchesKillzone;
  });

  const metrics = calculateTradeMetrics(filteredTrades);

  const selectedAccObj = accounts.find((a) => a.id === filterAccountId);

  const demoCount = trades.filter((t) => t.isDemo).length;

  return (
    <div className="max-w-[1920px] mx-auto p-3 sm:p-6 lg:p-8 space-y-6">
      {demoCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-950/40 border border-amber-700/60 rounded-2xl px-5 py-3 text-xs text-amber-200">
          <span>
            <strong>{demoCount} exempeltrades</strong> visas så att du kan se hur journalen fungerar. De räknas inte i mentorns statistik eller riskkontroll.
          </span>
          {onClearDemoTrades && (
            <button
              type="button"
              onClick={onClearDemoTrades}
              className="px-3 py-1.5 rounded-lg border border-amber-600/70 hover:bg-amber-900/50 font-bold shrink-0"
            >
              Ta bort exempeltrades
            </button>
          )}
        </div>
      )}
      {/* Active Account Filter Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-2xl px-5 py-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-950 text-cyan-400 rounded-xl border border-cyan-800">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              Aktiv Konto-filtrering
            </div>
            <div className="text-base font-extrabold text-white flex items-center gap-2">
              <span>{filterAccountId === 'ALL' ? '🌐 Alla Konton (Total Översikt)' : selectedAccObj?.name || 'Valt Konto'}</span>
              {selectedAccObj && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono font-bold">
                  {selectedAccObj.currency}{selectedAccObj.balance.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-400 font-medium bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700/60 self-start sm:self-auto">
          Visar <strong className="text-cyan-400 font-bold">{filteredTrades.length}</strong> av totalt {trades.length} trades
        </div>
      </div>

      {/* Top Metrics Cards Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Totalt Trades</span>
          <div className="text-2xl font-black text-white mt-1">{metrics.totalTrades}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Win Rate</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">{metrics.winRatePct}%</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Totalt R</span>
          <div className={`text-2xl font-black mt-1 ${metrics.totalR >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {metrics.totalR > 0 ? `+${metrics.totalR}` : metrics.totalR} R
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Net PnL ($)</span>
          <div className={`text-2xl font-black mt-1 ${metrics.totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            ${metrics.totalPnL.toLocaleString()}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Profit Factor</span>
          <div className="text-2xl font-black text-cyan-400 mt-1">{metrics.profitFactor}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Exekverings-Disciplin</span>
          <div className="text-2xl font-black text-amber-400 mt-1">{metrics.avgExecutionScore}/10</div>
        </div>
      </div>

      {/* Main Journal Controls Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Sök symbol, FVG, anteckning..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5">
            <Wallet className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <select
              value={filterAccountId}
              onChange={(e) => setFilterAccountId(e.target.value)}
              className="bg-transparent text-slate-200 font-bold text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900 text-slate-200">
                🌐 Alla Konton (Total Översikt)
              </option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id} className="bg-slate-900 text-slate-200">
                  💼 {acc.name} ({acc.currency}{acc.balance.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <select
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">Alla Resultat</option>
            <option value="WIN">Enbart Vinster</option>
            <option value="LOSS">Enbart Förluster</option>
            <option value="BREAKEVEN">Breakeven</option>
          </select>

          <select
            value={filterKillzone}
            onChange={(e) => setFilterKillzone(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">Alla Kill Zones</option>
            {ICT_KILL_ZONES.map((k) => (
              <option key={k.zone} value={k.zone}>
                {k.name} Kill Zone
              </option>
            ))}
            <option value="Outside Kill Zone">Utanför Kill Zone</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {onOpenAutoImport && (
            <button
              onClick={onOpenAutoImport}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-emerald-200 animate-pulse" />
              <span>⚡ Auto-Import (Skärmdump AI)</span>
            </button>
          )}

          <button
            onClick={handleOpenNewModal}
            className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-600/20 transition flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Logga ny Trade</span>
          </button>
        </div>
      </div>

      {/* Trades Table List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-800/80 text-slate-400 border-b border-slate-700 font-semibold uppercase tracking-wider">
                <th className="p-3">Datum & Tid</th>
                <th className="p-3">Symbol / Typ</th>
                <th className="p-3">ICT Setups</th>
                <th className="p-3">Kill Zone</th>
                <th className="p-3">Entry / Exit</th>
                <th className="p-3">Resultat (R)</th>
                <th className="p-3">Känsla</th>
                <th className="p-3">Exekvering</th>
                <th className="p-3 text-right">Åtgärd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    Inga trades matchar dina sökfilter. Logga en ny trade ovan!
                  </td>
                </tr>
              ) : (
                filteredTrades.map((t) => {
                  const tradeAcc = accounts.find((a) => a.id === t.accountId);
                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3">
                        <div className="font-semibold text-slate-200">{t.date}</div>
                        <div className="text-[10px] text-slate-500">{t.time} ({t.timeframe})</div>
                      </td>

                      <td className="p-3">
                        <div className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                          <span>{t.symbol}</span>
                          {tradeAcc && (
                            <span className="text-[9px] px-1.5 py-0.5 font-bold bg-slate-800 text-cyan-300 rounded border border-slate-700">
                              {tradeAcc.name}
                            </span>
                          )}
                        </div>
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[10px] font-bold rounded mt-0.5 ${
                            t.type === 'LONG' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-red-950 text-red-400 border border-red-800'
                          }`}
                        >
                          {t.type}
                        </span>
                      </td>

                    <td className="p-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {t.ictConcepts.map((concept, idx) => (
                          <span
                            key={idx}
                            className="bg-cyan-950 text-cyan-300 text-[10px] px-2 py-0.5 rounded border border-cyan-800 font-medium"
                          >
                            {concept}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="p-3">
                      <span
                        className={`text-[10px] font-medium px-2 py-1 rounded-md ${
                          t.killZone === 'Outside Kill Zone'
                            ? 'bg-red-950/80 text-red-300 border border-red-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {killZoneLabel(t.killZone)}
                      </span>
                    </td>

                    <td className="p-3 font-mono">
                      <div className="font-bold text-white">{t.entryPrice}</div>
                      <div className="text-[10px] text-slate-400">SL: {t.stopLoss}</div>
                      {t.takeProfits && t.takeProfits.length > 0 ? (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {t.takeProfits.map((tp, i) => (
                            <span
                              key={i}
                              className="bg-emerald-950/80 text-emerald-300 border border-emerald-800 text-[9px] px-1.5 py-0.5 rounded font-bold"
                            >
                              {tp.label || `TP${i + 1}`}: {tp.price} ({tp.percentage}%)
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[10px] text-emerald-400">TP: {t.takeProfit}</div>
                      )}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center space-x-1">
                        <span
                          className={`font-black text-sm ${
                            t.result === 'WIN'
                              ? 'text-emerald-400'
                              : t.result === 'LOSS'
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {t.result === 'WIN' ? `+${t.rMultiple}R` : t.result === 'LOSS' ? '-1.0R' : '0.0R'}
                        </span>
                        {t.pnlDollar !== undefined && (
                          <span className="text-[10px] text-slate-500">(${t.pnlDollar})</span>
                        )}
                      </div>
                    </td>

                    <td className="p-3">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                          t.emotion === 'Lugn & Disciplinerad'
                            ? 'bg-emerald-950 text-emerald-300'
                            : t.emotion === 'FOMO / Stress' || t.emotion === 'Hämnd-trade (Revenge)'
                            ? 'bg-red-950 text-red-300 font-bold'
                            : 'bg-amber-950 text-amber-300'
                        }`}
                      >
                        {t.emotion}
                      </span>
                    </td>

                    <td className="p-3">
                      <div className="flex items-center space-x-1">
                        <span className="font-bold text-amber-400">{t.executionScore}/10</span>
                        {t.followedPlan ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" title="Följde planen" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-400" title="Bröt planen" />
                        )}
                      </div>
                    </td>

                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleOpenEditModal(t)}
                          className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded-lg transition"
                          title="Redigera trade"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDebriefTrade(t)}
                          className="px-2 py-1 bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-300 border border-cyan-700/80 rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                          title="Generera ICT AI Post-Mortem Debrief"
                        >
                          <Sparkles className="w-3 h-3 text-cyan-400" />
                          <span>AI Debrief</span>
                        </button>
                        <button
                          onClick={() => onDeleteTrade(t.id)}
                          className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                          title="Radera trade"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT TRADE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative space-y-4 my-8">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-400" />
              {editingTrade ? 'Redigera Trade Post' : 'Logga ICT Trade & Utvärdering'}
            </h3>

            <form onSubmit={handleSaveTrade} className="space-y-4 text-xs">
              {/* Account Selection if multiple accounts exist */}
              {accounts.length > 0 && (
                <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/80 flex items-center justify-between">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-emerald-400" />
                    Koppla till Konto:
                  </span>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-emerald-300 font-bold rounded-xl px-3 py-1.5 focus:border-cyan-500 focus:outline-none"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.currency}{acc.balance.toLocaleString()}) {acc.isBust ? '💥 BUST' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date, Time & PnL override */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-800/40 p-3 rounded-xl border border-slate-700/60">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" /> Datum
                  </label>
                  <input
                    type="date"
                    value={tradeDate}
                    onChange={(e) => setTradeDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2 font-mono text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold flex items-center gap-1">
                    Tid (svensk tid)
                  </label>
                  <input
                    type="text"
                    value={tradeTime}
                    onChange={(e) => setTradeTime(e.target.value)}
                    placeholder="15:35"
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2 font-mono text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400" /> PnL i Dollar ($)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder={riskPerTradeDollar ? `Tomt = R × ${Math.round(riskPerTradeDollar)} $ (din risk)` : 'Exakt belopp från mäklaren'}
                    value={customPnlDollar}
                    onChange={(e) => setCustomPnlDollar(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-emerald-300 font-bold font-mono rounded-xl p-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Symbol</label>
                  <input
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Riktning</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'LONG' | 'SHORT')}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  >
                    <option value="LONG">LONG (Köp)</option>
                    <option value="SHORT">SHORT (Sälj)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Timeframe</label>
                  <input
                    type="text"
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Resultat</label>
                  <select
                    value={result}
                    onChange={(e) => setResult(e.target.value as TradeResult)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  >
                    <option value="WIN">VINST (Win)</option>
                    <option value="LOSS">FÖR LUST (Loss)</option>
                    <option value="BREAKEVEN">Breakeven</option>
                  </select>
                </div>
              </div>

              {/* Price levels */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Entry Pris</label>
                  <input
                    type="number"
                    step="any"
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(parseFloat(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Stop Loss</label>
                  <input
                    type="number"
                    step="any"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(parseFloat(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Exit Pris (Faktisk)</label>
                  <input
                    type="number"
                    step="any"
                    value={exitPrice}
                    onChange={(e) => setExitPrice(parseFloat(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  />
                </div>
              </div>

              {/* MULTIPLE TAKE PROFIT LEVELS SECTION */}
              <div className="bg-slate-800/50 p-3.5 rounded-2xl border border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-200 font-bold flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-emerald-400" />
                    Take Profit Nivåer (Delvinster / Skalning)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddTpLevel}
                    className="px-2.5 py-1 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/50 rounded-lg text-[11px] font-bold transition flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Addera TP-Nivå</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {takeProfitList.map((tp, index) => (
                    <div key={tp.id} className="grid grid-cols-12 gap-2 items-center bg-slate-900/80 p-2 rounded-xl border border-slate-700/80">
                      <div className="col-span-3">
                        <label className="text-[10px] text-slate-400 font-medium block mb-0.5">Namn/Etikett</label>
                        <input
                          type="text"
                          value={tp.label || ''}
                          onChange={(e) => handleUpdateTpLevel(tp.id, 'label', e.target.value)}
                          placeholder={`TP${index + 1}`}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-1.5 font-bold"
                        />
                      </div>

                      <div className="col-span-4">
                        <label className="text-[10px] text-slate-400 font-medium block mb-0.5">Prisnivå</label>
                        <input
                          type="number"
                          step="any"
                          value={tp.price}
                          onChange={(e) => handleUpdateTpLevel(tp.id, 'price', parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-800 border border-slate-700 text-emerald-400 font-mono font-bold rounded-lg p-1.5"
                          required
                        />
                      </div>

                      <div className="col-span-3">
                        <label className="text-[10px] text-slate-400 font-medium block mb-0.5">Volym %</label>
                        <div className="flex items-center space-x-1">
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={tp.percentage}
                            onChange={(e) => handleUpdateTpLevel(tp.id, 'percentage', parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-800 border border-slate-700 text-cyan-300 font-mono font-bold rounded-lg p-1.5 text-center"
                          />
                          <span className="text-slate-400 font-bold">%</span>
                        </div>
                      </div>

                      <div className="col-span-2 flex justify-end pt-3">
                        {takeProfitList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTpLevel(tp.id)}
                            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ICT Concepts Selection */}
              <div>
                <label className="block text-slate-300 mb-2 font-semibold">Involverade ICT-Koncept</label>
                <div className="flex flex-wrap gap-1.5">
                  {allICTConcepts.map((c) => {
                    const isSelected = selectedConcepts.includes(c);
                    return (
                      <button
                        type="button"
                        key={c}
                        onClick={() => toggleConcept(c)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] transition ${
                          isSelected
                            ? 'bg-cyan-600/30 text-cyan-300 border-cyan-500 font-bold'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kill Zone & Emotion */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Kill Zone</label>
                  <select
                    value={killZone}
                    onChange={(e) => {
                      setKillZone(e.target.value as KillZoneType);
                      setKillZoneManual(true);
                    }}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  >
                    {ICT_KILL_ZONES.map((k) => (
                      <option key={k.zone} value={k.zone}>
                        {k.name} Kill Zone ({formatNyWindow(k)})
                      </option>
                    ))}
                    <option value="Outside Kill Zone">Utanför Kill Zone</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Känsla / Sinnstämning vid Entry</label>
                  <select
                    value={emotion}
                    onChange={(e) => setEmotion(e.target.value as EmotionState)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                  >
                    <option value="Lugn & Disciplinerad">Lugn & Disciplinerad 🟢</option>
                    <option value="FOMO / Stress">FOMO / Stress 🔴</option>
                    <option value="Hämnd-trade (Revenge)">Hämnd-trade (Revenge) 🚨</option>
                    <option value="Tveksam / Rädd">Tveksam / Rädd 🟡</option>
                    <option value="Övermodig / Girig">Övermodig / Girig 🟠</option>
                  </select>
                </div>
              </div>

              {/* Execution Score & Plan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-800/40 p-3 rounded-xl border border-slate-700">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">
                    Exekveringspoäng: <span className="text-amber-400 font-bold">{executionScore}/10</span>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={executionScore}
                    onChange={(e) => setExecutionScore(parseInt(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-4">
                  <input
                    type="checkbox"
                    id="followedPlanCb"
                    checked={followedPlan}
                    onChange={(e) => setFollowedPlan(e.target.checked)}
                    className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                  />
                  <label htmlFor="followedPlanCb" className="text-slate-200 font-medium cursor-pointer">
                    Jag följde min handelsplan 100%
                  </label>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Anteckningar & Lärdomar</label>
                <textarea
                  rows={2}
                  placeholder="Vad fungerade bra? Vad behöver förbättras?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                >
                  Avbryt
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-600/20"
                >
                  Spara Trade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI DEBRIEF MODAL */}
      {debriefTrade && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-cyan-950 text-cyan-400 rounded-xl border border-cyan-800">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">ICT AI Trade Post-Mortem Debrief</h3>
                  <p className="text-xs text-slate-400">
                    {debriefTrade.symbol} • {debriefTrade.type} • {debriefTrade.date} {debriefTrade.time}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDebriefTrade(null)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Trade Snapshot Summary */}
            <div className="grid grid-cols-4 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 text-center text-xs">
              <div>
                <span className="text-slate-500 block text-[10px]">Resultat</span>
                <span className={`font-black ${debriefTrade.result === 'WIN' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {debriefTrade.result} ({debriefTrade.rMultiple}R)
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Session</span>
                <span className="font-semibold text-slate-200 text-[11px] truncate block">{killZoneLabel(debriefTrade.killZone)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Känsla</span>
                <span className="font-semibold text-amber-300 text-[11px] truncate block">{debriefTrade.emotion}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Exekvering</span>
                <span className="font-bold text-cyan-400 text-[11px]">{debriefTrade.executionScore}/10</span>
              </div>
            </div>

            {/* Structured AI Analysis */}
            <div className="space-y-3 text-xs text-slate-300 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
              <div className="space-y-1">
                <h4 className="font-bold text-cyan-300 flex items-center gap-1.5 text-xs">
                  <Zap className="w-3.5 h-3.5 text-cyan-400" /> 1. Algoritmid & Tidsfönster (Time & Price)
                </h4>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Traden exekverades i <strong>{debriefTrade.killZone}</strong> med involverade koncept:{' '}
                  <span className="text-cyan-200 font-medium">{debriefTrade.ictConcepts.join(', ') || 'Standard FVG'}</span>.
                  {debriefTrade.killZone.includes('Outside')
                    ? ' ⚠️ Varning: Eftersom traden tog plats utanför ICT Killzones har den lägre algoritmisk sannolikhet.'
                    : ' 🟢 Perfekt! Genomförd inom officiellt tidsfönster för högsta volym.'}
                </p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-amber-300 flex items-center gap-1.5 text-xs">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> 2. Psykologi & Exekveringskvalitet
                </h4>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Känslostämning:{' '}
                  <span className="text-amber-200 font-bold">{debriefTrade.emotion}</span>. Exekveringspoäng:{' '}
                  <span className="text-amber-300 font-bold">{debriefTrade.executionScore}/10</span>.
                  {debriefTrade.followedPlan
                    ? ' 🟢 Du följde din plan helt. Fortsätt prioritera process framför utfall!'
                    : ' 🔴 Du avvek från din plan. Analysera om entry gjordes på impulsovsäkerhet eller FVG-bekräftelse.'}
                </p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-emerald-300 flex items-center gap-1.5 text-xs">
                  <Award className="w-3.5 h-3.5 text-emerald-400" /> 3. Nyckellärdom & Nästa Steg
                </h4>
                <p className="text-slate-300 text-[11px] font-medium leading-relaxed bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-900/50">
                  {debriefTrade.notes
                    ? `Anteckning: "${debriefTrade.notes}"`
                    : 'Regel: Invänta alltid en tydlig Liquidity Sweep följt av MSS på lägre tidsram (M1/M3) innan order läggs i FVG/Order Block.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDebriefTrade(null)}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs shadow-md"
              >
                Stäng Debrief
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
