import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, RiskSettings, SourceItem, SourceType, MentorProfile } from '../types';
import { defaultCustomPromptButtons } from '../utils/storage';
import { getRole, getTone, resolveTone, MentorRoleChoice, MentorRoleId } from '../data/mentorTeam';
import { MentorTeamPicker } from './MentorTeamPicker';
import { AddSourceModal } from './AddSourceModal';
import {
  Send,
  Image as ImageIcon,
  Sparkles,
  User,
  Bot,
  ShieldCheck,
  Loader2,
  X,
  Plus,
  FileText,
  Link as LinkIcon,
  AlignLeft,
  CheckCircle2,
  Trash2,
  UploadCloud,
  Layers,
  BookOpen,
  Settings,
  Brain,
  Zap,
  ChevronDown,
  Quote,
} from 'lucide-react';
import { MarkdownText } from './MarkdownText';
import { ChartTimeframeTag, CHART_TIMEFRAME_TAGS, MAX_CHAT_IMAGES, timeframeGroup, chartTagLabel } from '../utils/chartTags';

interface AIPartnerChatProps {
  messages: ChatMessage[];
  onSendMessage: (
    text: string,
    imagesBase64?: string[],
    activeSessionSources?: SourceItem[],
    responseMode?: 'AUTO' | 'SHORT' | 'DEEP',
    imageTags?: ChartTimeframeTag[]
  ) => Promise<void>;
  riskSettings: RiskSettings;
  sources: SourceItem[]; // Session sources
  onAddSource: (source: SourceItem) => void;
  onToggleSourceActive: (id: string) => void;
  onDeleteSource: (id: string) => void;
  mentorProfile?: MentorProfile;
  onUpdateMentorProfile?: (updated: MentorProfile) => void;
  onOpenSettings?: () => void;
  onTriggerMindsetCheck?: (reason?: 'CHART_ANALYSIS' | 'INACTIVITY' | 'LOSS_COOL_DOWN' | 'MANUAL' | 'PRE_TRADE') => void;
  compactMode?: boolean;
}

