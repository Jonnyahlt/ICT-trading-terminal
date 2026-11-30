import { Trade, RiskSettings, GoalMilestone, WeeklyReport, ChatMessage, SourceItem, TradingAccount, MentorProfile, MentorMemory, UserApiSettings, DisciplineSettings, StudyLogItem, CustomPromptButton } from '../types';
import { initialTrades, initialRiskSettings, initialGoalMilestones, initialWeeklyReport, initialChatMessages } from '../data/mockData';

const KEYS = {
  TRADES: 'ict_partner_trades_v1',
  RISK: 'ict_partner_risk_v1',
  GOALS: 'ict_partner_goals_v1',
  WEEKLY: 'ict_partner_weekly_v1',
  CHAT: 'ict_partner_chat_v1',
  SOURCES: 'ict_partner_sources_v1',
  ACCOUNTS: 'ict_partner_accounts_v1',
  LAST_CHECK: 'ict_partner_last_check_v1',
  MENTOR_PROFILE: 'ict_partner_mentor_profile_v1',
  SESSION_SOURCES: 'ict_partner_session_sources_v1',
  API_SETTINGS: 'ict_partner_api_settings_v1',
  DISCIPLINE_SETTINGS: 'ict_partner_discipline_settings_v1',
  STUDY_LOGS: 'ict_partner_study_logs_v1',
  COMPACT_MODE: 'ict_partner_compact_mode_v1',
};

const initialDisciplineSettings: DisciplineSettings = {
  disciplineMode: 'STANDARD',
  triggerAfterChartAnalysis: true,
  triggerInactivityTimer: true,
  triggerAfterLoss: true,
  triggerPreTrade: false,
  inactivityMinutes: 30,
  enableTiltDetectionIndex: true,
  enablePreSessionChecklist: true,
  enablePreSessionMindsetProtocol: true,
  preSessionProtocolMinutes: 1,
};

const initialAccounts: TradingAccount[] = [
  {
    id: 'acc_main',
    name: 'Apex 50k Funded Account',
    balance: 52450,
    initialBalance: 50000,
    currency: '$',
    isBust: false,
    createdAt: new Date().toISOString().slice(0, 10),
  },
  {
    id: 'acc_crypto',
    name: 'Personal Crypto Futures',
    balance: 10000,
    initialBalance: 10000,
    currency: '$',
    isBust: false,
    createdAt: new Date().toISOString().slice(0, 10),
  },
];

export const defaultCustomPromptButtons: CustomPromptButton[] = [
  {
    id: 'btn_ict_protocol',
    label: '⚡ 4-Point Protocol',
    templateText: `1. HTF NARRATIVE: (e.g. "1D Bearish, DOL = HTF Monthly FVG at 26,800")
2. TIME & KILL ZONE: (e.g. "15:52 svensk tid, NY AM Kill Zone – Macro 2")
3. LIQUIDITY SWEEP: (e.g. "London Low swept at 15:31")
4. CHART SCREENSHOT: (1m/5m chart with visible FVG/OB zones)`,
    enabled: true,
  },
  {
    id: 'btn_quick_bias',
    label: '🎯 Quick Bias & DOL',
    templateText: `1. CURRENT BIAS: (Bullish / Bearish / Neutral)
2. KEY PD-ARRAY: (FVG / IFVG / BPR / Order Block)
3. TARGET (DOL): (PDH / PDL / EQH / EQL / BSL / SSL)`,
    enabled: true,
  },
];

const initialMentorProfile: MentorProfile = {
  name: 'ICT Mentor',
  title: 'Mentorteam',
  roleLock: 'AUTO',
  tone: 'PRO',
  coreSources: [
    {
      id: 'core_src_1',
      title: 'Min Huvud-Tradingplan (KÄRNA)',
      type: 'TEXT',
      content: `KÄRNREGLER FÖR TRADING:
1. Trada ENDAST under London Open (02-05 NY / 08-11 svensk tid) eller NY AM Kill Zone (08:30-11 NY / 14:30-17 svensk tid; NY AM Silver Bullet 10-11 NY).
2. Kräver alltid BSL/SSL Sweep på 15m/1h innan entry söks på 1m/5m.
3. Klart Displacement genom Market Structure Shift (MSS).
4. Sök FVG eller Order Block i Discount (om Long) eller Premium (om Short).
5. Max risk: 1% per trade. Max 2 trades per dag.
6. Om 2 förluster i rad -> Stäng ner plattformen resten av dagen!`,
      createdAt: new Date().toISOString().slice(0, 10),
      isActive: true,
    },
    {
      id: 'core_src_2',
      title: 'TradingView NQ1! Chart Reference',
      type: 'URL',
      content: 'Direktlänk till min primära NQ1! analyschart på TradingView för att stämma av HTF bias.',
      url: 'https://www.tradingview.com/chart/',
      createdAt: new Date().toISOString().slice(0, 10),
      isActive: true,
    },
  ],
  // Memories are learned from the user's own trades and chats; no example entries.
  memories: [
  ],
  customButtons: defaultCustomPromptButtons,
};

