import React, { useState, useEffect } from 'react';
import { TradingBadge, StudyLogItem, Trade, TradingAccount } from '../types';
import { storage } from '../utils/storage';
import {
  Award,
  Clock,
  Trophy,
  Flame,
  ShieldCheck,
  Target,
  Zap,
  CheckCircle2,
  Plus,
  BookOpen,
  Sparkles,
  Lock,
  ChevronRight,
  TrendingUp,
  Calendar,
  Trash2,
  Check
} from 'lucide-react';

interface BadgeSystemProps {
  trades: Trade[];
  accounts: TradingAccount[];
  activeAccountId: string;
  language?: 'sv' | 'en';
}

export const BadgeSystem: React.FC<BadgeSystemProps> = ({
  trades,
  accounts,
  activeAccountId,
  language = 'sv',
}) => {
  const isEn = language === 'en';
  const [studyLogs, setStudyLogs] = useState<StudyLogItem[]>([]);
  const [activeTab, setActiveTab] = useState<'BADGES' | 'STUDY_LOG'>('BADGES');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'TIME' | 'TRADES' | 'STREAK' | 'DISCIPLINE' | 'ACCOUNT'>('ALL');

  // Study log modal
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logHours, setLogHours] = useState<number>(2);
  const [logTopic, setLogTopic] = useState<string>('');
  const [logNotes, setLogNotes] = useState<string>('');
  const [logDate, setLogDate] = useState<string>(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const loaded = storage.getStudyLogs();
    setStudyLogs(loaded);
  }, []);

  const handleSaveStudyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTopic.trim() || logHours <= 0) return;

    const newLog: StudyLogItem = {
      id: `log_${Date.now()}`,
      date: logDate,
      hours: Number(logHours),
      topic: logTopic.trim(),
      notes: logNotes.trim() || undefined,
    };

    const updated = [newLog, ...studyLogs];
    setStudyLogs(updated);
    storage.saveStudyLogs(updated);

    // Reset form
    setLogTopic('');
    setLogNotes('');
    setLogHours(2);
    setIsLogModalOpen(false);
  };

  const handleDeleteLog = (id: string) => {
    const updated = studyLogs.filter((l) => l.id !== id);
    setStudyLogs(updated);
    storage.saveStudyLogs(updated);
  };

  // Calculate stats
  const totalStudyHours = studyLogs.reduce((acc, curr) => acc + (curr.hours || 0), 0);
  const totalTradesCount = trades.length;

  // Streak calculation
  let currentWinStreak = 0;
  for (const t of trades) {
    if (t.result === 'WIN') currentWinStreak++;
    else if (t.result === 'LOSS') break;
  }

  // Account PnL
  const activeAcc = accounts.find((a) => a.id === activeAccountId) || accounts[0];
  const accountPnlPct = activeAcc && activeAcc.initialBalance > 0
    ? Math.round(((activeAcc.balance - activeAcc.initialBalance) / activeAcc.initialBalance) * 100)
    : 0;

  // Define Badge definitions
  const badgeDefinitions: TradingBadge[] = [
    // TIME / STUDY HOURS BADGES
    {
      id: 'badge_time_10h',
      title: 'ICT Novis (10 Timmar)',
      titleEn: 'ICT Novice (10 Hours)',
      category: 'TIME',
      description: 'Logga minst 10 timmars studier i ICT-koncept, FVG & Market Structure.',
      descriptionEn: 'Log at least 10 hours studying ICT concepts, FVGs & Market Structure.',
      iconName: 'Clock',
      requiredValue: 10,
      currentValue: totalStudyHours,
      unit: 'hours',
      isUnlocked: totalStudyHours >= 10,
    },
    {
      id: 'badge_time_50h',
      title: 'ICT Lärling (50 Timmar)',
      titleEn: 'ICT Apprentice (50 Hours)',
      category: 'TIME',
      description: 'Nå 50 timmars dedikerat plugg av Kill Zones, Order Blocks och Silver Bullet.',
      descriptionEn: 'Reach 50 hours of dedicated study on Kill Zones, OBs, and Silver Bullet.',
      iconName: 'BookOpen',
      requiredValue: 50,
      currentValue: totalStudyHours,
      unit: 'hours',
      isUnlocked: totalStudyHours >= 50,
    },
    {
      id: 'badge_time_100h',
      title: 'ICT Specialist (100 Timmar)',
      titleEn: 'ICT Specialist (100 Hours)',
      category: 'TIME',
      description: 'Milstolpe! 100 timmars fördjupade studier och backtesting i ICT-metodiken.',
      descriptionEn: 'Milestone! 100 hours of deep study and backtesting in ICT methodology.',
      iconName: 'Award',
      requiredValue: 100,
      currentValue: totalStudyHours,
      unit: 'hours',
      isUnlocked: totalStudyHours >= 100,
    },
    {
      id: 'badge_time_500h',
      title: 'ICT Mästare (500 Timmar)',
      titleEn: 'ICT Master (500 Hours)',
      category: 'TIME',
      description: 'Elite status! 500 timmars studier. Du har byggt djup förståelse för algoritmisk prishandling.',
      descriptionEn: 'Elite status! 500 hours of study. Deep mastery of algorithmic price delivery.',
      iconName: 'Trophy',
      requiredValue: 500,
      currentValue: totalStudyHours,
      unit: 'hours',
      isUnlocked: totalStudyHours >= 500,
    },
    {
      id: 'badge_time_1000h',
      title: 'ICT Legendar (1000 Timmar)',
      titleEn: 'ICT Legend (1000 Hours)',
      category: 'TIME',
      description: 'Legendarisk insats! 1000 timmars hängivna studier.',
      descriptionEn: 'Legendary effort! 1000 hours of dedicated study.',
      iconName: 'Sparkles',
      requiredValue: 1000,
      currentValue: totalStudyHours,
      unit: 'hours',
      isUnlocked: totalStudyHours >= 1000,
    },

    // TRADES COUNT BADGES
    {
      id: 'badge_trades_10',
      title: 'Första Stegen (10 Trades)',
      titleEn: 'First Steps (10 Trades)',
      category: 'TRADES',
      description: 'Logga dina första 10 exekverade trades i journalen.',
      descriptionEn: 'Log your first 10 executed trades in the journal.',
      iconName: 'Zap',
      requiredValue: 10,
      currentValue: totalTradesCount,
      unit: 'trades',
      isUnlocked: totalTradesCount >= 10,
    },
    {
      id: 'badge_trades_50',
      title: 'Aktiv Exekutör (50 Trades)',
      titleEn: 'Active Executor (50 Trades)',
      category: 'TRADES',
      description: 'Bygg upp ditt statistiska underlag med 50 loggade trades.',
      descriptionEn: 'Build a statistical foundation with 50 logged trades.',
      iconName: 'Target',
      requiredValue: 50,
      currentValue: totalTradesCount,
      unit: 'trades',
      isUnlocked: totalTradesCount >= 50,
    },
    {
      id: 'badge_trades_200',
      title: 'Erfaren Trader (200 Trades)',
      titleEn: 'Experienced Trader (200 Trades)',
      category: 'TRADES',
      description: '200 strukturerade trades loggade med Kill Zone & Confluence data.',
      descriptionEn: '200 structured trades logged with Kill Zone & Confluence data.',
      iconName: 'ShieldCheck',
      requiredValue: 200,
      currentValue: totalTradesCount,
      unit: 'trades',
      isUnlocked: totalTradesCount >= 200,
    },

    // STREAK BADGES
    {
      id: 'badge_streak_3',
      title: 'Vinnande Svit (3 Wins)',
      titleEn: 'Winning Streak (3 Wins)',
      category: 'STREAK',
      description: 'Sätt 3 vinnande trades i rad med kontrollerad risk.',
      descriptionEn: 'Achieve 3 consecutive winning trades with risk control.',
      iconName: 'Flame',
      requiredValue: 3,
      currentValue: currentWinStreak,
      unit: 'streak',
      isUnlocked: currentWinStreak >= 3,
    },
    {
      id: 'badge_streak_5',
      title: 'Sniper Precision (5 Wins)',
      titleEn: 'Sniper Precision (5 Wins)',
      category: 'STREAK',
      description: 'Fem raka vinnare i rad! Hög konfluens och perfekt timing.',
      descriptionEn: 'Five consecutive winners! High confluence and timing.',
      iconName: 'Target',
      requiredValue: 5,
      currentValue: currentWinStreak,
      unit: 'streak',
      isUnlocked: currentWinStreak >= 5,
    },

    // ACCOUNT & PROP BADGES
    {
      id: 'badge_account_pnl_5',
      title: 'Vinstmål +5%',
      titleEn: 'Profit Milestone +5%',
      category: 'ACCOUNT',
      description: 'Generera +5% avkastning på ditt aktiva konto.',
      descriptionEn: 'Generate +5% return on your active trading account.',
      iconName: 'TrendingUp',
      requiredValue: 5,
      currentValue: Math.max(0, accountPnlPct),
      unit: 'pct',
      isUnlocked: accountPnlPct >= 5,
    },
    {
      id: 'badge_account_funded',
      title: 'Prop Firm Funded',
      titleEn: 'Prop Firm Funded',
      category: 'ACCOUNT',
      description: 'Koppla eller uppnå e-kvalificering på ett Topstep/Apex funded-konto.',
      descriptionEn: 'Pass or connect a funded Topstep/Apex account.',
      iconName: 'Trophy',
      requiredValue: 1,
      currentValue: accounts.some((a) => a.accountType?.toLowerCase().includes('funded')) ? 1 : 0,
      unit: 'count',
      isUnlocked: accounts.some((a) => a.accountType?.toLowerCase().includes('funded')),
    },
  ];

  const unlockedCount = badgeDefinitions.filter((b) => b.isUnlocked).length;
  const progressPct = Math.round((unlockedCount / badgeDefinitions.length) * 100);

  const filteredBadges = badgeDefinitions.filter((b) => {
    if (selectedCategory === 'ALL') return true;
    return b.category === selectedCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/20 to-slate-900 border border-amber-500/30 p-5 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-3.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-2xl shadow-inner">
            <Trophy className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-white">
                {isEn ? 'Achievement Badges & Study Tracker' : 'Mål, Bedrifter & Studietid'}
              </h2>
              <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-bold rounded-full">
                {unlockedCount} / {badgeDefinitions.length} {isEn ? 'Unlocked' : 'Upplåsta'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEn
                ? 'Track study hours, trading milestones, and earn prestige badges as you progress toward mastery.'
                : 'Logga dina ICT-studietimmar (10h, 100h, 500h) och lås upp bedrifter i din tradingresa.'}
            </p>
          </div>
        </div>

        {/* Action Toggle */}
        <div className="flex items-center space-x-2 bg-slate-900/80 p-1 rounded-xl border border-slate-800 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('BADGES')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition flex items-center space-x-1.5 ${
              activeTab === 'BADGES'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{isEn ? 'Badges' : 'Badges & Utmärkelser'}</span>
          </button>
          <button
            onClick={() => setActiveTab('STUDY_LOG')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition flex items-center space-x-1.5 ${
              activeTab === 'STUDY_LOG'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isEn ? 'Study Log' : 'Studielogg'} ({totalStudyHours}h)</span>
          </button>
        </div>
      </div>

      {/* Progress Bar Overview */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2">
        <div className="flex justify-between text-xs font-bold text-slate-300">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" /> Total Progress
          </span>
          <span className="text-amber-400 font-mono">{progressPct}%</span>
        </div>
        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700/50">
          <div
            className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full transition-all duration-500 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* TAB 1: BADGES GRID */}
      {activeTab === 'BADGES' && (
        <div className="space-y-4">
          {/* Category Filter */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs scrollbar-none">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {isEn ? 'All Categories' : 'Alla Kategorier'} ({badgeDefinitions.length})
            </button>
            <button
              onClick={() => setSelectedCategory('TIME')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1 ${
                selectedCategory === 'TIME'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{isEn ? 'Study Hours' : 'Studietid'}</span>
            </button>
            <button
              onClick={() => setSelectedCategory('TRADES')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1 ${
                selectedCategory === 'TRADES'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isEn ? 'Trades Executed' : 'Trades Loggade'}</span>
            </button>
            <button
              onClick={() => setSelectedCategory('STREAK')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1 ${
                selectedCategory === 'STREAK'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span>{isEn ? 'Win Streak' : 'Win Streak'}</span>
            </button>
            <button
              onClick={() => setSelectedCategory('ACCOUNT')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1 ${
                selectedCategory === 'ACCOUNT'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isEn ? 'Account Goals' : 'Kontomål'}</span>
            </button>
          </div>

          {/* Badges Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBadges.map((badge) => {
              const title = isEn ? badge.titleEn : badge.title;
              const desc = isEn ? badge.descriptionEn : badge.description;
              const currPct = Math.min(100, Math.round((badge.currentValue / badge.requiredValue) * 100));

              return (
                <div
                  key={badge.id}
                  className={`p-4 rounded-2xl border transition relative space-y-3 ${
                    badge.isUnlocked
                      ? 'bg-gradient-to-b from-slate-900 to-amber-950/20 border-amber-500/50 shadow-lg shadow-amber-500/5'
                      : 'bg-slate-900/60 border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
                          badge.isUnlocked
                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-inner'
                            : 'bg-slate-800 text-slate-600 border-slate-700'
                        }`}
                      >
                        {badge.isUnlocked ? (
                          <Trophy className="w-5 h-5" />
                        ) : (
                          <Lock className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-xs flex items-center gap-1.5">
                          {title}
                        </h3>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{desc}</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar inside card */}
                  <div className="space-y-1 text-[10px]">
                    <div className="flex justify-between font-bold text-slate-400 font-mono">
                      <span>
                        {badge.currentValue} / {badge.requiredValue} {badge.unit}
                      </span>
                      <span className={badge.isUnlocked ? 'text-amber-400' : 'text-slate-500'}>
                        {badge.isUnlocked ? (isEn ? 'UNLOCKED 🏆' : 'UPPLÅST 🏆') : `${currPct}%`}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          badge.isUnlocked ? 'bg-amber-400' : 'bg-slate-600'
                        }`}
                        style={{ width: `${currPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: STUDY LOG TRACKER */}
      {activeTab === 'STUDY_LOG' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                {isEn ? 'Study Hours Logger' : 'Logga ICT-Studietid'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEn
                  ? 'Keep a detailed register of your backtesting and mentorship study sessions.'
                  : 'Registrera timmarna du lägger på ICT 2022 Mentorship, Backtesting, FVG-studier och teoretisk fördjupning.'}
              </p>
            </div>

            <button
              onClick={() => setIsLogModalOpen(true)}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition flex items-center space-x-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? 'Log Study Hours' : 'Logga Studietimmar'}</span>
            </button>
          </div>

          {/* Study Log Form Modal */}
          {isLogModalOpen && (
            <form
              onSubmit={handleSaveStudyLog}
              className="bg-slate-800/90 border border-amber-500/40 p-4 rounded-2xl space-y-3 text-xs animate-fade-in"
            >
              <div className="font-bold text-amber-400 border-b border-slate-700 pb-2 flex items-center justify-between">
                <span>{isEn ? 'New Study Log Entry' : 'Ny Studielogg-registrering'}</span>
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Datum</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Antal Timmar</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={logHours}
                    onChange={(e) => setLogHours(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-700 text-white font-mono font-bold text-sm text-amber-400 rounded-xl p-2.5 focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Ämne / Modul</label>
                  <input
                    type="text"
                    placeholder="t.ex. ICT 2022 Mentorship Ep 4-6"
                    value={logTopic}
                    onChange={(e) => setLogTopic(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Lärdomar & Anteckningar</label>
                <input
                  type="text"
                  placeholder="t.ex. Studerade skillnaden mellan BPR och FVG i NQ 15m Kill Zone"
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-700 text-slate-300 font-bold rounded-xl"
                >
                  Avbryt
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl"
                >
                  Spara Pass
                </button>
              </div>
            </form>
          )}

          {/* Logs List */}
          <div className="space-y-3">
            {studyLogs.length === 0 ? (
              <div className="text-center p-8 bg-slate-900/40 border border-slate-800 rounded-2xl text-slate-500 text-xs">
                {isEn ? 'No study logs recorded yet. Click "Log Study Hours" to start!' : 'Inga studietimmar loggade än. Klicka på "Logga Studietimmar" för att börja!'}
              </div>
            ) : (
              studyLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-xl font-mono font-bold text-sm shrink-0">
                      +{log.hours}h
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">{log.topic}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        <span>{log.date}</span>
                      </div>
                      {log.notes && <p className="text-[11px] text-slate-300 mt-1 italic">{log.notes}</p>}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