export const AIPartnerChat: React.FC<AIPartnerChatProps> = ({
  messages,
  onSendMessage,
  riskSettings,
  sources, // Session sources
  onAddSource,
  onToggleSourceActive,
  onDeleteSource,
  mentorProfile,
  onUpdateMentorProfile,
  onOpenSettings,
  onTriggerMindsetCheck,
  compactMode = false,
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  // Timeframe tag per attached chart ('AUTO' = the mentor reads it from the chart).
  const [imageTags, setImageTags] = useState<ChartTimeframeTag[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // Answer length: AUTO lets the server read the situation (chart timeframe, Kill Zone, question).
  const [responseMode, setResponseMode] = useState<'AUTO' | 'SHORT' | 'DEEP'>('AUTO');
  const [isDragging, setIsDragging] = useState(false);
  const [pasteNotification, setPasteNotification] = useState<string | null>(null);

  // Modal & Drawer states
  const [isAddSourceOpen, setIsAddSourceOpen] = useState(false);
  const [showSourcesPanel, setShowSourcesPanel] = useState(false);
  const [showPersonalityPicker, setShowPersonalityPicker] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeTone = getTone(resolveTone(mentorProfile));
  const roleLock: MentorRoleChoice = mentorProfile?.roleLock || 'AUTO';
  const lockedRole = roleLock !== 'AUTO' ? getRole(roleLock) : null;
  const partnerName = mentorProfile?.name || 'ICT Mentor';
  const partnerTitle = lockedRole
    ? `${lockedRole.name} leder alltid · ${lockedRole.short}`
    : 'Mentorteam på Auto: Strategen, Exekutören, Riskchefen och Coachen tar över efter läget';

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto expand textarea height on content change up to 350px
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(Math.max(textareaRef.current.scrollHeight, 52), 350);
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [inputText]);

  // Handle Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const appendImages = (newImages: string[]) => {
    setSelectedImages((prev) => [...prev, ...newImages].slice(0, MAX_CHAT_IMAGES));
    setImageTags((prev) => [...prev, ...newImages.map(() => 'AUTO' as ChartTimeframeTag)].slice(0, MAX_CHAT_IMAGES));
  };

  const removeImage = (idx: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== idx));
    setImageTags((prev) => prev.filter((_, i) => i !== idx));
  };

  const clearImages = () => {
    setSelectedImages([]);
    setImageTags([]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = (Array.from(e.dataTransfer.files) as File[]).filter((f) => f.type.startsWith('image/'));
    if (files.length > 0) {
      const readPromises = files.map((file: File) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });

      Promise.all(readPromises).then((base64s) => {
        appendImages(base64s);
        showToast(`📷 ${base64s.length} chart(er) bifogade via Drag & Drop!`);
      });
    }
  };

  // Handle Clipboard Paste (Ctrl+V / Cmd+V)
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) imageFiles.push(file);
      }
    }

    if (imageFiles.length > 0) {
      const readPromises = imageFiles.map((file: File) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });

      Promise.all(readPromises).then((base64s) => {
        appendImages(base64s);
        showToast(`📋 ${base64s.length} bild(er) klistrades in!`);
      });
    }
  };

  const showToast = (msg: string) => {
    setPasteNotification(msg);
    setTimeout(() => setPasteNotification(null), 3000);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const readPromises = (Array.from(files) as File[]).map((file: File) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    });

    Promise.all(readPromises).then((base64s) => {
      appendImages(base64s);
      showToast(`📷 ${base64s.length} bild(er) uppladdade!`);
      if (fileInputRef.current) fileInputRef.current.value = '';
    });
  };

  const handleSaveMessageAsSource = (msgText: string) => {
    const firstLine = msgText.trim().split('\n')[0].replace(/[*#_`]/g, '');
    const titleSnippet = firstLine.length > 35 ? `${firstLine.slice(0, 35)}...` : firstLine;
    const newSource: SourceItem = {
      id: `src_ai_${Date.now()}`,
      title: `⚡ AI Golden Nugget: ${titleSnippet}`,
      type: 'TEXT',
      content: msgText,
      createdAt: new Date().toISOString().slice(0, 10),
      isActive: true,
    };
    onAddSource(newSource);
    showToast('📌 Saved as Knowledge Base Source! AI will remember this insight.');
  };

  const handleSend = async () => {
    if ((!inputText.trim() && selectedImages.length === 0) || isLoading) return;

    const textToSend = inputText;
    const imagesToSend = selectedImages.length > 0 ? selectedImages : undefined;
    const tagsToSend = imagesToSend ? selectedImages.map((_, i) => imageTags[i] || 'AUTO') : undefined;
    const activeSources = sources.filter((s) => s.isActive);

    setInputText('');
    clearImages();
    setIsLoading(true);

    try {
      await onSendMessage(textToSend, imagesToSend, activeSources, responseMode, tagsToSend);
      if (imagesToSend && imagesToSend.length > 0 && onTriggerMindsetCheck) {
        onTriggerMindsetCheck('CHART_ANALYSIS');
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const activeCustomButtons = (mentorProfile?.customButtons && mentorProfile.customButtons.length > 0
    ? mentorProfile.customButtons
    : defaultCustomPromptButtons
  ).filter((b) => b.enabled);

  const handleInsertTemplate = (templateText: string) => {
    if (inputText.trim().length > 0) {
      setInputText((prev) => `${prev}\n\n${templateText}`);
    } else {
      setInputText(templateText);
    }
  };


  const activeSources = sources.filter((s) => s.isActive);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className="relative flex flex-col h-full w-full max-w-[1180px] min-[2800px]:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-3 pb-3"
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-3 z-40 bg-slate-950/90 border border-dashed border-cyan-400/60 rounded-2xl backdrop-blur-sm flex flex-col items-center justify-center text-slate-200 p-6 gap-2">
          <UploadCloud className="w-10 h-10 text-cyan-300" />
          <h3 className="text-[15px] font-semibold">Släpp graferna här</h3>
          <p className="text-[12px] text-slate-400">De bifogas till nästa meddelande. Välj tidsram på varje innan du skickar.</p>
        </div>
      )}

      {/* Paste Notification Banner */}
      {pasteNotification && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-slate-100 text-[12px] px-3 py-2 rounded-lg shadow-xl shadow-black/30 border border-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{pasteNotification}</span>
        </div>
      )}

      {/* Mentor bar */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800 shrink-0">
        <div className="min-w-0 flex items-baseline gap-2">
          <h2 className="text-[15px] font-semibold text-slate-50 truncate">{partnerName}</h2>
          <span className="hidden sm:inline text-[12px] text-slate-400 truncate">
            {lockedRole ? `${lockedRole.icon} ${lockedRole.name} leder` : 'Mentorteam på Auto'}, ton: {activeTone.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowPersonalityPicker(!showPersonalityPicker);
              if (showSourcesPanel) setShowSourcesPanel(false);
            }}
            aria-expanded={showPersonalityPicker}
            className={`h-8 px-2.5 rounded-lg text-[12px] border transition flex items-center gap-1.5 ${
              showPersonalityPicker ? 'bg-slate-800 border-slate-600 text-slate-100' : 'border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span>Mentorteam</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPersonalityPicker ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSourcesPanel(!showSourcesPanel);
              if (showPersonalityPicker) setShowPersonalityPicker(false);
            }}
            aria-expanded={showSourcesPanel}
            className={`h-8 px-2.5 rounded-lg text-[12px] border transition flex items-center gap-1.5 ${
              showSourcesPanel ? 'bg-slate-800 border-slate-600 text-slate-100' : 'border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Källor</span>
            {sources.length > 0 && <span className="text-slate-500">{sources.length}</span>}
          </button>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition inline-flex items-center justify-center"
              title="Mentorns namn och grundkällor"
              aria-label="Mentorns inställningar"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* QUICK PERSONALITY SELECTOR DRAWER */}
      {showPersonalityPicker && (
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 mb-3 space-y-3 shadow-2xl shadow-black/30 text-xs shrink-0 max-h-[60vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-amber-300 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Mentorteam
            </span>
            <button
              onClick={() => setShowPersonalityPicker(false)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <MentorTeamPicker
            roleLock={roleLock}
            tone={resolveTone(mentorProfile)}
            onChange={(next) => {
              if (onUpdateMentorProfile && mentorProfile) {
                onUpdateMentorProfile({ ...mentorProfile, roleLock: next.roleLock, tone: next.tone });
              }
              showToast(`✓ ${next.roleLock === 'AUTO' ? 'Auto' : getRole(next.roleLock).name} · ${getTone(next.tone).name}`);
            }}
          />
        </div>
      )}

      {/* KÄLLOR & KUNSKAPSBANK EXPANDABLE BAR */}
      {showSourcesPanel && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-3 space-y-3 shadow-lg animate-fade-in text-xs shrink-0">
          {/* Section 1: Core Sources from Settings */}
          {mentorProfile?.coreSources && mentorProfile.coreSources.length > 0 && (
            <div className="border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  Grundkällor & Kärnregler (Permanenta i Inställningar):
                </span>
                {onOpenSettings && (
                  <button
                    onClick={onOpenSettings}
                    className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <span>Redigera Kärnan</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mentorProfile.coreSources.map((core) => (
                  <span
                    key={core.id}
                    className="px-2.5 py-1 bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 rounded-lg text-[11px] font-medium flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <strong className="font-bold">{core.title}</strong> ({core.type})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Section 2: Temporary Session Sources */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-cyan-400" />
                Tillfälliga Filer för Denna Session:
              </span>

              <button
                onClick={() => setIsAddSourceOpen(true)}
                className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition flex items-center space-x-1 text-[11px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Addera Tillfällig Session-Fil / URL</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {sources.length === 0 ? (
                <span className="text-slate-500 italic">
                  Inga tillfälliga session-filer uppladdade. Klicka på "Addera Tillfällig Session-Fil" för att bifoga unika analysunderlag för just denna chatt!
                </span>
              ) : (
                sources.map((src) => (
                  <div
                    key={src.id}
                    className={`group flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                      src.isActive
                        ? 'bg-cyan-950/60 border-cyan-500/60 text-cyan-200'
                        : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:border-slate-600'
                    }`}
                    onClick={() => onToggleSourceActive(src.id)}
                  >
                    {(src?.content && typeof src.content === 'string' && src.content.includes('data:image/')) ? (
                      <ImageIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    ) : src.type === 'FILE' ? (
                      <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    ) : src.type === 'TEXT' ? (
                      <AlignLeft className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <LinkIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}

                    <span className="truncate max-w-[180px] font-semibold">{src.title}</span>

                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                        src.isActive ? 'bg-cyan-500 text-slate-950' : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {src.isActive ? 'Aktiv' : 'Av'}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSource(src.id);
                      }}
                      title="Ta bort källa"
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-red-400 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Chat Messages Area - Optimized for Widescreen & Compact Reading */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-3" aria-live="polite">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start space-x-3 ${
              msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : 'flex-row'
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-7 h-7 rounded-lg hidden sm:flex items-center justify-center shrink-0 ${
                msg.sender === 'user' ? 'bg-slate-800 text-slate-300' : 'bg-slate-800 text-cyan-300'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>

            {/* Bubble */}
            <div
              className={`rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                msg.sender === 'user'
                  ? 'max-w-[min(88%,720px)] bg-cyan-400/10 border border-cyan-400/20 text-slate-100 rounded-tr-md'
                  : 'max-w-[min(100%,860px)] min-[2800px]:max-w-[min(100%,980px)] bg-slate-900 border border-slate-800 text-slate-100 rounded-tl-md'
              }`}
            >
              {/* Optional Attached Images (Multi-timeframe HTF -> LTF charts) */}
              {((msg.imageUrls && msg.imageUrls.length > 0) || msg.imageUrl) && (
                <div className="mb-3 space-y-1.5">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" />
                    {msg.imageUrls?.length || 1} {(msg.imageUrls?.length || 1) === 1 ? 'graf' : 'grafer'}
                  </div>
                  <div className={`grid gap-2 ${
                    (msg.imageUrls?.length || 1) > 1 ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1 max-w-md'
                  }`}>
                    {(msg.imageUrls || (msg.imageUrl ? [msg.imageUrl] : [])).filter(Boolean).map((url, idx) => (
                      <div key={idx} className="relative group overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950">
                        <img
                          src={url}
                          alt={`Chart ${idx + 1}`}
                          className="w-full h-32 object-cover group-hover:scale-105 transition cursor-pointer"
                          onClick={() => {
                            try {
                              const newWin = window.open();
                              if (newWin) {
                                newWin.document.write(`
                                  <!DOCTYPE html>
                                  <html>
                                    <head><title>Chart ${idx + 1}</title></head>
                                    <body style="margin:0;background:#090d16;display:flex;align-items:center;justify-center;min-height:100vh;">
                                      <img src="${url}" style="max-width:98vw;max-height:98vh;object-fit:contain;margin:auto;display:block;border-radius:12px;" />
                                    </body>
                                  </html>
                                `);
                              }
                            } catch (err) {
                              console.error('Kunde inte öppna bildfönster:', err);
                            }
                          }}
                        />
                        <div className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-slate-900/90 text-[9px] font-bold text-cyan-300 rounded border border-slate-700">
                          {chartTagLabel(msg.imageTags?.[idx], idx)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attached Sources Badges if present */}
              {msg.attachedSources && msg.attachedSources.length > 0 && (
                <div className="mb-2.5 pt-1 border-b border-white/10 pb-2 flex flex-wrap gap-1 text-[11px]">
                  <span className="font-bold opacity-80 mr-1">Bifogade Källor:</span>
                  {msg.attachedSources.map((s, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-black/20 rounded-md border border-white/20 font-mono text-[10px]"
                    >
                      {s.type === 'URL' ? '🔗' : s.type === 'FILE' ? '📄' : '📝'} {s.title}
                    </span>
                  ))}
                </div>
              )}

              {/* Message Text with Structured Compact Line Heights */}
              {msg.sender === 'assistant' ? (
                <MarkdownText text={msg.text} className="text-slate-100" />
              ) : (
                <div className="whitespace-pre-wrap text-slate-100">
                  {msg.text}
                </div>
              )}

              {/* Message Footer / Timestamp */}
              {msg.sender === 'assistant' ? (
                <div className="mt-2.5 flex items-center justify-between text-[11px] flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveMessageAsSource(msg.text)}
                    className="flex items-center gap-1.5 px-2 py-1 -ml-2 text-slate-500 hover:text-slate-200 hover:bg-slate-800 rounded-md transition"
                    title="Spara svaret som en källa i kunskapsbanken"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Spara som källa</span>
                  </button>
                  <span className="flex items-center gap-2">
                    {msg.mentorRole && (
                      <span
                        className="text-slate-500"
                        title="Vilken roll i mentorteamet som ledde svaret"
                      >
                        {msg.mentorRole === 'CHART'
                          ? '🎯🧭 Efter grafens tidsram'
                          : `${getRole(msg.mentorRole as MentorRoleId).icon} ${getRole(msg.mentorRole as MentorRoleId).name}`}
                      </span>
                    )}
                    <span className="text-slate-600">{msg.timestamp}</span>
                  </span>
                </div>
              ) : (
                <div className="text-[11px] mt-1.5 text-right text-slate-500">
                  {msg.timestamp}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start space-x-3">
            <div className="w-7 h-7 rounded-lg bg-slate-800 text-cyan-300 hidden sm:flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-slate-900 border border-slate-800 text-slate-400 rounded-2xl rounded-tl-md px-4 py-3 text-[13px] flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>Mentorn läser läget…</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Custom Prompt Template Buttons Bar */}
      {activeCustomButtons.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">

          {activeCustomButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => handleInsertTemplate(btn.templateText)}
              className="text-[12px] border border-slate-800 hover:border-slate-600 hover:bg-slate-800 text-slate-300 hover:text-slate-100 px-3 h-7 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 shrink-0"
              title="Klistra in mallen i textfältet"
            >
              <span>{btn.label}</span>
            </button>
          ))}

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="text-[11px] text-slate-500 hover:text-slate-200 px-2 h-7 rounded-lg hover:bg-slate-800 transition flex items-center gap-1 shrink-0 ml-auto"
              title="Ändra eller lägg till mallar i inställningar"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mallar</span>
            </button>
          )}
        </div>
      )}

      {/* Attached charts: set the timeframe on each (Auto = the mentor reads it from the chart) */}
      {selectedImages.length > 0 && (
        <div className="mb-2 bg-slate-900 border border-slate-800 p-2.5 rounded-xl">
          <div className="flex items-center justify-between mb-2 px-1 gap-3">
            <span className="text-xs text-slate-300 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
              {selectedImages.length} {selectedImages.length === 1 ? 'graf' : 'grafer'}: välj tidsram, eller låt stå på Auto
            </span>
            <button onClick={clearImages} className="text-[11px] text-slate-400 hover:text-red-300 transition">
              Rensa alla
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {selectedImages.map((img, idx) => {
              const tag = imageTags[idx] || 'AUTO';
              const group = timeframeGroup(tag);
              return (
                <div key={idx} className="relative w-32 bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                  <img src={img} alt={`Graf ${idx + 1}`} className="w-32 h-20 object-cover" />
                  <button
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 p-1 bg-slate-950/80 hover:bg-red-600 text-slate-200 rounded-md transition"
                    title="Ta bort grafen"
                    aria-label={`Ta bort graf ${idx + 1}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <label className="flex items-center gap-1 px-1.5 py-1 border-t border-slate-800 text-[11px]">
                    <span className="sr-only">Tidsram för graf {idx + 1}</span>
                    <select
                      value={tag}
                      onChange={(e) => {
                        const next = [...imageTags];
                        next[idx] = e.target.value as ChartTimeframeTag;
                        setImageTags(next);
                      }}
                      className="flex-1 bg-transparent text-slate-100 focus:outline-none cursor-pointer"
                    >
                      {CHART_TIMEFRAME_TAGS.map((t) => (
                        <option key={t} value={t} className="bg-slate-900">
                          {t === 'AUTO' ? 'Auto' : t}
                        </option>
                      ))}
                    </select>
                    {group && (
                      <span className={`px-1 rounded text-[10px] font-semibold ${group === 'HTF' ? 'text-amber-300 bg-amber-500/10' : 'text-cyan-300 bg-cyan-500/10'}`}>
                        {group}
                      </span>
                    )}
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Input Form Box */}
      <div className="bg-slate-900 border border-slate-800 focus-within:border-slate-600 rounded-2xl p-2 flex items-end gap-1.5 relative shrink-0 transition">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          multiple
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Bifoga en eller flera Chart-bilder (eller klistra in med Ctrl+V / Dra & Släpp)"
          className="h-10 w-10 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition relative inline-flex items-center justify-center mb-6"
          aria-label="Bifoga grafer"
        >
          <ImageIcon className="w-5 h-5" />
          {selectedImages.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-cyan-400 text-slate-950 rounded-full font-semibold text-[10px] flex items-center justify-center">
              {selectedImages.length}
            </span>
          )}
        </button>

        <div className="flex-1 relative flex flex-col">
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Fråga mentorn, skriv ”läget?” eller klistra in grafer (Ctrl+V)"
            aria-label="Meddelande till mentorn"
            rows={compactMode ? 1 : 2}
            className={`w-full bg-transparent text-[14px] text-slate-100 placeholder-slate-500 focus:outline-none focus-visible:outline-none resize-none px-2 py-2 ${compactMode ? 'min-h-[40px]' : 'min-h-[48px]'} max-h-[350px] leading-relaxed`}
          />
          <span className="text-[11px] text-slate-500 px-1 pt-1 flex justify-between items-center gap-2">
            <span className="flex items-center gap-1" role="radiogroup" aria-label="Svarslängd">
              {([
                ['AUTO', 'Auto', 'Mentorn känner av läget: kort vid 1m/5m-grafer och under Kill Zone, utförlig vid HTF-frågor'],
                ['SHORT', 'Kort', 'Bara läget eller entry-alternativ'],
                ['DEEP', 'Utförlig', 'Full genomgång'],
              ] as const).map(([val, label, hint]) => (
                <button
                  key={val}
                  type="button"
                  role="radio"
                  aria-checked={responseMode === val}
                  title={hint}
                  onClick={() => setResponseMode(val)}
                  className={`px-2 h-6 rounded-md transition ${
                    responseMode === val ? 'bg-slate-800 text-slate-100' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </span>
            <span className="hidden sm:inline">Shift + Enter för ny rad</span>
          </span>
        </div>

        <button
          onClick={handleSend}
          disabled={(!inputText.trim() && selectedImages.length === 0) || isLoading}
          className="h-10 w-10 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 rounded-xl transition inline-flex items-center justify-center mb-6"
          title="Skicka (Enter)"
          aria-label="Skicka"
        >
          {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>

      {/* ADD SOURCE MODAL */}
      <AddSourceModal
        isOpen={isAddSourceOpen}
        onClose={() => setIsAddSourceOpen(false)}
        onAddSource={onAddSource}
      />
    </div>
  );
};
