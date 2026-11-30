import React, { useState, useEffect } from 'react';
import { getCurrentKillZoneInfo } from '../utils/ictUtils';
import { RiskSettings, TradingAccount } from '../types';
import { ShieldAlert, Sparkles, Download, RefreshCw, Zap, Wallet, ChevronDown, Settings, UserCheck, LogIn, HelpCircle, BookOpen } from 'lucide-react';
import { User } from '../firebase';

interface HeaderProps {
  riskSettings: RiskSettings;
  accounts: TradingAccount[];
  activeAccountId: string;
  onOpenAccountManager: () => void;
  onExportData: () => void;
  onResetData: () => void;
  onOpenMindsetCheck: () => void;
  onOpenPreSession?: () => void;
  onOpenSettings?: () => void;
  onOpenOnboarding?: () => void;
  onOpenManual?: () => void;
  lastCheckTimestamp: number | null;
  snoozedUntil?: number | null;
  currentUser?: User | null;
  onOpenAuthModal?: () => void;
  onOpenLanding?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  accounts,
  activeAccountId,
  onOpenAccountManager,
  onExportData,
  onResetData,
  onOpenMindsetCheck,
  onOpenPreSession,
  onOpenSettings,
  onOpenOnboarding,
  onOpenManual,
  lastCheckTimestamp,
  snoozedUntil,
  currentUser,
  onOpenAuthModal,
  onOpenLanding,
}) => {
  const [timeAgoMinutes, setTimeAgoMinutes] = useState<number | null>(null);

  const activeAccount = accounts.find((a) => a.id === activeAccountId) || accounts[0];
  const isSnoozed = !!(snoozedUntil && Date.now() < snoozedUntil);

  useEffect(() => {
    const updateTimers = () => {
      if (lastCheckTimestamp) {
        const diffMs = Date.now() - lastCheckTimestamp;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        setTimeAgoMinutes(diffMins);
      } else {
        setTimeAgoMinutes(null);
      }
    };

    updateTimers();
    const interval = setInterval(updateTimers, 10000);
    return () => clearInterval(interval);
  }, [lastCheckTimestamp]);

  const isCheckDue = timeAgoMinutes === null || timeAgoMinutes >= 20;

  return (
    <header className="bg-slate-900/95 border-b border-slate-800/90 z-40 shadow-lg backdrop-blur-md">
      <div className="max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2 gap-3">
          
          {/* LEFT: Logo & Brand */}
          <div
            onClick={onOpenLanding}
            className={`flex items-center space-x-2.5 shrink-0 ${onOpenLanding ? 'cursor-pointer group' : ''}`}
            title={onOpenLanding ? 'Visa Landningssida & Presentation' : undefined}
          >
            <div className="p-1.5 bg-gradient-to-tr from-cyan-600 to-emerald-500 rounded-xl shadow-md shadow-cyan-500/20 flex items-center justify-center group-hover:scale-105 transition">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base sm:text-lg font-black text-white tracking-tight group-hover:text-cyan-300 transition">
                ICT <span className="text-cyan-400">Trading Partner</span>
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-800/80 rounded-full hidden xl:flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-cyan-400" /> AI Mentor
              </span>
            </div>
          </div>

          {/* RIGHT: Controls & Settings Buttons */}
          <div className="flex items-center justify-end flex-wrap gap-1.5 sm:gap-2 text-xs min-w-0">
            {/* Account Selector & Balance */}
            {activeAccount && (
              <button
                onClick={onOpenAccountManager}
                className={`flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border transition ${
                  activeAccount.isBust
                    ? 'bg-red-950/80 border-red-800 text-red-300'
                    : 'bg-slate-800 hover:bg-slate-700/80 border-slate-700/90 text-white'
                }`}
                title="Klicka för att hantera/växla konton"
              >
                <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <div className="text-left leading-tight">
                  <div className="font-bold flex items-center gap-1 text-[10px] sm:text-[11px]">
                    <span className="truncate max-w-[80px] sm:max-w-[100px]">{activeAccount.name}</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </div>
                  <div className="font-mono text-emerald-400 font-black text-[11px] sm:text-xs">
                    {activeAccount.currency}{activeAccount.balance.toLocaleString()}
                  </div>
                </div>
              </button>
            )}

            {/* Pre-Session Routine Button */}
            {onOpenPreSession && (
              <button
                onClick={onOpenPreSession}
                className="px-2.5 py-1.5 sm:px-3 bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-slate-950 font-black rounded-xl border border-cyan-400/50 transition shadow-md shadow-cyan-500/20 flex items-center gap-1 text-[11px] sm:text-xs"
                title="Kör Pre-Session Rutin (Fokusrutin & Checklista)"
              >
                <Sparkles className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                <span className="hidden sm:inline">Pre-Session</span>
              </button>
            )}

            {/* Discipline Check Button */}
            <button
              onClick={onOpenMindsetCheck}
              className={`px-2.5 py-1.5 sm:px-3 rounded-xl flex items-center gap-1.5 transition text-[11px] sm:text-xs font-bold relative overflow-hidden ${
                isSnoozed
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/50 hover:bg-slate-700/80'
                  : isCheckDue
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.4)] animate-pulse hover:bg-amber-500/30'
                  : 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-900/60'
              }`}
              title={isSnoozed ? 'Pop-ups är snoozade. Klicka för att genomföra kontrollen manuellt.' : undefined}
            >
              <ShieldAlert className={`w-3.5 h-3.5 ${isSnoozed ? 'text-amber-400' : isCheckDue ? 'text-amber-300 animate-bounce' : 'text-emerald-400'}`} />
              <span className="hidden md:inline">Disciplin</span>

              <span
                className={`text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  isSnoozed
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : isCheckDue
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-emerald-500/30 text-emerald-200'
                }`}
              >
                {isSnoozed
                  ? 'Snoozad'
                  : timeAgoMinutes === null
                  ? '⚠️ Krävs'
                  : timeAgoMinutes === 0
                  ? '🟢 <1m'
                  : timeAgoMinutes < 20
                  ? `🟢 ${timeAgoMinutes}m`
                  : `⚠️ ${timeAgoMinutes}m`}
              </span>
            </button>

            {/* Auth Login Button */}
            {onOpenAuthModal && (
              <button
                onClick={onOpenAuthModal}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-bold transition ${
                  currentUser
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/80'
                    : 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/80'
                }`}
                title={currentUser ? `Inloggad som ${currentUser.email || 'Användare'}` : 'Logga in för molnsynk'}
              >
                {currentUser ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="hidden lg:inline max-w-[100px] truncate">{currentUser.email?.split('@')[0] || 'Konto'}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Inloggning</span>
                  </>
                )}
              </button>
            )}

            {/* Quick System Buttons: Tour, Manual, Settings, Export, Reset */}
            <div className="flex items-center gap-1 pl-1 border-l border-slate-800">
              {onOpenOnboarding && (
                <button
                  onClick={onOpenOnboarding}
                  title="Guidad Interaktiv Tour"
                  className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-xl transition border border-slate-700/80"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                </button>
              )}

              {onOpenManual && (
                <button
                  onClick={onOpenManual}
                  title="Manual & Juridik"
                  className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl transition border border-slate-700/80"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                </button>
              )}

              {onOpenSettings && (
                <button
                  onClick={onOpenSettings}
                  title="Inställningar"
                  className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-xl transition border border-slate-700/80"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                onClick={onExportData}
                title="Exportera data (JSON)"
                className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition border border-slate-700/80 hidden sm:block"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onResetData}
                title="Återställ demo-data"
                className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-red-400 rounded-xl transition border border-slate-700/80 hidden sm:block"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
};

