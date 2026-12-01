import React, { useState, useEffect, useRef } from 'react';
import { RiskSettings, TradingAccount } from '../types';
import { Download, RefreshCw, Settings, LogIn, HelpCircle, BookOpen, MoreHorizontal, ShieldCheck, ShieldAlert, Sunrise } from 'lucide-react';
import { User } from '../firebase';
import { TabType, TABS } from './Navigation';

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
  /** Tabs are shown in the header on large screens (bottom bar on small ones). */
  activeTab?: TabType;
  setActiveTab?: (tab: TabType) => void;
  tradeCount?: number;
  /** Minutes between discipline checks (from the user's discipline settings). */
  checkIntervalMinutes?: number;
}

const iconBtn =
  'h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition';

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
  activeTab,
  setActiveTab,
  tradeCount = 0,
  checkIntervalMinutes = 30,
}) => {
  const [minutesSinceCheck, setMinutesSinceCheck] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeAccount = accounts.find((a) => a.id === activeAccountId) || accounts[0];
  const isSnoozed = !!(snoozedUntil && Date.now() < snoozedUntil);

  useEffect(() => {
    const update = () => setMinutesSinceCheck(lastCheckTimestamp ? Math.floor((Date.now() - lastCheckTimestamp) / 60000) : null);
    update();
    const t = setInterval(update, 15000);
    return () => clearInterval(t);
  }, [lastCheckTimestamp]);

  // Close the overflow menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const checkDue = minutesSinceCheck === null || minutesSinceCheck >= checkIntervalMinutes;
  const checkText = isSnoozed ? 'Snoozad' : minutesSinceCheck === null ? 'Krävs' : `${minutesSinceCheck} min`;

  const menuItem = (icon: React.ReactNode, label: string, onClick?: () => void, danger = false) =>
    onClick ? (
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMenuOpen(false);
          onClick();
        }}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-[13px] rounded-md transition ${
          danger ? 'text-slate-300 hover:bg-red-500/10 hover:text-red-300' : 'text-slate-200 hover:bg-slate-800'
        }`}
      >
        {icon}
        {label}
      </button>
    ) : null;

  return (
    <header className="shrink-0 h-12 bg-slate-950 border-b border-slate-800 z-40">
      <div className="h-full flex items-center gap-3 px-3 sm:px-4 lg:px-5">
        {/* Brand */}
        <button
          type="button"
          onClick={onOpenLanding}
          className="flex items-center gap-2 shrink-0 rounded-md"
          title={onOpenLanding ? 'Visa startsidan' : undefined}
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <rect x="1" y="1" width="22" height="22" rx="6" className="fill-slate-800" />
            <path d="M6 15.5 10 11l3 3 5-6" fill="none" className="stroke-cyan-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="hidden sm:inline lg:hidden xl:inline text-[14px] font-semibold tracking-tight text-slate-100">
            ICT Trading Partner
          </span>
        </button>

        {/* Tabs (large screens) */}
        {activeTab && setActiveTab && (
          <nav className="hidden lg:flex items-stretch h-full ml-1 xl:ml-3 shrink-0" aria-label="Huvudmeny">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={tab.label}
                  title={tab.label}
                  className={`relative px-2.5 xl:px-3 2xl:px-3.5 text-[13px] whitespace-nowrap transition inline-flex items-center ${
                    active ? 'text-slate-50 font-medium' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {/* Icons between 1024 and 1280 px, labels from 1280 px */}
                  <Icon className="w-4 h-4 xl:hidden" />
                  <span className="hidden xl:inline">{tab.label}</span>
                  {tab.id === 'journal' && tradeCount > 0 && <span className="ml-1.5 text-[11px] text-slate-500 hidden xl:inline">{tradeCount}</span>}
                  {active && <span className="absolute left-2.5 right-2.5 xl:left-3 xl:right-3 -bottom-px h-0.5 rounded-full bg-cyan-400" />}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex-1" />

        {/* Account */}
        {activeAccount && (
          <button
            type="button"
            onClick={onOpenAccountManager}
            className={`flex items-baseline gap-2 px-2.5 py-1 rounded-lg transition hover:bg-slate-800 min-w-0 ${activeAccount.isBust ? 'text-red-300' : ''}`}
            title="Byt eller hantera konton"
          >
            <span className="hidden md:inline lg:hidden 2xl:inline text-[12px] text-slate-400 max-w-[180px] truncate">{activeAccount.name}</span>
            <span className={`text-[13px] font-semibold ${activeAccount.isBust ? 'text-red-300' : 'text-slate-100'}`}>
              {activeAccount.currency}
              {activeAccount.balance.toLocaleString('sv-SE')}
            </span>
          </button>
        )}

        {/* Discipline check */}
        <button
          type="button"
          onClick={onOpenMindsetCheck}
          className={`flex items-center gap-1.5 h-8 px-2.5 shrink-0 rounded-lg text-[12px] transition border ${
            isSnoozed
              ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
              : checkDue
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/15'
              : 'border-transparent text-slate-300 hover:bg-slate-800'
          }`}
          title={isSnoozed ? 'Påminnelser är snoozade. Klicka för att göra kontrollen nu.' : 'Disciplin-check'}
        >
          {checkDue && !isSnoozed ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4 text-emerald-400" />}
          <span className="hidden md:inline lg:hidden xl:inline">Disciplin</span>
          <span className="text-slate-400 hidden sm:inline">{checkText}</span>
        </button>

        {/* Pre-session: the one primary action */}
        {onOpenPreSession && (
          <button
            type="button"
            onClick={onOpenPreSession}
            className="hidden sm:flex shrink-0 items-center gap-1.5 h-8 px-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[12px] font-semibold transition"
            title="Fokusrutin och checklista före sessionen"
          >
            <Sunrise className="w-4 h-4" />
            Pre-Session
          </button>
        )}

        {/* Account / login */}
        {onOpenAuthModal && (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className={currentUser ? `${iconBtn} w-auto px-1` : 'flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] text-slate-200 border border-slate-700 hover:bg-slate-800 transition'}
            title={currentUser ? `Inloggad som ${currentUser.email || 'användare'}` : 'Logga in för molnsynk'}
          >
            {currentUser ? (
              <span className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-[12px] font-semibold text-slate-100 flex items-center justify-center">
                {(currentUser.email || 'U').charAt(0).toUpperCase()}
              </span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Logga in</span>
              </>
            )}
          </button>
        )}

        {onOpenSettings && (
          <button type="button" onClick={onOpenSettings} className={iconBtn} title="Inställningar" aria-label="Inställningar">
            <Settings className="w-4 h-4" />
          </button>
        )}

        {/* Less frequent actions */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={iconBtn}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Fler val"
            title="Fler val"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 top-10 w-56 p-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl shadow-black/40 z-50">
              {onOpenPreSession && <div className="sm:hidden">{menuItem(<Sunrise className="w-4 h-4 text-cyan-400" />, 'Pre-Session', onOpenPreSession)}</div>}
              {menuItem(<HelpCircle className="w-4 h-4 text-slate-400" />, 'Guidad tur', onOpenOnboarding)}
              {menuItem(<BookOpen className="w-4 h-4 text-slate-400" />, 'Manual & villkor', onOpenManual)}
              {menuItem(<Download className="w-4 h-4 text-slate-400" />, 'Exportera data (JSON)', onExportData)}
              <div className="my-1 border-t border-slate-800" />
              {menuItem(<RefreshCw className="w-4 h-4" />, 'Återställ demodata', onResetData, true)}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
