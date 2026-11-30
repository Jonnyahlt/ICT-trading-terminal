import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, RiskSettings, SourceItem, SourceType, MentorProfile } from '../types';
import { defaultCustomPromptButtons } from '../utils/storage';
import { MENTOR_PERSONALITIES, getPersonalityById } from '../data/mentorPersonalities';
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

interface AIPartnerChatProps {
  messages: ChatMessage[];
  onSendMessage: (
    text: string,
    imagesBase64?: string[],
    activeSessionSources?: SourceItem[],
    responseMode?: 'AUTO' | 'SHORT' | 'DEEP'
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

  const activePersonality = getPersonalityById(mentorProfile?.personalityId);
  const partnerName = mentorProfile?.name || activePersonality.name;
  const partnerTitle = mentorProfile?.title || activePersonality.title;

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
    setSelectedImages((prev) => [...prev, ...newImages].slice(0, 5));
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
    const activeSources = sources.filter((s) => s.isActive);

    setInputText('');
    setSelectedImages([]);
    setIsLoading(true);

    try {
      await onSendMessage(textToSend, imagesToSend, activeSources, responseMode);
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

  const quickPrompts = [
    '🎯 Analyze Daily Bias & DOL based on active sources',
    '⏱️ NY Silver Bullet Checklist (13:00 EST / 19:00 CET)',
    '🛡️ Verify Trading Plan & Risk Rules',
    '📊 Validating Order Block & Displacement criteria',
    '📐 Calculate Position Size for 1% Risk',
  ];

  const activeSources = sources.filter((s) => s.isActive);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`relative flex flex-col ${compactMode ? 'h-[calc(100vh-96px)]' : 'h-[calc(100vh-124px)]'} max-w-[1920px] w-full mx-auto px-3 sm:px-6 lg:px-8 2xl:px-10 pt-1.5 pb-0`}
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-40 bg-cyan-950/90 border-2 border-dashed border-cyan-400 rounded-2xl backdrop-blur-sm flex flex-col items-center justify-center text-cyan-300 p-6 space-y-3 animate-fade-in">
          <UploadCloud className="w-16 h-16 text-cyan-400 animate-bounce" />
          <h3 className="text-lg font-bold">Släpp din Chart-bild här!</h3>
          <p className="text-xs text-cyan-200">Bilden bifogas direkt till din ICT Partner i chatten.</p>
        </div>
      )}

      {/* Paste Notification Banner */}
      {pasteNotification && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xl border border-emerald-400 animate-bounce flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{pasteNotification}</span>
        </div>
      )}

      {/* Top Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20 shrink-0">
            <span className="text-xl">{activePersonality.icon}</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-white flex items-center gap-1.5">
                {partnerName}
              </h2>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${activePersonality.accentColor}`}>
                {activePersonality.badge}
              </span>
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl truncate mt-0.5">
              {partnerTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => {
              setShowPersonalityPicker(!showPersonalityPicker);
              if (showSourcesPanel) setShowSourcesPanel(false);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 ${
              showPersonalityPicker
                ? 'bg-amber-500/20 border-amber-500 text-amber-200 shadow'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <span>🎭</span>
            <span>Byt Personlighet</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPersonalityPicker ? 'rotate-180' : ''}`} />
          </button>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition flex items-center space-x-1.5"
              title="Öppna Inställningar för Mentorns Namn & Kärnkällor"
            >
              <Settings className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Anpassa</span>
            </button>
          )}

          <button
            onClick={() => {
              setShowSourcesPanel(!showSourcesPanel);
              if (showPersonalityPicker) setShowPersonalityPicker(false);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 ${
              showSourcesPanel
                ? 'bg-cyan-600/20 border-cyan-500/50 text-cyan-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Källor & Filer</span>
            {sources.length > 0 && (
              <span className="px-1.5 py-0.5 bg-cyan-500 text-slate-950 font-black rounded-full text-[10px]">
                {sources.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* QUICK PERSONALITY SELECTOR DRAWER */}
      {showPersonalityPicker && (
        <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 mb-3 space-y-3 shadow-2xl animate-fade-in text-xs shrink-0 max-h-[60vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-amber-300 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Välj Mentorns Personlighet & Tonfall (12 Stilar)
            </span>
            <button
              onClick={() => setShowPersonalityPicker(false)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-slate-300 text-xs">
            Skifta mentorns personlighet direkt i chatten! Välj vem som ska utvärdera dina grafer, besvara dina frågor och ge dig feedback.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-2.5 pt-1">
            {MENTOR_PERSONALITIES.map((p) => {
              const isSelected = (mentorProfile?.personalityId || 'STANDARD_ICT') === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    if (onUpdateMentorProfile && mentorProfile) {
                      onUpdateMentorProfile({
                        ...mentorProfile,
                        personalityId: p.id,
                        name: p.name,
                        title: p.title,
                      });
                    }
                    setShowPersonalityPicker(false);
                    showToast(`✓ Personlighet ändrad till: ${p.name}`);
                  }}
                  className={`p-3 rounded-xl border text-left transition relative flex flex-col justify-between ${
                    isSelected
                      ? `${p.accentColor} shadow-lg shadow-black/50 ring-2 ring-amber-400/50`
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-lg">{p.icon}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${p.accentColor}`}>
                        {p.badge}
                      </span>
                    </div>
                    <div className="font-bold text-white text-xs mb-0.5">{p.name}</div>
                    <div className="text-[10px] text-slate-400 leading-tight mb-2 truncate">{p.title}</div>
                    <p className="text-[10px] text-slate-300 italic line-clamp-2 bg-slate-900/60 p-1.5 rounded border border-slate-800/80">
                      "{p.tagline}"
                    </p>
                  </div>

                  {isSelected && (
                    <div className="mt-2 text-[10px] font-bold text-amber-300 flex items-center gap-1 justify-end">
                      <CheckCircle2 className="w-3 h-3 text-amber-400" /> Aktiv Personlighet
                    </div>
                  )}
                </button>
              );
            })}
          </div>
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
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 mb-3 scrollbar-thin scrollbar-thumb-slate-800">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start space-x-3 ${
              msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : 'flex-row'
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                msg.sender === 'user'
                  ? 'bg-slate-700 text-white shadow-md'
                  : 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 shadow-md'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-cyan-400" />}
            </div>

            {/* Bubble */}
            <div
              className={`max-w-[96%] sm:max-w-[92%] lg:max-w-[88%] xl:max-w-[82%] rounded-2xl p-4 text-sm shadow-xl transition-all ${
                msg.sender === 'user'
                  ? 'bg-cyan-600 text-white rounded-tr-none'
                  : 'bg-slate-900/95 border border-slate-800/90 text-slate-100 rounded-tl-none'
              }`}
            >
              {/* Optional Attached Images (Multi-timeframe HTF -> LTF charts) */}
              {((msg.imageUrls && msg.imageUrls.length > 0) || msg.imageUrl) && (
                <div className="mb-3 space-y-1.5">
                  <div className="text-[10px] font-bold text-cyan-300/90 uppercase tracking-wider flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                    Bifogade Chart-bilder ({msg.imageUrls?.length || 1}):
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
                          {idx === 0 ? 'Chart 1 (HTF)' : idx === 1 ? 'Chart 2 (LTF)' : `Chart ${idx + 1}`}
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
                <MarkdownText
                  text={msg.text}
                  className="leading-snug sm:leading-relaxed text-slate-100 tracking-wide font-normal"
                />
              ) : (
                <div className="whitespace-pre-wrap leading-snug sm:leading-relaxed text-slate-100 tracking-wide font-normal">
                  {msg.text}
                </div>
              )}

              {/* Message Footer / Timestamp */}
              {msg.sender === 'assistant' ? (
                <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveMessageAsSource(msg.text)}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-300 rounded-lg border border-cyan-500/40 transition text-[10px] font-bold shadow-sm"
                    title="Spara detta AI-svar direkt som en källa i kunskapsbanken"
                  >
                    <BookOpen className="w-3 h-3 text-cyan-400" />
                    <span>📌 Spara till Kunskapsbanken</span>
                  </button>
                  <span className="text-[10px] text-slate-500 font-mono">{msg.timestamp}</span>
                </div>
              ) : (
                <div className="text-[10px] mt-1.5 text-right text-cyan-200 font-mono">
                  {msg.timestamp}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-600/30 text-cyan-400 border border-cyan-500/40 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-900 border border-slate-800 text-slate-300 rounded-2xl rounded-tl-none p-4 text-xs flex items-center space-x-2">
              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>ICT Partnern analyserar marknaden & dina källor...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Custom Prompt Template Buttons Bar */}
      {activeCustomButtons.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-[10px] font-bold text-cyan-400 uppercase shrink-0 flex items-center gap-1 bg-cyan-950/80 px-2.5 py-1.5 rounded-xl border border-cyan-500/40 shadow-sm">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>Snabb-mallar:</span>
          </span>

          {activeCustomButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => handleInsertTemplate(btn.templateText)}
              className="text-xs bg-gradient-to-r from-cyan-950/90 to-slate-900 hover:from-cyan-900 hover:to-slate-800 border border-cyan-500/50 hover:border-cyan-400 text-cyan-200 hover:text-white px-3.5 py-1.5 rounded-xl whitespace-nowrap transition shadow-lg flex items-center gap-1.5 font-bold shrink-0"
              title="Klicka för att snabbt klistra in denna mall i prompt-rutan"
            >
              <span>{btn.label}</span>
            </button>
          ))}

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="text-[11px] text-slate-400 hover:text-cyan-300 font-semibold px-2 py-1 rounded-lg hover:bg-slate-800 transition flex items-center gap-1 shrink-0 ml-auto"
              title="Anpassa eller lägg till knappar i inställningar"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Anpassa knappar</span>
            </button>
          )}
        </div>
      )}

      {/* Selected Multi-Image Preview Gallery */}
      {selectedImages.length > 0 && (
        <div className="mb-2 bg-slate-900 border border-cyan-500/50 p-2.5 rounded-2xl shadow-xl">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-cyan-400" />
              Bifogade Grafer ({selectedImages.length}): HTF → LTF Analys
            </span>
            <button
              onClick={() => setSelectedImages([])}
              className="text-[11px] text-slate-400 hover:text-red-400 font-semibold transition"
            >
              Rensa alla
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {selectedImages.map((img, idx) => (
              <div key={idx} className="relative group bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow">
                <img
                  src={img}
                  alt={`Chart ${idx + 1}`}
                  className="w-20 h-20 object-cover"
                />
                <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-black/80 text-[9px] font-extrabold text-cyan-300 rounded border border-cyan-500/30">
                  {idx === 0 ? 'HTF (Chart 1)' : idx === 1 ? 'LTF (Chart 2)' : `Chart ${idx + 1}`}
                </div>
                <button
                  onClick={() => setSelectedImages(selectedImages.filter((_, i) => i !== idx))}
                  className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-500 text-white rounded-full shadow transition"
                  title="Ta bort denna chart"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input Form Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-2.5 flex items-end space-x-2 shadow-xl relative mb-1">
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
          className="p-2.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-xl transition relative flex items-center gap-1 mb-0.5"
        >
          <ImageIcon className="w-5 h-5" />
          {selectedImages.length > 0 && (
            <span className="w-4 h-4 bg-cyan-500 text-slate-950 rounded-full font-black text-[10px] flex items-center justify-center">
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
            placeholder="Skriv din fråga eller klistra in flera chart-bilder (Ctrl+V / Dra & släpp)... [Dra i hörn eller klicka mallar]"
            rows={compactMode ? 1 : 2}
            className={`w-full bg-slate-950/80 border border-slate-800 hover:border-slate-700 focus:border-cyan-500 text-sm text-slate-100 placeholder-slate-500 focus:outline-none resize-y rounded-xl p-2.5 ${compactMode ? 'min-h-[40px]' : 'min-h-[52px]'} max-h-[350px] transition font-sans leading-relaxed`}
          />
          <span className="text-[10px] text-slate-500 font-medium px-1 pt-0.5 flex justify-between items-center gap-2">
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
                  className={`px-2 py-0.5 rounded-md border transition font-bold ${
                    responseMode === val
                      ? 'bg-cyan-950 border-cyan-500/60 text-cyan-300'
                      : 'border-slate-800 text-slate-500 hover:text-slate-300'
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
          className="p-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition flex items-center justify-center shadow-lg shadow-cyan-600/20 mb-1"
          title="Skicka till ICT Mentorn"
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