const initialSources: SourceItem[] = [
  {
    id: 'src_1',
    title: 'Min Personliga ICT Tradingplan 2026',
    type: 'TEXT',
    content: `REGLER FÖR ENTRY:
1. Trada ENDAST under London Open (02-05 NY / 08-11 svensk tid) eller NY AM Kill Zone (08:30-11 NY / 14:30-17 svensk tid; NY AM Silver Bullet 10-11 NY).
2. Kräver alltid BSL/SSL Sweep på 15m/1h innan entry söks på 1m/5m.
3. Klart Displacement genom Market Structure Shift (MSS).
4. Sök FVG eller Order Block i Discount (om Long) eller Premium (om Short).
5. Max risk: 1% per trade. Max 2 trades per dag.
6. Om 2 förluster i rad -> Stäng ner plattformen resten av dagen!`,
    createdAt: new Date().toISOString().slice(0, 10),
    isActive: true,
  },
  {
    id: 'src_2',
    title: 'TradingView NQ1! Chart Reference',
    type: 'URL',
    content: 'Direktlänk till min primära NQ1! analyschart på TradingView för att stämma av HTF bias.',
    url: 'https://www.tradingview.com/chart/',
    createdAt: new Date().toISOString().slice(0, 10),
    isActive: false,
  },
];

