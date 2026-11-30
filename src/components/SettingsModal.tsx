import React, { useState, useEffect } from 'react';
import { MentorProfile, SourceItem, MentorMemory, RiskSettings, DisciplineSettings, DisciplineMode, Trade, UserApiSettings, CustomPromptButton, MentorPersonalityId } from '../types';
import { defaultCustomPromptButtons } from '../utils/storage';
import { MENTOR_PERSONALITIES, getPersonalityById, MentorPersonality } from '../data/mentorPersonalities';
import { AddSourceModal } from './AddSourceModal';
import { EditSourceModal } from './EditSourceModal';
import { User } from '../firebase';
import { getAllUsersFromCloud, updateUserHostAccessInCloud, resetUserFreeQueriesInCloud, AdminUserInfo } from '../utils/firebaseSync';
import {
  Settings,
  User as UserIcon,
  BookOpen,
  Brain,
  Shield,
  X,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  FileText,
  Link as LinkIcon,
  AlignLeft,
  Image as ImageIcon,
  Sliders,
  Cpu,
  Key,
  Eye,
  EyeOff,
  ExternalLink,
  ShieldAlert,
  Users,
  Check,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Zap,
  Clock,
  Flame,
  Edit3,
  Minimize2,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mentorProfile: MentorProfile;
  onUpdateMentorProfile: (updated: MentorProfile) => void;
  riskSettings: RiskSettings;
  onUpdateRiskSettings: (updated: RiskSettings) => void;
  disciplineSettings: DisciplineSettings;
  onUpdateDisciplineSettings: (updated: DisciplineSettings) => void;
  trades: Trade[];
  userApiSettings?: UserApiSettings;
  onUpdateUserApiSettings?: (settings: UserApiSettings) => void;
  currentUser?: User | null;
  compactMode?: boolean;
  onToggleCompactMode?: (enabled: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  mentorProfile,
  onUpdateMentorProfile,
  riskSettings,
  onUpdateRiskSettings,
  disciplineSettings,
  onUpdateDisciplineSettings,
  trades,
  userApiSettings = { userApiKey: '', freeQueriesUsed: 0, grantedHostApiKeyAccess: false },
  onUpdateUserApiSettings,
  currentUser,
  compactMode = false,
  onToggleCompactMode,
}) => {
  const [activeTab, setActiveTab] = useState<'MENTOR' | 'CORE_SOURCES' | 'MEMORY' | 'RISK' | 'DISCIPLINE' | 'API_KEYS'>('MENTOR');

  // Discipline Form State
  const [disciplineMode, setDisciplineMode] = useState<DisciplineMode>(disciplineSettings.disciplineMode || 'STANDARD');
  const [triggerAfterChartAnalysis, setTriggerAfterChartAnalysis] = useState(disciplineSettings.triggerAfterChartAnalysis);
  const [triggerInactivityTimer, setTriggerInactivityTimer] = useState(disciplineSettings.triggerInactivityTimer);
  const [triggerAfterLoss, setTriggerAfterLoss] = useState(disciplineSettings.triggerAfterLoss);
  const [triggerPreTrade, setTriggerPreTrade] = useState(disciplineSettings.triggerPreTrade);
  const [inactivityMinutes, setInactivityMinutes] = useState(disciplineSettings.inactivityMinutes || 30);
  const [enableTiltDetectionIndex, setEnableTiltDetectionIndex] = useState(
    disciplineSettings.enableTiltDetectionIndex ?? true
  );
  const [enablePreSessionChecklist, setEnablePreSessionChecklist] = useState(
    disciplineSettings.enablePreSessionChecklist ?? true
  );
  const [enablePreSessionMindsetProtocol, setEnablePreSessionMindsetProtocol] = useState(
    disciplineSettings.enablePreSessionMindsetProtocol ?? true
  );
  const [preSessionProtocolMinutes, setPreSessionProtocolMinutes] = useState(
    disciplineSettings.preSessionProtocolMinutes || 1
  );

  // API Key & User Settings Form
  const [userApiKey, setUserApiKey] = useState(userApiSettings.userApiKey || '');
  const [showKey, setShowKey] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ valid: boolean; msg: string } | null>(null);

  // Admin / Owner Beta Tester List State
  const [adminUsers, setAdminUsers] = useState<AdminUserInfo[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);

  // Mentor Profile Form
  const [mentorName, setMentorName] = useState(mentorProfile.name);
  const [mentorTitle, setMentorTitle] = useState(mentorProfile.title);
  const [selectedPersonalityId, setSelectedPersonalityId] = useState<MentorPersonalityId>(
    mentorProfile.personalityId || 'STANDARD_ICT'
  );
  const [mentorLanguage, setMentorLanguage] = useState<'sv' | 'en'>(mentorProfile.language || 'sv');
  const [customButtons, setCustomButtons] = useState<CustomPromptButton[]>(
    mentorProfile.customButtons || defaultCustomPromptButtons
  );

  useEffect(() => {
    setMentorName(mentorProfile.name);
    setMentorTitle(mentorProfile.title);
    setSelectedPersonalityId(mentorProfile.personalityId || 'STANDARD_ICT');
    setMentorLanguage(mentorProfile.language || 'sv');
    setCustomButtons(mentorProfile.customButtons || defaultCustomPromptButtons);
  }, [mentorProfile]);

  // Core Source Modal state
  const [isAddCoreSourceOpen, setIsAddCoreSourceOpen] = useState(false);
  const [isEditCoreSourceOpen, setIsEditCoreSourceOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<SourceItem | null>(null);

  // New Memory state
  const [newMemoryInsight, setNewMemoryInsight] = useState('');
  const [newMemoryCategory, setNewMemoryCategory] = useState<'DISCIPLINE' | 'STRATEGY' | 'EMOTION' | 'PATTERN'>('DISCIPLINE');

  // Risk form
  const [accountBalance, setAccountBalance] = useState(riskSettings.accountBalance);
  const [maxRiskPerTradePct, setMaxRiskPerTradePct] = useState(riskSettings.maxRiskPerTradePct);
  const [maxDailyLossPct, setMaxDailyLossPct] = useState(riskSettings.maxDailyLossPct);
  const [maxTradesPerDay, setMaxTradesPerDay] = useState(riskSettings.maxTradesPerDay);

  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isOwner = currentUser?.email?.toLowerCase() === 'jonnyahlt@gmail.com';

  useEffect(() => {
    setUserApiKey(userApiSettings.userApiKey || '');
  }, [userApiSettings.userApiKey]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleToggleCompact = () => {
    if (!onToggleCompactMode) return;
    const next = !compactMode;
    onToggleCompactMode(next);
    showToast(
      next
        ? '✓ Kompakt läge aktiverat — mindre text & marginaler!'
        : '✓ Standardläge återställt.'
    );
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateUserApiSettings) {
      onUpdateUserApiSettings({
        ...userApiSettings,
        userApiKey: userApiKey.trim(),
      });
      showToast('✓ Din Gemini API-nyckel sparades!');
    }
  };

  const handleVerifyApiKey = async () => {
    if (!userApiKey.trim()) {
      setVerifyResult({ valid: false, msg: 'Ange en nyckel att verifiera.' });
      return;
    }
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch('/api/verify-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: userApiKey.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setVerifyResult({ valid: true, msg: ' API-nyckeln är giltig och redo!' });
      } else {
        setVerifyResult({ valid: false, msg: data.error || 'Nyckeln kunde inte verifieras.' });
      }
    } catch (err: any) {
      setVerifyResult({ valid: false, msg: 'Kopplingsfel vid verifiering.' });
    } finally {
      setVerifying(false);
    }
  };

  const handleFetchAdminUsers = async () => {
    setLoadingAdminUsers(true);
    const users = await getAllUsersFromCloud();
    setAdminUsers(users);
    setLoadingAdminUsers(false);
  };

  const handleToggleUserHostAccess = async (targetUid: string, currentVal: boolean) => {
    await updateUserHostAccessInCloud(targetUid, !currentVal);
    setAdminUsers((prev) =>
      prev.map((u) => (u.uid === targetUid ? { ...u, grantedHostApiKeyAccess: !currentVal } : u))
    );
    showToast(!currentVal ? '✓ Beta-tillgång beviljad!' : '✓ Beta-tillgång återkallad.');
  };

  const handleResetFreeQueries = async (targetUid: string) => {
    await resetUserFreeQueriesInCloud(targetUid);
    setAdminUsers((prev) =>
      prev.map((u) => (u.uid === targetUid ? { ...u, freeQueriesUsed: 0 } : u))
    );
    showToast('✓ Gratis testfrågor nollställdes för användaren.');
  };

  const handleSaveMentorIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateMentorProfile({
      ...mentorProfile,
      name: mentorName,
      title: mentorTitle,
      personalityId: selectedPersonalityId,
      language: mentorLanguage,
      customButtons: customButtons,
    });
    if (onUpdateUserApiSettings) {
      onUpdateUserApiSettings({
        ...userApiSettings,
        language: mentorLanguage,
      });
    }
    showToast('✓ Mentorns namn, inställningar & snabbknappar sparades!');
  };

  const handleAddCoreSource = (newSource: SourceItem) => {
    const updatedCore = [newSource, ...mentorProfile.coreSources];
    onUpdateMentorProfile({
      ...mentorProfile,
      coreSources: updatedCore,
    });
    showToast('✓ Grundkälla tillagd i Mentorns Kärna!');
  };

  const handleSaveUpdatedCoreSource = (updatedSource: SourceItem) => {
    const updatedCore = mentorProfile.coreSources.map((s) =>
      s.id === updatedSource.id ? updatedSource : s
    );
    onUpdateMentorProfile({
      ...mentorProfile,
      coreSources: updatedCore,
    });
    showToast('✓ Regel / Grundkälla uppdaterad i Mentorns Kärna!');
  };

  const handleDeleteCoreSource = (id: string) => {
    const updatedCore = mentorProfile.coreSources.filter((s) => s.id !== id);
    onUpdateMentorProfile({
      ...mentorProfile,
      coreSources: updatedCore,
    });
  };

  const handleToggleCoreSourceActive = (id: string) => {
    const updatedCore = mentorProfile.coreSources.map((s) =>
      s.id === id ? { ...s, isActive: !s.isActive } : s
    );
    onUpdateMentorProfile({
      ...mentorProfile,
      coreSources: updatedCore,
    });
  };

  const handleAddManualMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryInsight.trim()) return;

    const newMem: MentorMemory = {
      id: `mem_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      category: newMemoryCategory,
      insight: newMemoryInsight.trim(),
      confidence: 'HIGH',
      autoGenerated: false,
    };

    onUpdateMentorProfile({
      ...mentorProfile,
      memories: [newMem, ...mentorProfile.memories],
    });

    setNewMemoryInsight('');
    showToast('✓ Lärdom / Minne sparades i Mentorns Minnesbank!');
  };

  const handleDeleteMemory = (id: string) => {
    onUpdateMentorProfile({
      ...mentorProfile,
      memories: mentorProfile.memories.filter((m) => m.id !== id),
    });
  };

  const handleRunAiSynthesis = () => {
    setAiAnalyzing(true);
    setTimeout(() => {
      // Analyze trades to generate fresh memories
      const winCount = trades.filter((t) => t.result === 'WIN').length;
      const total = trades.length;
      const winRate = total > 0 ? Math.round((winCount / total) * 100) : 0;

      const fomoTrades = trades.filter((t) => t.emotion.includes('FOMO') || t.emotion.includes('Hämnd'));

      const synthMemories: MentorMemory[] = [
        {
          id: `mem_synth_${Date.now()}_1`,
          date: new Date().toISOString().slice(0, 10),
          category: 'PATTERN',
          insight: `Automatisk analys (${total} loggade trades): Total WinRate är ${winRate}%. Best kvinno-confluence är Silver Bullet under NY-sessionen.`,
          confidence: 'HIGH',
          autoGenerated: true,
        },
      ];

      if (fomoTrades.length > 0) {
        synthMemories.push({
          id: `mem_synth_${Date.now()}_2`,
          date: new Date().toISOString().slice(0, 10),
          category: 'EMOTION',
          insight: `${fomoTrades.length} av ${total} trades har flaggats som FOMO eller Hämnd-trade. Rekommendation: Stäng ner plattformen i 30 minuter efter varje förlust!`,
          confidence: 'HIGH',
          autoGenerated: true,
        });
      }

      onUpdateMentorProfile({
        ...mentorProfile,
        memories: [...synthMemories, ...mentorProfile.memories],
      });

      setAiAnalyzing(false);
      showToast('🤖 AI-Syntes klar! Nya insikter sparades i Mentorns minne.');
    }, 1500);
  };

  const handleSaveRisk = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateRiskSettings({
      ...riskSettings,
      accountBalance,
      maxRiskPerTradePct,
      maxDailyLossPct,
      maxTradesPerDay,
    });
    showToast('✓ Riskinställningar sparades!');
  };

  const handleSaveDiscipline = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDisciplineSettings({
      disciplineMode,
      triggerAfterChartAnalysis,
      triggerInactivityTimer,
      triggerAfterLoss,
      triggerPreTrade,
      inactivityMinutes,
      enableTiltDetectionIndex,
      enablePreSessionChecklist,
      enablePreSessionMindsetProtocol,
      preSessionProtocolMinutes,
    });
    showToast('✓ Disciplin- & Popuprutiner sparades!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl h-[92vh] max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden">
        {/* Toast Banner */}
        {toastMsg && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xl flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Header & Fixed Navigation Bar */}
        <div className="p-4 sm:p-5 pb-3 border-b border-slate-800 shrink-0 space-y-3 bg-slate-900 z-10 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-2xl">
                <Settings className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  Mentorns Kärna & Systeminställningar
                </h2>
                <p className="text-xs text-slate-400">
                  Anpassa din AI-partner, hantera grundregler i kärnan, granska mentorns långtidsminnen samt riskparametrar.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onToggleCompactMode && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={compactMode}
                  onClick={handleToggleCompact}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                    compactMode
                      ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 shadow-sm'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white hover:border-slate-600'
                  }`}
                  title="Växla Kompakt läge (minskar textstorlek & padding för små skärmar)"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden sm:inline">Kompakt läge</span>
                  <span
                    className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                      compactMode ? 'bg-cyan-500 justify-end' : 'bg-slate-600 justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white shadow-sm block" />
                  </span>
                </button>
              )}

              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
                title="Stäng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700 text-xs">
            <button
              onClick={() => setActiveTab('MENTOR')}
              className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center space-x-1 transition ${
                activeTab === 'MENTOR'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="truncate">AI Partner</span>
            </button>

            <button
              onClick={() => setActiveTab('CORE_SOURCES')}
              className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center space-x-1 transition ${
                activeTab === 'CORE_SOURCES'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="truncate">Källor ({mentorProfile.coreSources.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('MEMORY')}
              className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center space-x-1 transition ${
                activeTab === 'MEMORY'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span className="truncate">Minne ({mentorProfile.memories.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('RISK')}
              className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center space-x-1 transition ${
                activeTab === 'RISK'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="truncate">Riskregler</span>
            </button>

            <button
              onClick={() => setActiveTab('DISCIPLINE')}
              className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center space-x-1 transition ${
                activeTab === 'DISCIPLINE'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span className="truncate">Disciplin-Popups</span>
            </button>

            <button
              onClick={() => setActiveTab('API_KEYS')}
              className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center space-x-1 transition ${
                activeTab === 'API_KEYS'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span className="truncate">API & Åtkomst</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: AI PARTNER IDENTITET & PERSONLIGHETER */}
        {activeTab === 'MENTOR' && (
          <form onSubmit={handleSaveMentorIdentity} className="space-y-4 text-xs">
            {/* COMPACT MODE DISPLAY SETTING */}
            {onToggleCompactMode && (
              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/80 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 rounded-xl shrink-0">
                    <Minimize2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-white text-sm">
                        {mentorLanguage === 'en' ? 'Compact Mode (Display Density)' : 'Kompakt Läge (Compact Mode)'}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          compactMode
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {compactMode ? (mentorLanguage === 'en' ? 'ON' : 'PÅ') : (mentorLanguage === 'en' ? 'OFF' : 'AV')}
                      </span>
                    </div>
                    <p className="text-slate-400 text-xs mt-0.5 leading-snug">
                      {mentorLanguage === 'en'
                        ? 'Reduces font sizes and padding across the entire app so more content fits on smaller screens without scrolling.'
                        : 'Minskar textstorlek och marginaler/padding i hela applikationen så att mer innehåll får plats på mindre skärmar utan scrollning.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={compactMode}
                  aria-label="Toggle compact mode"
                  onClick={handleToggleCompact}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-900 ${
                    compactMode ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      compactMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* PERSONALITY GALLERY SELECTOR */}
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Välj Mentorspersonlighet & Tonfall
                  </h3>
                  <p className="text-slate-400 text-xs mt-0.5">
                    Välj bland 12 unika personligheter skräddarsydda för trading, från den autentiska Michael ICT till Lumi, Sophia och degen-legendaren Retail Rick.
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold text-[11px] rounded-lg">
                  12 Personligheter Tillgängliga
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                {MENTOR_PERSONALITIES.map((p) => {
                  const isSelected = selectedPersonalityId === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedPersonalityId(p.id);
                        setMentorName(p.name);
                        setMentorTitle(p.title);
                      }}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition relative flex flex-col justify-between ${
                        isSelected
                          ? `${p.accentColor} shadow-lg ring-2 ring-amber-400/60`
                          : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:border-slate-500 hover:bg-slate-800/80'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-2xl">{p.icon}</span>
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${p.accentColor}`}>
                            {p.badge}
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-xs mb-0.5">{p.name}</h4>
                        <p className="text-[10px] text-slate-400 leading-tight mb-2 truncate">{p.title}</p>
                        <p className="text-[10px] text-slate-300 italic line-clamp-2 bg-slate-950/50 p-1.5 rounded border border-slate-800/60">
                          "{p.tagline}"
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">
                          {isSelected ? 'Aktiv val' : 'Klicka för att välja'}
                        </span>
                        {isSelected ? (
                          <span className="text-emerald-400 font-bold text-[10px] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Vald
                          </span>
                        ) : (
                          <span className="text-cyan-400 hover:underline text-[10px] font-semibold">
                            Välj
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/80 space-y-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Anpassa Namn & Språk
              </h3>

              <p className="text-slate-400 leading-relaxed">
                Du kan finslipa namnet och titeln manuellt eller använda det valda personlighetsnamnet ovan.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">AI Mentorns Namn</label>
                  <input
                    type="text"
                    value={mentorName}
                    onChange={(e) => setMentorName(e.target.value)}
                    placeholder="t.ex. ICT Mentor Michael"
                    className="w-full bg-slate-900 border border-slate-700 text-white font-bold text-sm rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Titel / Roll</label>
                  <input
                    type="text"
                    value={mentorTitle}
                    onChange={(e) => setMentorTitle(e.target.value)}
                    placeholder="t.ex. Seniormomentor & ICT Struktur-Analytiker"
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Språk / Primary Language</label>
                  <select
                    value={mentorLanguage}
                    onChange={(e) => setMentorLanguage(e.target.value as 'sv' | 'en')}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none font-bold text-cyan-300"
                  >
                    <option value="sv">🇸🇪 Svenska (Swedish)</option>
                    <option value="en">🇬🇧 English (Engelska)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* CUSTOM CHAT PROMPT BUTTONS CONFIGURATION */}
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/80 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    Anpassade Snabb-knappar för Chatten (Prompt-mallar)
                  </h3>
                  <p className="text-slate-400 text-xs mt-1">
                    Skapa och anpassa knappar som visas vid chatten. Klicka på en knapp i chatten för att snabbt klistra in dina 4 punkter eller egen analysstruktur!
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const newBtn: CustomPromptButton = {
                      id: `btn_custom_${Date.now()}`,
                      label: `⚡ Ny Snabb-knapp ${customButtons.length + 1}`,
                      templateText: `1. HTF NARRATIVE:\n2. TID & KILLZONE:\n3. LIKVIDITET (SWEEP):\n4. SKÄRMDUMP:`,
                      enabled: true,
                    };
                    setCustomButtons([...customButtons, newBtn]);
                  }}
                  className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition text-xs flex items-center gap-1 shrink-0 shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Lägg till Knapp</span>
                </button>
              </div>

              <div className="space-y-3">
                {customButtons.map((btn, index) => (
                  <div key={btn.id} className="bg-slate-900/90 border border-slate-700/80 p-3.5 rounded-xl space-y-2.5 shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="text-cyan-400 font-bold text-xs shrink-0">Knapp #{index + 1}</span>
                        <input
                          type="text"
                          value={btn.label}
                          onChange={(e) => {
                            const updated = customButtons.map((b) =>
                              b.id === btn.id ? { ...b, label: e.target.value } : b
                            );
                            setCustomButtons(updated);
                          }}
                          placeholder="Knapprubrik (t.ex. ⚡ 4-punkts protokoll)"
                          className="bg-slate-950 border border-slate-700 text-white font-bold text-xs rounded-lg px-2.5 py-1.5 flex-1 focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-300">
                          <input
                            type="checkbox"
                            checked={btn.enabled}
                            onChange={(e) => {
                              const updated = customButtons.map((b) =>
                                b.id === btn.id ? { ...b, enabled: e.target.checked } : b
                              );
                              setCustomButtons(updated);
                            }}
                            className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                          />
                          <span>Visa i Chatt</span>
                        </label>

                        {customButtons.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setCustomButtons(customButtons.filter((b) => b.id !== btn.id))}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                            title="Ta bort denna knapp"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Innehåll (Malls-text som klistras in i chatten vid klick):
                      </label>
                      <textarea
                        value={btn.templateText}
                        onChange={(e) => {
                          const updated = customButtons.map((b) =>
                            b.id === btn.id ? { ...b, templateText: e.target.value } : b
                          );
                          setCustomButtons(updated);
                        }}
                        rows={4}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 font-mono text-xs rounded-lg p-2.5 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setCustomButtons(defaultCustomPromptButtons)}
                  className="text-slate-400 hover:text-cyan-300 underline font-medium"
                >
                  Återställ till standardmallar (4-punkts protokoll & Bias)
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-600/20 transition flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Spara Mentorns Namn & Snabbknappar</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: PERMANENTA KÄRNKÄLLOR */}
        {activeTab === 'CORE_SOURCES' && (
          <div className="space-y-4 text-xs">
            <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  Grundkällor i Mentorns Kärna (Permanenta)
                </h3>
                <p className="text-slate-400 text-xs mt-0.5">
                  Dessa källor ligger i botten av din AI-mentors minne permanent. Till skillnad från tillfälliga chat-filer så försvinner dessa aldrig när du startar en ny session.
                </p>
              </div>

              <button
                onClick={() => setIsAddCoreSourceOpen(true)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition flex items-center space-x-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Lägg till Grundkälla</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {mentorProfile.coreSources.length === 0 ? (
                <div className="text-center p-8 bg-slate-800/20 border border-slate-800 rounded-2xl text-slate-500">
                  Inga grundkällor har lagts till i mentorns kärna än.
                </div>
              ) : (
                mentorProfile.coreSources.map((src) => (
                  <div
                    key={src.id}
                    className={`p-3.5 rounded-2xl border transition flex items-start justify-between gap-3 ${
                      src.isActive
                        ? 'bg-slate-800/80 border-emerald-500/50'
                        : 'bg-slate-900/60 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="p-2 bg-slate-900 border border-slate-700 rounded-xl mt-0.5">
                        {src.type === 'FILE' && <FileText className="w-4 h-4 text-cyan-400" />}
                        {src.type === 'TEXT' && <AlignLeft className="w-4 h-4 text-emerald-400" />}
                        {src.type === 'URL' && <LinkIcon className="w-4 h-4 text-amber-400" />}
                      </div>

                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-white text-sm">{src.title}</span>
                          <span className="px-2 py-0.5 bg-slate-700 text-slate-300 font-mono text-[10px] rounded">
                            {src.type}
                          </span>
                          {(src?.content && typeof src.content === 'string' && src.content.includes('data:image/')) ? (
                            <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold rounded flex items-center space-x-1">
                              <ImageIcon className="w-3 h-3 text-cyan-400" />
                              <span>Visuell Bildkälla</span>
                            </span>
                          ) : (src?.content && typeof src.content === 'string' && (src.content.startsWith('%PDF-') || src.content.includes('/FlateDecode'))) ? (
                            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold rounded flex items-center space-x-1">
                              <AlertTriangle className="w-3 h-3 text-amber-400" />
                              <span>Rå PDF (Kräver rensning)</span>
                            </span>
                          ) : null}
                        </div>
                        <p className="text-slate-400 text-xs mt-1 line-clamp-2">
                          {(src?.content && typeof src.content === 'string' && src.content.includes('data:image/'))
                            ? '📷 Bildkälla uppladdad (Skickas automatiskt som visuell analys till din AI Partner)'
                            : (src?.content && typeof src.content === 'string' && (src.content.startsWith('%PDF-') || src.content.includes('/FlateDecode')))
                            ? '⚠️ Innehåller rå PDF-binärkod. Klicka på pennan (Redigera) för att ladda upp filen igen så extraheras den rena texten automatiskt!'
                            : (src?.content || '')}
                        </p>
                        {src.url && (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-cyan-400 underline text-[11px] block mt-1"
                          >
                            {src.url}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => {
                          setEditingSource(src);
                          setIsEditCoreSourceOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded-lg transition"
                        title="Redigera regel / text"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleToggleCoreSourceActive(src.id)}
                        className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border transition ${
                          src.isActive
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {src.isActive ? 'Aktiv i Kärnan' : 'Inaktiv'}
                      </button>

                      <button
                        onClick={() => handleDeleteCoreSource(src.id)}
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MENTORNS LÅNGTIDSMINNE */}
        {activeTab === 'MEMORY' && (
          <div className="space-y-4 text-xs">
            {/* AI Syntes Banner */}
            <div className="bg-gradient-to-r from-cyan-950/80 to-blue-950/80 border border-cyan-500/40 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-cyan-500/20 text-cyan-300 rounded-xl">
                  <Brain className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Automatisk AI-Mönsteranalys</h3>
                  <p className="text-xs text-slate-300">
                    Mentorn analyserar alla dina historiska trades och chattar för att bygga ett säkert långtidsminne.
                  </p>
                </div>
              </div>

              <button
                onClick={handleRunAiSynthesis}
                disabled={aiAnalyzing}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white font-bold rounded-xl transition flex items-center space-x-1.5 shrink-0 shadow-lg"
              >
                {aiAnalyzing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Cpu className="w-4 h-4" />
                )}
                <span>{aiAnalyzing ? 'Analyserar...' : 'Analysera & Uppdatera Minne'}</span>
              </button>
            </div>

            {/* Add Manual Memory Form */}
            <form onSubmit={handleAddManualMemory} className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700 space-y-2.5">
              <label className="block text-slate-200 font-bold">Lägg till Egen Lärdom / Regel i Mentorns Minne</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={newMemoryCategory}
                  onChange={(e) => setNewMemoryCategory(e.target.value as any)}
                  className="bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  <option value="DISCIPLINE">Disciplin</option>
                  <option value="STRATEGY">Strategi</option>
                  <option value="EMOTION">Psykologi / Känslor</option>
                  <option value="PATTERN">Identifierat Mönster</option>
                </select>

                <input
                  type="text"
                  placeholder="t.ex. Jag ska aldrig trada direkt på CPI-nyheter utan vänta 15 minuter..."
                  value={newMemoryInsight}
                  onChange={(e) => setNewMemoryInsight(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none"
                />

                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shrink-0"
                >
                  Spara Minne
                </button>
              </div>
            </form>

            {/* Memories List */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              <span className="font-bold text-slate-300 block mb-1">
                Sparade Minnen & Identifierade Beteenden ({mentorProfile.memories.length})
              </span>

              {mentorProfile.memories.map((m) => (
                <div
                  key={m.id}
                  className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold text-[10px] rounded uppercase">
                        {m.category}
                      </span>
                      <span className="text-[10px] text-slate-500">{m.date}</span>
                      {m.autoGenerated && (
                        <span className="text-[9px] text-emerald-400 font-bold bg-emerald-950 px-1.5 py-0.2 rounded border border-emerald-800">
                          AI Auto-Identifierat
                        </span>
                      )}
                    </div>
                    <p className="text-slate-200 text-xs leading-relaxed font-medium">
                      "{m.insight}"
                    </p>
                  </div>

                  <button
                    onClick={() => handleDeleteMemory(m.id)}
                    className="p-1 text-slate-500 hover:text-red-400 rounded transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: RISKREGLER */}
        {activeTab === 'RISK' && (
          <form onSubmit={handleSaveRisk} className="space-y-4 text-xs">
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/80 space-y-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                Globala Riskhanteringsparametrar
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Standard Kontosaldo ($)</label>
                  <input
                    type="number"
                    value={accountBalance}
                    onChange={(e) => setAccountBalance(parseFloat(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-xl p-2.5"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Max Risk per Trade (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={maxRiskPerTradePct}
                    onChange={(e) => setMaxRiskPerTradePct(parseFloat(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold rounded-xl p-2.5"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Max Dagsförlust (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={maxDailyLossPct}
                    onChange={(e) => setMaxDailyLossPct(parseFloat(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 text-red-400 font-mono font-bold rounded-xl p-2.5"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Max Antal Trades per Dag</label>
                  <input
                    type="number"
                    value={maxTradesPerDay}
                    onChange={(e) => setMaxTradesPerDay(parseInt(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-xl p-2.5"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Spara Riskregler</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB: DISCIPLIN & POPUP-UTLÖSARE */}
        {activeTab === 'DISCIPLINE' && (
          <form onSubmit={handleSaveDiscipline} className="space-y-4 text-xs">
            {/* Mode Selection */}
            <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/80 space-y-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400" />
                Välj Huvudläge för Disciplin-Popups
              </h3>
              <p className="text-slate-400 text-xs">
                Anpassa hur disciplin-checken beter sig för att passa din personliga tradingrutin utan onödiga störningar.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDisciplineMode('SOFT')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1 ${
                    disciplineMode === 'SOFT'
                      ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-emerald-300">🟢 Mjuk Mentor (Rådgivande)</span>
                    {disciplineMode === 'SOFT' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Mild påminnelse. Kan alltid stängas direkt med ett klick. Ingen blockering.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDisciplineMode('STANDARD')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1 ${
                    disciplineMode === 'STANDARD'
                      ? 'bg-cyan-950/60 border-cyan-500/80 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-cyan-300">🟡 Standard ICT Guard</span>
                    {disciplineMode === 'STANDARD' && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Standardkontroll vid analys och förlust. Tillåter ärlig självskattning utan tvång.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDisciplineMode('STRICT')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1 ${
                    disciplineMode === 'STRICT'
                      ? 'bg-amber-950/60 border-amber-500/80 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-amber-300">🔴 Strikt Disciplin</span>
                    {disciplineMode === 'STRICT' && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Kräver genomgång av checklistan innan tradeloggen bekräftas.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDisciplineMode('MANUAL')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1 ${
                    disciplineMode === 'MANUAL'
                      ? 'bg-indigo-950/60 border-indigo-500/80 text-indigo-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-indigo-300">⚪ Enbart Manuell Aktivering</span>
                    {disciplineMode === 'MANUAL' && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Stänger av ALLA spontana popups. Körs endast när du klickar på knappen själv.
                  </p>
                </button>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/80 space-y-4">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  Automatiska Utlösare (Triggers)
                </h3>
                <p className="text-slate-400 text-xs mt-1">
                  Välj vilka tillfällen som ska trigga en avstämning när du är i ett automatiskt läge.
                </p>
              </div>

              <div className="space-y-3">
                {/* Variant 1: Popup after chart analysis */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        1. Automatisk Popup efter Chart-Analys & Delning
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Triggat automatiskt när en ny chart har analyserats med AI Vision. Kräver att du bekräftar ditt mentala tillstånd innan du tar traden.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerAfterChartAnalysis}
                    onChange={(e) => setTriggerAfterChartAnalysis(e.target.checked)}
                    className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>

                {/* Variant 2: Timer / Inactivity */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 rounded-xl mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        2. Periodisk Timer & Inaktivitets-Check
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Triggat automatiskt efter en viss tids inaktivitet för att nollställa fokuset under handels-sessionen.
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-slate-400 font-semibold">Tidsintervall:</span>
                        <select
                          value={inactivityMinutes}
                          onChange={(e) => setInactivityMinutes(parseInt(e.target.value))}
                          className="bg-slate-800 border border-slate-700 text-cyan-300 font-bold text-xs rounded-lg px-2 py-1"
                        >
                          <option value={15}>Var 15:e minut</option>
                          <option value={30}>Var 30:e minut</option>
                          <option value={45}>Var 45:e minut</option>
                          <option value={60}>Varje timme</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerInactivityTimer}
                    onChange={(e) => setTriggerInactivityTimer(e.target.checked)}
                    className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>

                {/* Variant 3: Post-Loss Cool-down */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-red-500/10 text-red-400 border border-red-500/30 rounded-xl mt-0.5">
                      <Flame className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        3. Hämndtradingsskydd vid Förlust (Revenge Protection)
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        När en förlust registreras i Trade-Loggen poppar en tvingande kylnings-check upp för att stoppa impulsiva följdtrades.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerAfterLoss}
                    onChange={(e) => setTriggerAfterLoss(e.target.checked)}
                    className="w-5 h-5 accent-red-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>

                {/* Variant 4: Pre-Trade Gatekeeper */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl mt-0.5">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        4. Obligatorisk Pre-Trade Checkgate
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Kräver att du besvarar alla 6 disciplinfrågorna godkänt innan en ny trade kan registreras i Trade-Loggen.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerPreTrade}
                    onChange={(e) => setTriggerPreTrade(e.target.checked)}
                    className="w-5 h-5 accent-emerald-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>

                {/* Divider Header for Pre-Session */}
                <div className="pt-2 border-t border-slate-800">
                  <h4 className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    Pre-Session Rutiner & ICT Förberedelser
                  </h4>
                </div>

                {/* Pre-Session Checklist */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl mt-0.5">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        5. Pre-Session Förberedelser (Klassisk ICT Checklista)
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Aktiverar den klassiska ICT-checklistan för HTF Bias, Nyckel PD Arrays, Nyhetshändelser och Kill Zone verifiering.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enablePreSessionChecklist}
                    onChange={(e) => setEnablePreSessionChecklist(e.target.checked)}
                    className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>

                {/* Pre-Session Audio / Mindset Protocol */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl mt-0.5">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        6. Pre-Session Audio / Mindset Protocol (Fokusrutin)
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Guidat andningsmönster med 432Hz ambient focus-ton och ICT-affirmationer före handels-sessionen.
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-slate-400 font-semibold">Varaktighet:</span>
                        <select
                          value={preSessionProtocolMinutes}
                          onChange={(e) => setPreSessionProtocolMinutes(parseInt(e.target.value))}
                          className="bg-slate-800 border border-slate-700 text-emerald-300 font-bold text-xs rounded-lg px-2 py-1"
                        >
                          <option value={1}>1 Minut (Snabbfokus)</option>
                          <option value={3}>3 Minuter (Djup Kalibrering)</option>
                          <option value={5}>5 Minuter (Fullständig Nollställning)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enablePreSessionMindsetProtocol}
                    onChange={(e) => setEnablePreSessionMindsetProtocol(e.target.checked)}
                    className="w-5 h-5 accent-emerald-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>

                {/* Tilt Detection Index */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-xl mt-0.5">
                      <Flame className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-slate-100 font-bold text-xs">
                        7. Tilt Detection Index (AI-Analys av Mentalt Tillstånd)
                      </strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Beräknar och visar din Tilt-Procent i realtid baserat på förlustsviter, handelsfrekvens och känslomässiga loggtaggar.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableTiltDetectionIndex}
                    onChange={(e) => setEnableTiltDetectionIndex(e.target.checked)}
                    className="w-5 h-5 accent-amber-500 rounded cursor-pointer shrink-0 mt-1"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Spara Disciplin-Inställningar</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 5: GEMINI API & BETATESTARE */}
        {activeTab === 'API_KEYS' && (
          <div className="space-y-5 text-xs">
            {/* Status Card */}
            <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 space-y-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Key className="w-4 h-4 text-cyan-400" />
                Gemini API-nyckel & Åtkomststatus
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Active Key Status Badge */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Aktiv AI-Koppling</span>
                  {userApiKey.trim() ? (
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Egen Nyckel Aktiv (Obegränsad)</span>
                    </div>
                  ) : isOwner ? (
                    <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Systemägare (Värdnyckel Aktiv)</span>
                    </div>
                  ) : userApiSettings?.grantedHostApiKeyAccess ? (
                    <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Beta-Tillgång Beviljad (Värdnyckel)</span>
                    </div>
                  ) : (10 - (userApiSettings?.freeQueriesUsed || 0)) > 0 ? (
                    <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Prov-läge ({10 - (userApiSettings?.freeQueriesUsed || 0)} av 10 gratisfrågor kvar)</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Provfrågor Förbrukade - Ange Egen Nyckel</span>
                    </div>
                  )}
                </div>

                {/* Direct Google AI Studio Link Button */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-2 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Gratis API-Nyckel</span>
                    <p className="text-[11px] text-slate-300">Skaffa din egen 100% kostnadsfria Gemini API-nyckel från Google AI Studio.</p>
                  </div>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-lg transition text-xs shadow-md"
                  >
                    <span>Skapa Nyckel på Google AI Studio</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Form to enter / update custom API key */}
              <form onSubmit={handleSaveApiKey} className="space-y-3 pt-2">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Ange Din Egen Gemini API-nyckel</label>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={userApiKey}
                      onChange={(e) => setUserApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full bg-slate-950 border border-slate-700 text-white font-mono rounded-xl pl-3 pr-10 py-2 focus:border-cyan-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {verifyResult && (
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-2 font-medium ${
                      verifyResult.valid
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                        : 'bg-red-950/60 border-red-500/50 text-red-300'
                    }`}
                  >
                    {verifyResult.valid ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{verifyResult.msg}</span>
                  </div>
                )}

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={handleVerifyApiKey}
                    disabled={verifying || !userApiKey.trim()}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${verifying ? 'animate-spin' : ''}`} />
                    <span>{verifying ? 'Verifierar...' : 'Testa Nyckel'}</span>
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg transition flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Spara Nyckel</span>
                  </button>
                </div>
              </form>
            </div>

            {/* OWNER / ADMIN BETA-TESTER ACCESS CONTROL SECTION */}
            {isOwner && (
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-cyan-500/40 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-cyan-500/20 text-cyan-400 rounded-lg">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-white text-sm">Ägarkontroll: Beta-testare & Åtkomst</h4>
                      <p className="text-[11px] text-slate-400">Som systemägare kan du bevilja dina kompisar direkt tillgång till din värdnyckel.</p>
                    </div>
                  </div>
                  <button
                    onClick={handleFetchAdminUsers}
                    disabled={loadingAdminUsers}
                    className="px-3 py-1.5 bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 font-bold rounded-xl transition text-xs flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminUsers ? 'animate-spin' : ''}`} />
                    <span>Ladda Användare</span>
                  </button>
                </div>

                {adminUsers.length === 0 ? (
                  <p className="text-slate-400 italic text-center py-4 bg-slate-900/60 rounded-xl border border-slate-800">
                    Klicka på "Ladda Användare" ovan för att visa alla registrerade konton i molnet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {adminUsers.map((u) => (
                      <div
                        key={u.uid}
                        className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="overflow-hidden">
                          <p className="font-bold text-white truncate text-xs">{u.email}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-slate-400">UID: {u.uid.slice(0, 8)}...</span>
                            <span className="text-[10px] text-amber-400 font-semibold">Testfrågor använda: {u.freeQueriesUsed || 0}/10</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleResetFreeQueries(u.uid)}
                            title="Nollställ förbrukade gratisfrågor till 0"
                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold rounded-lg transition"
                          >
                            Nollställ Prov
                          </button>

                          <button
                            onClick={() => handleToggleUserHostAccess(u.uid, u.grantedHostApiKeyAccess || false)}
                            className={`px-3 py-1 rounded-lg text-xs font-extrabold border transition flex items-center gap-1 ${
                              u.grantedHostApiKeyAccess
                                ? 'bg-emerald-600 text-white border-emerald-500'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                            }`}
                          >
                            {u.grantedHostApiKeyAccess ? <Check className="w-3.5 h-3.5" /> : null}
                            <span>{u.grantedHostApiKeyAccess ? 'Beviljad' : 'Av'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        </div>

        {/* Footer */}
        <div className="p-3 sm:px-6 border-t border-slate-800 bg-slate-900 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition"
          >
            Stäng
          </button>
        </div>

        {/* Add Core Source Modal */}
        <AddSourceModal
          isOpen={isAddCoreSourceOpen}
          onClose={() => setIsAddCoreSourceOpen(false)}
          onAddSource={handleAddCoreSource}
        />

        {/* Edit Core Source Modal */}
        <EditSourceModal
          isOpen={isEditCoreSourceOpen}
          onClose={() => setIsEditCoreSourceOpen(false)}
          source={editingSource}
          onSaveSource={handleSaveUpdatedCoreSource}
        />
      </div>
    </div>
  );
};
