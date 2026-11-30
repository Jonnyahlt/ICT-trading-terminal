import React from 'react';
import { MessageSquare, LineChart, BookOpen, Brain, Award, Target } from 'lucide-react';

export type TabType = 'chat' | 'chart' | 'journal' | 'behavior' | 'weekly' | 'goals';

interface NavigationProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  tradeCount: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  tradeCount,
}) => {
  const tabs = [
    { id: 'chat', label: 'ICT AI Partner', icon: MessageSquare, badge: null },
    { id: 'chart', label: 'Chart-Analys', icon: LineChart, badge: 'Vision AI' },
    { id: 'journal', label: 'Trade Logg', icon: BookOpen, badge: tradeCount > 0 ? `${tradeCount}` : null },
    { id: 'behavior', label: 'Beteende & Mönster', icon: Brain, badge: 'AI Alert' },
    { id: 'weekly', label: 'Veckorapport', icon: Award, badge: null },
    { id: 'goals', label: 'Mål & Risk', icon: Target, badge: null },
  ];

  return (
    <nav className="bg-slate-900/90 border-b border-slate-800/80 sticky top-0 z-30 backdrop-blur-md">
      <div className="max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex space-x-1.5 sm:space-x-2.5 overflow-x-auto py-2.5 scrollbar-none items-center justify-start xl:justify-start">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center space-x-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap relative ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/50 shadow-md shadow-cyan-500/10'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    /* Count badges always show; label badges ("Vision AI") only where there is room. */
                    className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full ${/^\d+$/.test(tab.badge) ? '' : 'hidden 2xl:inline'} ${
                      isActive ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-400/40' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