export const storage = {
  getTrades: (): Trade[] => {
    try {
      const data = localStorage.getItem(KEYS.TRADES);
      return data ? JSON.parse(data) : initialTrades;
    } catch {
      return initialTrades;
    }
  },
  saveTrades: (trades: Trade[]) => {
    try {
      localStorage.setItem(KEYS.TRADES, JSON.stringify(trades));
    } catch (err) {
      console.warn('Gick inte att spara trades i localStorage:', err);
    }
  },

  getRiskSettings: (): RiskSettings => {
    try {
      const data = localStorage.getItem(KEYS.RISK);
      return data ? JSON.parse(data) : initialRiskSettings;
    } catch {
      return initialRiskSettings;
    }
  },
  saveRiskSettings: (settings: RiskSettings) => {
    try {
      localStorage.setItem(KEYS.RISK, JSON.stringify(settings));
    } catch (err) {
      console.warn('Gick inte att spara riskinställningar:', err);
    }
  },

  getGoals: (): GoalMilestone[] => {
    try {
      const data = localStorage.getItem(KEYS.GOALS);
      return data ? JSON.parse(data) : initialGoalMilestones;
    } catch {
      return initialGoalMilestones;
    }
  },
  saveGoals: (goals: GoalMilestone[]) => {
    try {
      localStorage.setItem(KEYS.GOALS, JSON.stringify(goals));
    } catch (err) {
      console.warn('Gick inte att spara mål:', err);
    }
  },

  getWeeklyReports: (): WeeklyReport[] => {
    try {
      const data = localStorage.getItem(KEYS.WEEKLY);
      return data ? JSON.parse(data) : [initialWeeklyReport];
    } catch {
      return [initialWeeklyReport];
    }
  },
  saveWeeklyReports: (reports: WeeklyReport[]) => {
    try {
      localStorage.setItem(KEYS.WEEKLY, JSON.stringify(reports));
    } catch (err) {
      console.warn('Gick inte att spara veckorapporter:', err);
    }
  },

  getChatMessages: (): ChatMessage[] => {
    try {
      const data = localStorage.getItem(KEYS.CHAT);
      if (!data) return initialChatMessages;
      const parsed: ChatMessage[] = JSON.parse(data);
      const now = Date.now();
      const FORTY_EIGHT_HOURS = 48 * 60 * 60 * 1000;

      // Filter out images attached to chat messages older than 48 hours
      return parsed.map((msg) => {
        let msgTime = now;
        if (msg.timestamp) {
          const t = new Date(msg.timestamp).getTime();
          if (!isNaN(t)) msgTime = t;
        }

        const isOlderThan48h = (now - msgTime) > FORTY_EIGHT_HOURS;
        if (isOlderThan48h) {
          return {
            ...msg,
            imageUrl: undefined,
            imageUrls: undefined,
          };
        }
        return msg;
      });
    } catch {
      return initialChatMessages;
    }
  },
  saveChatMessages: (messages: ChatMessage[]) => {
    try {
      const now = Date.now();
      const FORTY_EIGHT_HOURS = 48 * 60 * 60 * 1000;

      // Clean images from messages older than 48h and strip heavy base64 strings to keep database/storage light
      const sanitized = messages.slice(-50).map((msg) => {
        let msgTime = now;
        if (msg.timestamp) {
          const t = new Date(msg.timestamp).getTime();
          if (!isNaN(t)) msgTime = t;
        }

        const isOlderThan48h = (now - msgTime) > FORTY_EIGHT_HOURS;
        let imageUrl = isOlderThan48h ? undefined : msg.imageUrl;
        let imageUrls = isOlderThan48h ? undefined : msg.imageUrls;

        if (imageUrl && imageUrl.startsWith('data:image/') && imageUrl.length > 2000) {
          imageUrl = undefined;
        }
        if (imageUrls) {
          imageUrls = imageUrls.map((u) => (u.startsWith('data:image/') && u.length > 2000 ? '' : u)).filter(Boolean);
          if (imageUrls.length === 0) imageUrls = undefined;
        }

        let attachedSources = msg.attachedSources;
        if (attachedSources) {
          attachedSources = attachedSources.map((s) => ({
            title: s.title,
            type: s.type,
            url: s.url,
          }));
        }

        return {
          ...msg,
          imageUrl,
          imageUrls,
          attachedSources,
        };
      });

      localStorage.setItem(KEYS.CHAT, JSON.stringify(sanitized));
    } catch (err) {
      console.warn('Lokal lagring full vid sparande av chattmeddelanden:', err);
      try {
        // Fallback: save text-only messages
        const textOnly = messages.slice(-15).map((m) => ({
          id: m.id,
          sender: m.sender,
          text: m.text ? m.text.slice(0, 1000) : '',
          timestamp: m.timestamp,
        }));
        localStorage.setItem(KEYS.CHAT, JSON.stringify(textOnly));
      } catch (e) {
        console.error('Kunde inte spara chatthistorik i localStorage:', e);
      }
    }
  },

  getSources: (): SourceItem[] => {
    try {
      const data = localStorage.getItem(KEYS.SOURCES);
      return data ? JSON.parse(data) : initialSources;
    } catch {
      return initialSources;
    }
  },
  saveSources: (sources: SourceItem[]) => {
    try {
      const sanitized = sources.map((s) => {
        if (s.content && s.content.includes('data:image/') && s.content.length > 20000) {
          return { ...s, content: `[Visuell bildkälla sparad: "${s.title || 'Bifogad Bild'}"]` };
        }
        return s;
      });
      localStorage.setItem(KEYS.SOURCES, JSON.stringify(sanitized));
    } catch (err) {
      console.warn('Gick inte att spara källor i localStorage:', err);
    }
  },

  getAccounts: (): TradingAccount[] => {
    try {
      const data = localStorage.getItem(KEYS.ACCOUNTS);
      return data ? JSON.parse(data) : initialAccounts;
    } catch {
      return initialAccounts;
    }
  },
  saveAccounts: (accounts: TradingAccount[]) => {
    try {
      localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(accounts));
    } catch (err) {
      console.warn('Gick inte att spara konton:', err);
    }
  },

  getLastCheckTimestamp: (): number | null => {
    try {
      const data = localStorage.getItem(KEYS.LAST_CHECK);
      return data ? parseInt(data, 10) : null;
    } catch {
      return null;
    }
  },
  saveLastCheckTimestamp: (ts: number) => {
    try {
      localStorage.setItem(KEYS.LAST_CHECK, ts.toString());
    } catch (err) {
      console.warn('Gick inte att spara check-timestamp:', err);
    }
  },

  getMentorProfile: (): MentorProfile => {
    try {
      const data = localStorage.getItem(KEYS.MENTOR_PROFILE);
      if (!data) return initialMentorProfile;
      const parsed: MentorProfile = JSON.parse(data);
      if (!parsed.customButtons || parsed.customButtons.length === 0) {
        parsed.customButtons = defaultCustomPromptButtons;
      }
      return parsed;
    } catch {
      return initialMentorProfile;
    }
  },
  saveMentorProfile: (profile: MentorProfile) => {
    try {
      const sanitizedProfile = {
        ...profile,
        coreSources: (profile.coreSources || []).map((s) => {
          if (s.content && s.content.includes('data:image/') && s.content.length > 20000) {
            return { ...s, content: `[Visuell bildkälla sparad: "${s.title || 'Bifogad Bild'}"]` };
          }
          return s;
        }),
      };
      localStorage.setItem(KEYS.MENTOR_PROFILE, JSON.stringify(sanitizedProfile));
    } catch (err) {
      console.warn('Gick inte att spara mentor-profil:', err);
    }
  },

  getSessionSources: (): SourceItem[] => {
    try {
      const data = localStorage.getItem(KEYS.SESSION_SOURCES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },
  saveSessionSources: (sources: SourceItem[]) => {
    try {
      const sanitized = sources.map((s) => {
        if (s.content && s.content.includes('data:image/') && s.content.length > 20000) {
          return { ...s, content: `[Visuell bildkälla sparad: "${s.title || 'Bifogad Bild'}"]` };
        }
        return s;
      });
      localStorage.setItem(KEYS.SESSION_SOURCES, JSON.stringify(sanitized));
    } catch (err) {
      console.warn('Gick inte att spara session-källor:', err);
    }
  },

  getUserApiSettings: (): UserApiSettings => {
    try {
      const data = localStorage.getItem(KEYS.API_SETTINGS);
      return data ? JSON.parse(data) : { freeQueriesUsed: 0 };
    } catch {
      return { freeQueriesUsed: 0 };
    }
  },
  saveUserApiSettings: (settings: UserApiSettings) => {
    try {
      localStorage.setItem(KEYS.API_SETTINGS, JSON.stringify(settings));
    } catch (err) {
      console.warn('Gick inte att spara API-inställningar:', err);
    }
  },

  getCompactMode: (): boolean => {
    try {
      const val = localStorage.getItem(KEYS.COMPACT_MODE);
      if (val !== null) return val === 'true';
      const apiData = localStorage.getItem(KEYS.API_SETTINGS);
      if (apiData) {
        const parsed = JSON.parse(apiData);
        return Boolean(parsed?.compactMode);
      }
      return false;
    } catch {
      return false;
    }
  },
  saveCompactMode: (enabled: boolean) => {
    try {
      localStorage.setItem(KEYS.COMPACT_MODE, enabled ? 'true' : 'false');
    } catch (err) {
      console.warn('Gick inte att spara kompakt läge:', err);
    }
  },

  getDisciplineSettings: (): DisciplineSettings => {
    try {
      const data = localStorage.getItem(KEYS.DISCIPLINE_SETTINGS);
      return data ? JSON.parse(data) : initialDisciplineSettings;
    } catch {
      return initialDisciplineSettings;
    }
  },
  saveDisciplineSettings: (settings: DisciplineSettings) => {
    try {
      localStorage.setItem(KEYS.DISCIPLINE_SETTINGS, JSON.stringify(settings));
    } catch (err) {
      console.warn('Gick inte att spara disciplininställningar:', err);
    }
  },

  getStudyLogs: (): StudyLogItem[] => {
    try {
      const data = localStorage.getItem(KEYS.STUDY_LOGS);
      return data ? JSON.parse(data) : [
        { id: 'log_1', date: new Date().toISOString().slice(0, 10), hours: 12, topic: 'ICT 2022 Mentorship & Core Concepts', notes: 'Studerat FVG, Order Blocks och Silver Bullet klockslag.' },
      ];
    } catch {
      return [];
    }
  },
  saveStudyLogs: (logs: StudyLogItem[]) => {
    try {
      localStorage.setItem(KEYS.STUDY_LOGS, JSON.stringify(logs));
    } catch (err) {
      console.warn('Gick inte att spara studieloggar:', err);
    }
  },

  exportAllData: () => {
    const backup = {
      trades: storage.getTrades(),
      risk: storage.getRiskSettings(),
      goals: storage.getGoals(),
      weekly: storage.getWeeklyReports(),
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ict_trading_partner_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  resetToDefault: () => {
    localStorage.removeItem(KEYS.TRADES);
    localStorage.removeItem(KEYS.RISK);
    localStorage.removeItem(KEYS.GOALS);
    localStorage.removeItem(KEYS.WEEKLY);
    localStorage.removeItem(KEYS.CHAT);
    window.location.reload();
  },
};
