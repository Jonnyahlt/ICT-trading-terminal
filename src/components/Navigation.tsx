import React from 'react';
import { MessageSquare, LineChart, BookOpen, Brain, Award, Target } from 'lucide-react';

export type TabType = 'chat' | 'chart' | 'journal' | 'behavior' | 'weekly' | 'goals';

/** Main sections. `short` is used in the mobile bottom bar. */
export const TABS: { id: TabType; label: string; short: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'chat', label: 'AI Partner', short: 'Partner', icon: MessageSquare },
  { id: 'chart', label: 'Chart-analys', short: 'Chart', icon: LineChart },
  { id: 'journal', label: 'Trade-logg', short: 'Logg', icon: BookOpen },
  { id: 'behavior', label: 'Beteende', short: 'Beteende', icon: Brain },
  { id: 'weekly', label: 'Veckorapport', short: 'Vecka', icon: Award },
  { id: 'goals', label: 'Mål & risk', short: 'Mål', icon: Target },
];

interface NavigationProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  tradeCount: number;
}

/**
 * Bottom tab bar for phones and tablets. On large screens the tabs live in the
 * header (see Header), so this renders nothing there.
 */
export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab, tradeCount }) => (
  <nav
    className="lg:hidden shrink-0 bg-slate-950 border-t border-slate-800 pb-[env(safe-area-inset-bottom)]"
    aria-label="Huvudmeny"
  >
    <div className="grid grid-cols-6">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-0.5 h-14 text-[10.5px] transition ${
              active ? 'text-cyan-300' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{tab.short}</span>
            {tab.id === 'journal' && tradeCount > 0 && (
              <span className="absolute top-1.5 right-[calc(50%-18px)] min-w-4 h-4 px-1 rounded-full bg-slate-800 text-[9.5px] leading-4 text-slate-300">
                {tradeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </nav>
);
