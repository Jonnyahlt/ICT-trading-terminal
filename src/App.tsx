import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { Navigation, TabType } from './components/Navigation';
import { AIPartnerChat } from './components/AIPartnerChat';
import { ChartAnalyzer } from './components/ChartAnalyzer';
import { TradeJournal } from './components/TradeJournal';
import { BehavioralAnalytics } from './components/BehavioralAnalytics';
import { WeeklyReview } from './components/WeeklyReview';
import { FinancialGoals } from './components/FinancialGoals';
import { MindsetCheckModal } from './components/MindsetCheckModal';
import { PreSessionModal } from './components/PreSessionModal';
import { AccountManagerModal } from './components/AccountManagerModal';
import { AutoImportTradesModal } from './components/AutoImportTradesModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { LiveMacroTicker } from './components/LiveMacroTicker';
import { MarketRail } from './components/MarketRail';
import { OnboardingModal } from './components/OnboardingModal';
import { ManualModal } from './components/ManualModal';

import { Trade, ChatMessage, RiskSettings, GoalMilestone, WeeklyReport, SourceItem, TradingAccount, MentorProfile, UserApiSettings, DisciplineSettings } from './types';
import { storage } from './utils/storage';
import { getCurrentKillZoneInfo, calculateTradeMetrics, buildRiskSnapshot } from './utils/ictUtils';
import { auth, onAuthStateChanged, User } from './firebase';
import { loadUserDataFromCloud, syncUserDataToCloud, loadMyAccessFromCloud } from './utils/firebaseSync';
import { postApi } from './utils/apiClient';
import { resolveTone } from './data/mentorTeam';
import { migrateTrades, migrateMentorProfile, migrateChatMessages, migrateSources, isDemoTrade } from './utils/migrations';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('chat');
  const [showLandingPage, setShowLandingPage] = useState<boolean>(true);

  // Firebase Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // App persistent states
  const [trades, setTrades] = useState<Trade[]>(() => migrateTrades(storage.getTrades()));
  const [riskSettings, setRiskSettings] = useState<RiskSettings>(() => storage.getRiskSettings());
  const [disciplineSettings, setDisciplineSettings] = useState<DisciplineSettings>(() => storage.getDisciplineSettings());
  const [goals, setGoals] = useState<GoalMilestone[]>(() => storage.getGoals());
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReport[]>(() => storage.getWeeklyReports());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => migrateChatMessages(storage.getChatMessages()));

  // API Key & User Settings
  const [userApiSettings, setUserApiSettings] = useState<UserApiSettings>(() => storage.getUserApiSettings());
  const [compactMode, setCompactMode] = useState<boolean>(() => storage.getCompactMode());

  // Mentor Profile & Sources
  const [mentorProfile, setMentorProfile] = useState<MentorProfile>(() => migrateMentorProfile(storage.getMentorProfile()));
  const [sources, setSources] = useState<SourceItem[]>(() => migrateSources(storage.getSessionSources())); // temporary session sources
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Accounts state
  const [accounts, setAccounts] = useState<TradingAccount[]>(() => storage.getAccounts());
  const [activeAccountId, setActiveAccountId] = useState<string>(() => accounts[0]?.id || 'acc_main');
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isAutoImportOpen, setIsAutoImportOpen] = useState(false);

  // Onboarding & Manual Modals
  const appOpenedAtRef = useRef<number>(Date.now());
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    return localStorage.getItem('hasSeenOnboarding') !== 'true';
  });
  const [isManualOpen, setIsManualOpen] = useState<boolean>(false);

  // Discipline Check state
  const [lastCheckTimestamp, setLastCheckTimestamp] = useState<number | null>(() => storage.getLastCheckTimestamp());
  const [snoozedUntil, setSnoozedUntil] = useState<number | null>(null);
  const [isMindsetModalOpen, setIsMindsetModalOpen] = useState(false);
  const [isPreSessionModalOpen, setIsPreSessionModalOpen] = useState(false);
  const [mindsetTriggerReason, setMindsetTriggerReason] = useState<'CHART_ANALYSIS' | 'INACTIVITY' | 'LOSS_COOL_DOWN' | 'MANUAL' | 'PRE_TRADE'>('MANUAL');

  // Pre-fill trade logger state
  const [preFilledTradeData, setPreFilledTradeData] = useState<any>(null);

  // Firebase Auth listener & initial sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        setShowLandingPage(false);
        // Load data from Firestore if present
        const cloudData = await loadUserDataFromCloud(user);
        if (cloudData) {
          if (cloudData.trades) setTrades(migrateTrades(cloudData.trades));
          if (cloudData.riskSettings) setRiskSettings(cloudData.riskSettings);
          if (cloudData.accounts) setAccounts(cloudData.accounts);
          if (cloudData.mentorProfile) setMentorProfile(migrateMentorProfile(cloudData.mentorProfile));
          if (cloudData.goals) setGoals(cloudData.goals);
          if (cloudData.weeklyReports) setWeeklyReports(cloudData.weeklyReports);
          if (cloudData.chatMessages) setChatMessages(migrateChatMessages(cloudData.chatMessages));
          if (cloudData.userApiSettings) {
            setUserApiSettings(cloudData.userApiSettings);
            if (typeof cloudData.userApiSettings.compactMode === 'boolean') {
              setCompactMode(cloudData.userApiSettings.compactMode);
            }
          }
          // Grant and quota are server-controlled; show the real values.
          loadMyAccessFromCloud(user).then((access) =>
            setUserApiSettings((prev) => ({ ...prev, ...access }))
          );
        } else {
          // Initial migration: upload current local data to new cloud account.
          // Example trades from guest mode are not the user's history, so they stay local.
          setTrades((prev) => prev.filter((t) => !isDemoTrade(t)));
          syncUserDataToCloud(user, {
            trades: trades.filter((t) => !isDemoTrade(t)),
            riskSettings,
            accounts,
            mentorProfile,
            goals,
            weeklyReports,
            chatMessages,
            userApiSettings,
          });
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync state to cloud whenever state changes (if logged in)
  useEffect(() => {
    if (currentUser) {
      syncUserDataToCloud(currentUser, {
        trades,
        riskSettings,
        accounts,
        mentorProfile,
        goals,
        weeklyReports,
        chatMessages,
        userApiSettings,
      });
    }
  }, [currentUser, trades, riskSettings, accounts, mentorProfile, goals, weeklyReports, chatMessages, userApiSettings]);

  useEffect(() => {
    storage.saveUserApiSettings(userApiSettings);
  }, [userApiSettings]);

  useEffect(() => {
    document.documentElement.classList.toggle('compact-mode', compactMode);
    storage.saveCompactMode(compactMode);
  }, [compactMode]);

  const handleToggleCompactMode = (enabled: boolean) => {
    setCompactMode(enabled);
    setUserApiSettings((prev) => ({
      ...prev,
      compactMode: enabled,
    }));
  };

  // Persist state updates to localStorage
  useEffect(() => {
    storage.saveTrades(trades);
  }, [trades]);

  useEffect(() => {
    storage.saveRiskSettings(riskSettings);
  }, [riskSettings]);

  useEffect(() => {
    storage.saveDisciplineSettings(disciplineSettings);
  }, [disciplineSettings]);

  // Inactivity / Timer discipline check trigger effect
  useEffect(() => {
    if (
      disciplineSettings.disciplineMode === 'DISABLED' ||
      disciplineSettings.disciplineMode === 'MANUAL' ||
      !disciplineSettings.triggerInactivityTimer
    ) {
      return;
    }

    const intervalMs = (disciplineSettings.inactivityMinutes || 30) * 60 * 1000;
    const checkTimer = setInterval(() => {
      const now = Date.now();
      // First-time visitors have no previous check: count from when the app was opened,
      // so the check does not pop up seconds after the guided tour.
      const last = lastCheckTimestamp || appOpenedAtRef.current;

      // Do not trigger if currently snoozed or while another overlay is in front
      if (snoozedUntil && now < snoozedUntil) return;
      if (isOnboardingOpen || showLandingPage || isPreSessionModalOpen) return;

      if (now - last >= intervalMs && !isMindsetModalOpen) {
        setMindsetTriggerReason('INACTIVITY');
        setIsMindsetModalOpen(true);
      }
    }, 15000); // Check every 15s

    return () => clearInterval(checkTimer);
  }, [
    disciplineSettings.disciplineMode,
    disciplineSettings.triggerInactivityTimer,
    disciplineSettings.inactivityMinutes,
    lastCheckTimestamp,
    snoozedUntil,
    isMindsetModalOpen,
    isOnboardingOpen,
    showLandingPage,
    isPreSessionModalOpen,
  ]);

  useEffect(() => {
    storage.saveGoals(goals);
  }, [goals]);

  useEffect(() => {
    storage.saveWeeklyReports(weeklyReports);
  }, [weeklyReports]);

  useEffect(() => {
    storage.saveChatMessages(chatMessages);
  }, [chatMessages]);

  useEffect(() => {
    storage.saveMentorProfile(mentorProfile);
  }, [mentorProfile]);

  useEffect(() => {
    storage.saveSessionSources(sources);
  }, [sources]);

  useEffect(() => {
    storage.saveAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    if (lastCheckTimestamp) {
      storage.saveLastCheckTimestamp(lastCheckTimestamp);
    }
  }, [lastCheckTimestamp]);

  // Account Operations
  const handleAddAccount = (newAcc: TradingAccount) => {
    setAccounts((prev) => [...prev, newAcc]);
    setActiveAccountId(newAcc.id);
  };

  const handleUpdateAccount = (updatedAcc: TradingAccount) => {
    setAccounts((prev) =>
      prev.map((a) => (a.id === updatedAcc.id ? updatedAcc : a))
    );
  };

  const handleDeleteAccount = (id: string) => {
    const filtered = accounts.filter((a) => a.id !== id);
    setAccounts(filtered);
    if (activeAccountId === id && filtered.length > 0) {
      setActiveAccountId(filtered[0].id);
    }
  };

  const handleResetAccount = (id: string) => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, balance: a.initialBalance, isBust: false, bustDate: undefined }
          : a
      )
    );
  };

  const handleMarkBustAccount = (id: string) => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              isBust: true,
              bustDate: new Date().toISOString().slice(0, 10),
            }
          : a
      )
    );
  };

  // Handle Add Trade
  const handleAddTrade = (newTrade: Trade) => {
    const updated = [newTrade, ...trades];
    setTrades(updated);

    // Update current active account balance if trade is closed
    if (newTrade.pnlDollar && newTrade.result !== 'OPEN') {
      const targetAccId = newTrade.accountId || activeAccountId;
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id === targetAccId) {
            const newBal = acc.balance + newTrade.pnlDollar!;
            return {
              ...acc,
              balance: newBal,
            };
          }
          return acc;
        })
      );

      // Also update risk settings accountBalance for sync
      setRiskSettings((prev) => ({
        ...prev,
        accountBalance: prev.accountBalance + newTrade.pnlDollar!,
      }));
    }
  };

  const handleBatchImportTrades = (newTrades: Trade[], targetAccountId: string) => {
    const formattedTrades = newTrades.map((t) => ({
      ...t,
      accountId: targetAccountId || activeAccountId || accounts[0]?.id || 'acc_main',
    }));

    setTrades((prev) => [...formattedTrades, ...prev]);

    const totalPnl = formattedTrades.reduce((sum, t) => sum + (t.pnlDollar || 0), 0);

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === targetAccountId) {
          const newBal = acc.balance + totalPnl;
          const floor = acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000));
          return {
            ...acc,
            balance: newBal,
            isBust: newBal <= floor,
            bustDate: newBal <= floor ? new Date().toISOString().slice(0, 10) : acc.bustDate,
          };
        }
        return acc;
      })
    );
  };

  // Handle Delete Trade
  // Removes the example trades shipped for guest mode (no balance changes: they were never real).
  const handleClearDemoTrades = () => setTrades((prev) => prev.filter((t) => !isDemoTrade(t)));

  const handleDeleteTrade = (id: string) => {
    const tradeToDelete = trades.find((t) => t.id === id);
    const updated = trades.filter((t) => t.id !== id);
    setTrades(updated);

    if (tradeToDelete && tradeToDelete.pnlDollar && tradeToDelete.result !== 'OPEN') {
      const targetAccId = tradeToDelete.accountId || activeAccountId || accounts[0]?.id || 'acc_main';
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id === targetAccId) {
            const newBal = acc.balance - tradeToDelete.pnlDollar!;
            const floor = acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000));
            return {
              ...acc,
              balance: newBal,
              isBust: newBal <= floor,
            };
          }
          return acc;
        })
      );
    }
  };

  // Handle Update Trade
  const handleUpdateTrade = (updatedTrade: Trade) => {
    const oldTrade = trades.find((t) => t.id === updatedTrade.id);

    setTrades((prev) => prev.map((t) => (t.id === updatedTrade.id ? updatedTrade : t)));

    if (oldTrade) {
      const oldPnl = oldTrade.result !== 'OPEN' ? oldTrade.pnlDollar || 0 : 0;
      const newPnl = updatedTrade.result !== 'OPEN' ? updatedTrade.pnlDollar || 0 : 0;
      const oldAccId = oldTrade.accountId || activeAccountId || accounts[0]?.id || 'acc_main';
      const newAccId = updatedTrade.accountId || activeAccountId || accounts[0]?.id || 'acc_main';

      setAccounts((prev) =>
        prev.map((acc) => {
          let updatedBal = acc.balance;
          if (acc.id === oldAccId && acc.id === newAccId) {
            updatedBal = acc.balance - oldPnl + newPnl;
          } else if (acc.id === oldAccId) {
            updatedBal = acc.balance - oldPnl;
          } else if (acc.id === newAccId) {
            updatedBal = acc.balance + newPnl;
          }

          if (updatedBal !== acc.balance) {
            const floor = acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000));
            return {
              ...acc,
              balance: updatedBal,
              isBust: updatedBal <= floor,
              bustDate: updatedBal <= floor ? new Date().toISOString().slice(0, 10) : acc.bustDate,
            };
          }
          return acc;
        })
      );
    }
  };

  // Sources Management
  const handleAddSource = (newSource: SourceItem) => {
    setSources((prev) => [newSource, ...prev]);
  };

  const handleToggleSourceActive = (id: string) => {
    setSources((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s))
    );
  };

  const handleDeleteSource = (id: string) => {
    setSources((prev) => prev.filter((s) => s.id !== id));
  };

  // Handle Chat Send
  const handleSendChatMessage = async (
    text: string,
    imagesBase64?: string[] | string,
    activeSources?: SourceItem[],
    responseMode: 'AUTO' | 'SHORT' | 'DEEP' = 'AUTO',
    imageTags?: string[]
  ) => {
    let imagesArray: string[] | undefined = undefined;
    if (Array.isArray(imagesBase64) && imagesBase64.length > 0) {
      imagesArray = imagesBase64;
    } else if (typeof imagesBase64 === 'string' && imagesBase64) {
      imagesArray = [imagesBase64];
    }

    const userMsg: ChatMessage = {
      id: `m_${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text,
      imageUrl: imagesArray?.[0],
      imageUrls: imagesArray,
      imageTags: imagesArray ? imagesArray.map((_, i) => imageTags?.[i] || 'AUTO') : undefined,
      attachedSources: activeSources?.map((s) => ({
        title: s.title,
        type: s.type,
        url: s.url,
      })),
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);

    // Sanitize past messages to avoid re-uploading massive base64 image strings in historical chat log payload
    const sanitizedHistory = updatedMessages.slice(-10).map((m) => ({
      id: m.id,
      sender: m.sender,
      text: m.text,
      timestamp: m.timestamp,
      attachedSources: m.attachedSources,
    }));

    try {
      const killZoneInfo = getCurrentKillZoneInfo();
      const metrics = calculateTradeMetrics(trades.filter((t) => !t.isDemo));
      const currentAcc = accounts.find((a) => a.id === activeAccountId);

      const response = await postApi('/api/chat', {
        messages: sanitizedHistory,
        imagesBase64: imagesArray,
        imageBase64: imagesArray?.[0],
        imageTags: imagesArray ? imagesArray.map((_, i) => imageTags?.[i] || 'AUTO') : undefined,
        mentorName: mentorProfile.name,
        personalityId: mentorProfile.personalityId,
        tone: resolveTone(mentorProfile),
        roleLock: mentorProfile.roleLock || 'AUTO',
        coreSources: mentorProfile.coreSources.filter((s) => s.isActive),
        sources: activeSources,
        mentorMemories: mentorProfile.memories,
        language: mentorProfile.language || 'sv',
        userTradeContext: {
          accountBalance: currentAcc ? currentAcc.balance : riskSettings.accountBalance,
          accountName: currentAcc?.name,
          killZoneStatus: killZoneInfo.activeZoneLabel,
          totalTrades: metrics.totalTrades,
          winRate: metrics.winRatePct,
        },
        userApiKey: userApiSettings.userApiKey,
        userId: currentUser?.uid || undefined,
        responseMode,
        riskSnapshot: buildRiskSnapshot(trades, riskSettings, currentAcc?.balance),
      });

      if (response.status === 403) {
        const errData = await response.json();
        if (errData.error === 'FREE_QUERIES_EXHAUSTED') {
          const limitMsg: ChatMessage = {
            id: `m_limit_${Date.now()}`,
            sender: 'assistant',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            text: '⚠️ **Dina 10 gratis provfrågor är förbrukade.**\n\nFör att fortsätta ställa frågor och använda AI-partnern helt kostnadsfritt, öppna **Inställningar (Kugghjulet)** -> **API & Åtkomst** och klistra in din egen gratis Gemini API-nyckel från Google AI Studio.',
          };
          setChatMessages((prev) => [...prev, limitMsg]);
          return;
        }
        throw new Error(errData.error || errData.message || 'Åtkomst nekad.');
      }

      if (!response.ok) {
        let serverErr = 'Kunde inte kontakta ICT AI Partner servern.';
        try {
          const errData = await response.json();
          if (errData?.error) serverErr = errData.error;
          else if (errData?.message) serverErr = errData.message;
        } catch {}
        throw new Error(serverErr);
      }

      const data = await response.json();

      if (data.freeQueriesRemaining !== undefined) {
        setUserApiSettings((prev) => ({
          ...prev,
          freeQueriesUsed: 10 - data.freeQueriesRemaining,
        }));
      }

      const aiMsg: ChatMessage = {
        id: `m_ai_${Date.now()}`,
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: data.text || 'Jag ber om ursäkt, jag kunde inte tolka frågan just nu.',
        mentorRole: data.role,
        responseMode: data.responseMode,
      };

      setChatMessages((prev) => [...prev, aiMsg]);
    } catch (error: any) {
      console.error('Chat API Error in frontend:', error);
      const messageText = error?.message && error.message !== 'Failed to fetch'
        ? `⚠️ ${error.message}`
        : '⚠️ Nätverksfel vid kommunikation med AI Partnern. Kontrollera din internetanslutning eller försök igen.';

      const errorMsg: ChatMessage = {
        id: `m_err_${Date.now()}`,
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: messageText,
      };
      setChatMessages((prev) => [...prev, errorMsg]);
    }
  };

  // Pre-fill Trade Logger from Chart Vision
  const handlePreFillTradeLogger = (analysisData: any) => {
    setPreFilledTradeData(analysisData);
    setActiveTab('journal');
  };

  // Export and Reset
  const handleExport = () => {
    storage.exportAllData();
  };

  const handleReset = () => {
    if (confirm('Vill du återställa appen till standard demo-data? Alla dina ändringar nollställs.')) {
      storage.resetToDefault();
    }
  };

  // Goals
  const handleAddGoal = (goal: GoalMilestone) => {
    setGoals([...goals, goal]);
  };

  const handleToggleGoalAchieved = (id: string) => {
    setGoals(
      goals.map((g) => (g.id === id ? { ...g, isAchieved: !g.isAchieved } : g))
    );
  };

  const handleSaveWeeklyReport = (report: WeeklyReport) => {
    setWeeklyReports([report, ...weeklyReports]);
  };

  const handleTriggerMindsetCheck = (reason: 'CHART_ANALYSIS' | 'INACTIVITY' | 'LOSS_COOL_DOWN' | 'MANUAL' | 'PRE_TRADE' = 'MANUAL') => {
    // If MANUAL or DISABLED mode, block ALL automatic popups completely!
    if (reason !== 'MANUAL') {
      if (
        disciplineSettings.disciplineMode === 'DISABLED' ||
        disciplineSettings.disciplineMode === 'MANUAL'
      ) {
        return;
      }
      if (snoozedUntil && Date.now() < snoozedUntil) {
        return;
      }
    }

    if (reason === 'CHART_ANALYSIS' && !disciplineSettings.triggerAfterChartAnalysis) return;
    if (reason === 'LOSS_COOL_DOWN' && !disciplineSettings.triggerAfterLoss) return;
    if (reason === 'PRE_TRADE' && !disciplineSettings.triggerPreTrade) return;

    setMindsetTriggerReason(reason);
    setIsMindsetModalOpen(true);
  };

  if (showLandingPage) {
    return (
      <LandingPage
        currentUser={currentUser}
        onEnterApp={() => setShowLandingPage(false)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />
    );
  }

  return (
    <div className="h-dvh bg-slate-950 text-slate-100 flex flex-col overflow-hidden font-sans selection:bg-cyan-400/30 selection:text-white">
      {/* RAD 1: Top Header (Logo on left, controls & settings on right) */}
      <Header
        riskSettings={riskSettings}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onOpenAccountManager={() => setIsAccountModalOpen(true)}
        onExportData={handleExport}
        onResetData={handleReset}
        onOpenMindsetCheck={() => handleTriggerMindsetCheck('MANUAL')}
        onOpenPreSession={() => setIsPreSessionModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenOnboarding={() => setIsOnboardingOpen(true)}
        onOpenManual={() => setIsManualOpen(true)}
        lastCheckTimestamp={lastCheckTimestamp}
        snoozedUntil={snoozedUntil}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenLanding={() => setShowLandingPage(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tradeCount={trades.filter((t) => !t.isDemo).length || trades.length}
        checkIntervalMinutes={disciplineSettings.inactivityMinutes || 30}
      />

      {/* Status bar: clock (SE + NY), session and next news (NY time) */}
      <LiveMacroTicker />

      {/* Workspace: tab content, plus the market panel on wide screens for chat and chart */}
      <div className="flex-1 min-h-0 flex">
      <main className={`flex-1 min-w-0 ${activeTab === 'chat' ? 'overflow-hidden' : 'overflow-y-auto pb-6'}`}>
        {activeTab === 'chat' && (
          <AIPartnerChat
            messages={chatMessages}
            onSendMessage={handleSendChatMessage}
            riskSettings={riskSettings}
            sources={sources}
            onAddSource={handleAddSource}
            onToggleSourceActive={handleToggleSourceActive}
            onDeleteSource={handleDeleteSource}
            mentorProfile={mentorProfile}
            onUpdateMentorProfile={setMentorProfile}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onTriggerMindsetCheck={handleTriggerMindsetCheck}
            compactMode={compactMode}
          />
        )}

        {activeTab === 'chart' && (
          <ChartAnalyzer
            onPreFillTradeLogger={handlePreFillTradeLogger}
            userApiSettings={userApiSettings}
            currentUser={currentUser}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onUpdateUserApiSettings={setUserApiSettings}
            onTriggerMindsetCheck={handleTriggerMindsetCheck}
            onOpenPreSession={() => setIsPreSessionModalOpen(true)}
            riskSnapshot={buildRiskSnapshot(trades, riskSettings, accounts.find((a) => a.id === activeAccountId)?.balance)}
            mentorTone={resolveTone(mentorProfile)}
          />
        )}

        {activeTab === 'journal' && (
          <TradeJournal
            trades={trades}
            onAddTrade={handleAddTrade}
            onUpdateTrade={handleUpdateTrade}
            onDeleteTrade={handleDeleteTrade}
            preFilledData={preFilledTradeData}
            accounts={accounts}
            activeAccountId={activeAccountId}
            disciplineSettings={disciplineSettings}
            onTriggerMindsetCheck={handleTriggerMindsetCheck}
            onOpenAutoImport={() => setIsAutoImportOpen(true)}
            onClearDemoTrades={handleClearDemoTrades}
            riskPerTradeDollar={((accounts.find((a) => a.id === activeAccountId)?.balance ?? riskSettings.accountBalance) * (riskSettings.maxRiskPerTradePct || 0)) / 100}
          />
        )}

        {activeTab === 'behavior' && (
          <BehavioralAnalytics
            trades={trades}
            onOpenPreSession={() => setIsPreSessionModalOpen(true)}
          />
        )}

        {activeTab === 'weekly' && (
          <WeeklyReview
            mentorTone={resolveTone(mentorProfile)}
            trades={trades}
            reports={weeklyReports}
            onSaveReport={handleSaveWeeklyReport}
            userApiSettings={userApiSettings}
            currentUser={currentUser}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onUpdateUserApiSettings={setUserApiSettings}
          />
        )}

        {activeTab === 'goals' && (
          <FinancialGoals
            riskSettings={riskSettings}
            onUpdateRiskSettings={setRiskSettings}
            goals={goals}
            onAddGoal={handleAddGoal}
            onToggleGoalAchieved={handleToggleGoalAchieved}
            trades={trades}
            accounts={accounts}
            activeAccountId={activeAccountId}
            language={mentorProfile.language || 'sv'}
          />
        )}
      </main>

      {(activeTab === 'chat' || activeTab === 'chart') && (
        <div className="hidden 2xl:flex">
          <MarketRail
            trades={trades}
            riskSettings={riskSettings}
            accountBalance={accounts.find((a) => a.id === activeAccountId)?.balance}
          />
        </div>
      )}
      </div>

      {/* Bottom tab bar on phones and tablets (tabs are in the header on large screens) */}
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} tradeCount={trades.filter((t) => !t.isDemo).length || trades.length} />

      {/* Mindset Check Popup Modal */}
      <MindsetCheckModal
        isOpen={isMindsetModalOpen}
        onClose={() => setIsMindsetModalOpen(false)}
        triggerReason={mindsetTriggerReason}
        disciplineMode={disciplineSettings.disciplineMode}
        onSnooze={() => {
          const snoozeMs = (disciplineSettings.inactivityMinutes || 30) * 60 * 1000;
          setSnoozedUntil(Date.now() + snoozeMs);
        }}
        onPassedCheck={() => {
          const now = Date.now();
          setLastCheckTimestamp(now);
          setSnoozedUntil(null);
          storage.saveLastCheckTimestamp(now);
          setActiveTab('journal');
        }}
      />

      {/* Pre-Session Routine Modal */}
      <PreSessionModal
        isOpen={isPreSessionModalOpen}
        onClose={() => setIsPreSessionModalOpen(false)}
        disciplineSettings={disciplineSettings}
        onCompletedRoutine={() => {
          const now = Date.now();
          setLastCheckTimestamp(now);
          storage.saveLastCheckTimestamp(now);
        }}
      />

      {/* Account Manager Modal */}
      <AccountManagerModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onSelectAccount={(id) => {
          setActiveAccountId(id);
          setIsAccountModalOpen(false);
        }}
        onAddAccount={handleAddAccount}
        onUpdateAccount={handleUpdateAccount}
        onDeleteAccount={handleDeleteAccount}
        onResetAccount={handleResetAccount}
        onMarkBustAccount={handleMarkBustAccount}
      />

      {/* Auto Import Trades from Screenshot Modal */}
      <AutoImportTradesModal
        isOpen={isAutoImportOpen}
        onClose={() => setIsAutoImportOpen(false)}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onImportTrades={handleBatchImportTrades}
        showToast={(msg) => alert(msg)}
      />

      {/* Settings & Mentor Core Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        mentorProfile={mentorProfile}
        onUpdateMentorProfile={setMentorProfile}
        riskSettings={riskSettings}
        onUpdateRiskSettings={setRiskSettings}
        disciplineSettings={disciplineSettings}
        onUpdateDisciplineSettings={setDisciplineSettings}
        trades={trades}
        userApiSettings={userApiSettings}
        onUpdateUserApiSettings={setUserApiSettings}
        currentUser={currentUser}
        compactMode={compactMode}
        onToggleCompactMode={handleToggleCompactMode}
      />

      {/* Firebase Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
      />

      {/* Interactive Onboarding Tour Modal */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenManual={() => setIsManualOpen(true)}
      />

      {/* Manual & Legal Disclaimer Modal */}
      <ManualModal
        isOpen={isManualOpen}
        onClose={() => setIsManualOpen(false)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
      />
    </div>
  );
}
