import React, { useState } from 'react';
import { Trade, TradingAccount } from '../types';
import {
  Sparkles,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  FileImage,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Trash2,
  Calendar,
  DollarSign,
  Clock,
  Key,
  ExternalLink,
} from 'lucide-react';
import { postApi } from '../utils/apiClient';
import { isValidKillZone, killZoneAt, localDateString } from '../utils/ictUtils';

interface AutoImportTradesModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: TradingAccount[];
  activeAccountId: string;
  onImportTrades: (trades: Trade[], targetAccountId: string) => void;
  showToast: (msg: string) => void;
}

export const AutoImportTradesModal: React.FC<AutoImportTradesModalProps> = ({
  isOpen,
  onClose,
  accounts,
  activeAccountId,
  onImportTrades,
  showToast,
}) => {
  const [selectedAccountId, setSelectedAccountId] = useState(activeAccountId);
  const [images, setImages] = useState<string[]>([]);
  const [inlineApiKey, setInlineApiKey] = useState(
    typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') || '' : ''
  );

  React.useEffect(() => {
    if (isOpen && activeAccountId) {
      setSelectedAccountId(activeAccountId);
    }
    if (isOpen && typeof window !== 'undefined') {
      setInlineApiKey(localStorage.getItem('gemini_api_key') || '');
    }
  }, [isOpen, activeAccountId]);
  const [userNotes, setUserNotes] = useState('');
  const [timezoneMode, setTimezoneMode] = useState<'LOCAL' | 'EST' | 'UTC'>('LOCAL');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partialWarning, setPartialWarning] = useState<string | null>(null);
  const [extractedTrades, setExtractedTrades] = useState<Partial<Trade>[]>([]);
  const [summary, setSummary] = useState('');

  const handleShiftAllTimes = (hours: number) => {
    setExtractedTrades((prev) =>
      prev.map((t) => {
        if (!t.time) return t;
        const parts = t.time.split(':');
        if (parts.length < 2) return t;
        let h = parseInt(parts[0], 10);
        const m = parts[1];
        if (isNaN(h)) return t;
        h = (h + hours + 24) % 24;
        const newTime = `${String(h).padStart(2, '0')}:${m}`;
        return { ...t, time: newTime };
      })
    );
  };

  if (!isOpen) return null;

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 2200;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, width, height);
            // Export as high-quality JPEG (0.92) to keep tabular numbers ultra-sharp for Gemini OCR
            resolve(canvas.toDataURL('image/jpeg', 0.92));
          } else {
            resolve(e.target?.result as string);
          }
        };
        img.onerror = () => resolve(e.target?.result as string);
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files: File[] = Array.from(e.target.files);
      files.forEach(async (file: File) => {
        const compressedBase64 = await compressImage(file);
        setImages((prev) => [...prev, compressedBase64]);
      });
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleParseTrades = async () => {
    if (images.length === 0) {
      setError('Ladda upp minst en skärmdump på din exekveringslogg eller rapport.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const apiKey = inlineApiKey.trim() || (typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') || '' : '');
      const response = await postApi(
        '/api/parse-trades-from-image',
        {
          imagesBase64: images,
          userNotes,
          timezoneMode,
          clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          userApiKey: apiKey,
        },
        apiKey ? { 'x-gemini-key': apiKey } : {},
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || errData.message || 'Kunde inte läsa av trades från bilden.');
      }

      const data = await response.json();

      if (data.trades && Array.isArray(data.trades)) {
        setExtractedTrades(data.trades);
        setSummary(data.summary || `Identifierade ${data.trades.length} trades.`);
        if (data.partialWarning) {
          setPartialWarning(data.partialWarning);
        } else {
          setPartialWarning(null);
        }
        showToast(`⚡ Identifierade ${data.trades.length} trades från din skärmdump!`);
      } else {
        throw new Error('Inga giltiga trades hittades i bilden. Se till att siffrorna är tydliga.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ett fel uppstod vid avläsning av bilden.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateExtractedTrade = (index: number, field: keyof Trade, value: any) => {
    setExtractedTrades((prev) => {
      const updated = [...prev];
      const current = { ...updated[index], [field]: value };

      // Auto calculate result or pnl if exit/entry changes
      if (field === 'pnlDollar') {
        const numPnL = Number(value) || 0;
        current.result = numPnL > 0 ? 'WIN' : numPnL < 0 ? 'LOSS' : 'BREAKEVEN';
      }

      updated[index] = current;
      return updated;
    });
  };

  const handleRemoveTradeRow = (index: number) => {
    setExtractedTrades((prev) => prev.filter((_, i) => i !== index));
  };

  const handleConfirmImport = () => {
    if (extractedTrades.length === 0) return;

    const formattedTrades: Trade[] = extractedTrades.map((t, idx) => ({
      id: `trade_auto_${Date.now()}_${idx}`,
      date: t.date || localDateString(),
      time: t.time || '14:30',
      symbol: (t.symbol || 'NQ').toUpperCase(),
      type: t.type === 'SHORT' ? 'SHORT' : 'LONG',
      entryPrice: Number(t.entryPrice) || 0,
      exitPrice: Number(t.exitPrice) || Number(t.entryPrice) || 0,
      stopLoss: Number(t.stopLoss) || 0,
      takeProfit: Number(t.takeProfit) || 0,
      timeframe: t.timeframe || '5m',
      ictConcepts: t.ictConcepts && Array.isArray(t.ictConcepts) ? t.ictConcepts : ['Silver Bullet'],
      killZone: isValidKillZone(t.killZone) ? t.killZone : killZoneAt(t.date || localDateString(), t.time || '00:00'),
      pnlDollar: Number(t.pnlDollar) || 0,
      result: t.pnlDollar ? (t.pnlDollar > 0 ? 'WIN' : t.pnlDollar < 0 ? 'LOSS' : 'BREAKEVEN') : (t.result || 'WIN'),
      emotion: 'Lugn & Disciplinerad',
      executionScore: 8,
      followedPlan: true,
      accountId: selectedAccountId,
      notes: t.notes || 'Auto-imported via Screenshot OCR',
    }));

    onImportTrades(formattedTrades, selectedAccountId);
    showToast(`✅ Importerade ${formattedTrades.length} trades till ditt konto!`);
    onClose();
  };

  const targetAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-3xl h-[92vh] max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden">
        {/* Modal Header (Fixed at top) */}
        <div className="p-4 sm:p-5 pb-3 border-b border-slate-800 shrink-0 flex items-center justify-between bg-slate-900 z-10">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-2xl shadow-inner">
              <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                ⚡ Auto-Import Trades from Screenshot (OCR AI)
              </h2>
              <p className="text-xs text-slate-400">
                Ladda upp skärmdumpar på dina Topstep, Tradovate, NinjaTrader eller TradingView exekveringar. AI läser av alla dina trades automatiskt!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* Account Selector */}
          <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <label className="text-slate-300 font-bold block mb-1">Välj Målkonto för Importering:</label>
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-white font-bold rounded-xl p-2 focus:border-cyan-500 focus:outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.accountType || 'Konto'}) — {acc.currency}{acc.balance.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {targetAccount && (
            <div className="text-right font-mono bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block uppercase">Nuvarande Saldo</span>
              <span className="text-sm font-black text-emerald-400">
                {targetAccount.currency}{targetAccount.balance.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Image Upload Area */}
        {extractedTrades.length === 0 ? (
          <div className="space-y-4">
            {/* Info banner about optimal image volume */}
            <div className="bg-cyan-950/40 border border-cyan-500/30 p-3 rounded-2xl flex items-start gap-3 text-xs">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-cyan-300 block">💡 Tips för Bäst Import-Noggrannhet:</span>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  <strong>1–3 skärmdumpar per körning</strong> rekommenderas för säkrast avläsning av varje enskild trade. AI-motorn stödjer upp till <strong>max 5 bilder</strong> per omgång.
                </p>
              </div>
            </div>

            <div className="border-2 border-dashed border-slate-700 hover:border-cyan-500 bg-slate-950/50 p-6 rounded-2xl text-center transition cursor-pointer relative group">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="p-3 bg-slate-800 rounded-full group-hover:scale-110 transition text-cyan-400">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="text-sm font-bold text-white">
                  Dra & släpp eller klicka för att ladda upp skärmdumpar
                </div>
                <p className="text-xs text-slate-400 max-w-md">
                  Stöder Topstep dashboard, Tradovate Trade Log, NinjaTrader Executions, TradingView och MetaTrader.
                </p>
                <span className="inline-block px-3 py-1 bg-slate-900 border border-slate-700 rounded-full text-[10px] font-bold text-slate-300">
                  Optimalt: 1–3 bilder | Max: 5 bilder per körning
                </span>
              </div>
            </div>

            {/* Preview Thumbnails with Counter */}
            {images.length > 0 && (
              <div className="space-y-2.5 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white flex items-center gap-2">
                    <FileImage className="w-4 h-4 text-cyan-400" />
                    Valda Skärmdumpar ({images.length})
                  </span>
                  {images.length <= 3 ? (
                    <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold rounded-full">
                      🟢 Optimalt Antal ({images.length} / 3)
                    </span>
                  ) : images.length <= 5 ? (
                    <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold rounded-full">
                      🟡 Max AI-Gräns ({images.length} / 5 bilder)
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold rounded-full">
                      🔴 Max 5 Bilder (De 5 första behandlas)
                    </span>
                  )}
                </div>

                {images.length > 3 && (
                  <p className="text-[11px] text-amber-300/90 italic bg-amber-950/30 p-2 rounded-xl border border-amber-500/30">
                    ⚠️ Du har valt fler än 3 bilder. Om du märker att några trades saknas, importera gärna i 2 omgångar om 2–3 bilder vardera.
                  </p>
                )}

                <div className="flex flex-wrap gap-3 pt-1">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative w-24 h-20 bg-slate-800 rounded-xl overflow-hidden border border-slate-700 group">
                      <img src={img} alt={`Trade log ${idx}`} className="w-full h-full object-cover" />
                      <button
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute top-1 right-1 p-1 bg-red-600/80 text-white rounded-lg hover:bg-red-500 transition opacity-0 group-hover:opacity-100"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-1 left-1 bg-slate-950/80 px-1.5 py-0.5 rounded text-[9px] font-mono text-cyan-300">
                        #{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Timezone selection */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" /> Tidszon i skärmdumpen / plattformen:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTimezoneMode('LOCAL')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    timezoneMode === 'LOCAL'
                      ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-md shadow-cyan-950/40'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs text-white">🇸🇪 Svensk Lokal Tid (24h)</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Förvalt. AM/PM görs om till 24h utan tim-skift.</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTimezoneMode('EST')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    timezoneMode === 'EST'
                      ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-md shadow-cyan-950/40'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs text-white">🇺🇸 US Eastern (EST)</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Räknas om till svensk tid (sommartid hanteras automatiskt).</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTimezoneMode('UTC')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    timezoneMode === 'UTC'
                      ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-md shadow-cyan-950/40'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs text-white">🌐 UTC Tid</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Räknas om till svensk tid (sommartid hanteras automatiskt).</div>
                </button>
              </div>
            </div>

            {/* Extra notes */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Ytterligare instruktioner till Vision AI (Valfritt):
              </label>
              <input
                type="text"
                placeholder="T.ex. 'Alla dessa är NQ trades i juli 2026' eller 'Exkludera den första avbrutna ordern'"
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="p-3.5 bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs rounded-2xl space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
                  <div className="space-y-1 leading-relaxed">
                    <span className="font-bold text-rose-300 block">Kunde inte analysera bilden</span>
                    <p className="text-slate-300 text-[11px]">{error}</p>
                  </div>
                </div>

                {(error.includes('prepayment credits') || error.includes('FREE_QUERIES') || error.includes('API-nyckel') || error.includes('429') || error.includes('depleted')) && (
                  <div className="bg-slate-900/90 p-3 rounded-xl border border-amber-500/40 space-y-2 mt-1">
                    <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                      <Key className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Ange din kostnadsfria Gemini API-nyckel för obegränsad skanning:</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        placeholder="Klistra in din nyckel från Google AI Studio (AIzaSy...)"
                        value={inlineApiKey}
                        onChange={(e) => setInlineApiKey(e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (inlineApiKey.trim().length > 10) {
                            localStorage.setItem('gemini_api_key', inlineApiKey.trim());
                            showToast('✓ Gratis API-nyckel sparades!');
                            setError(null);
                            handleParseTrades();
                          } else {
                            showToast('⚠️ Vänligen klistra in en giltig Gemini API-nyckel.');
                          }
                        }}
                        className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition shrink-0"
                      >
                        Spara & Skanna Igen
                      </button>
                    </div>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1 pt-0.5"
                    >
                      <span>Skapa 100% kostnadsfri API-nyckel på https://aistudio.google.com/app/apikey</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleParseTrades}
              disabled={isLoading || images.length === 0}
              className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-cyan-200" />
                  <span>Analyserar skärmdump & läser av trades...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Skanna & Läs av Trades med AI Vision</span>
                </>
              )}
            </button>
          </div>
        ) : (
          /* Extracted Trades Review Table */
          <div className="space-y-4">
            {partialWarning && (
              <div className="bg-amber-950/60 border border-amber-500/50 p-3.5 rounded-2xl flex items-start gap-3 text-xs text-amber-200">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-amber-300 block">Deltolkning slutförd!</span>
                  <p className="text-slate-200 text-[11px]">{partialWarning}</p>
                </div>
              </div>
            )}

            <div className="bg-emerald-950/40 border border-emerald-500/40 p-3.5 rounded-2xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-emerald-300 font-bold">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{summary}</span>
              </div>
              <button
                onClick={() => {
                  setExtractedTrades([]);
                  setImages([]);
                }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg transition"
              >
                Gör ny skanning
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 text-xs">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  {timezoneMode === 'LOCAL'
                    ? 'Inläst som Svensk lokal tid (24h format utan tidsförskjutning).'
                    : timezoneMode === 'EST'
                    ? 'Inläst och omräknat från New York-tid till svensk tid.'
                    : 'Inläst och omräknat från UTC till svensk tid.'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleShiftAllTimes(-6)}
                  className="px-2 py-1 bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700 rounded-md font-medium text-[10px]"
                  title="Shift alla tider bakåt 6 timmar"
                >
                  -6h
                </button>
                <button
                  type="button"
                  onClick={() => handleShiftAllTimes(6)}
                  className="px-2 py-1 bg-cyan-950 text-cyan-300 hover:bg-cyan-900 border border-cyan-800 rounded-md font-bold text-[10px]"
                  title="Shift alla tider framåt 6 timmar"
                >
                  +6h
                </button>
                <button
                  type="button"
                  onClick={() => handleShiftAllTimes(12)}
                  className="px-2 py-1 bg-slate-900 text-amber-300 hover:bg-slate-800 border border-slate-700 rounded-md font-medium text-[10px]"
                  title="Byt AM / PM (+12h)"
                >
                  +12h (AM/PM)
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Granska och korrigera eventuella värden innan du sparar alla trades till ditt journal-konto:
            </p>

            <div className="max-h-[22rem] overflow-x-auto overflow-y-auto border border-slate-800 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider text-[10px] sticky top-0 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">Datum & Tid</th>
                    <th className="p-2.5">Symbol</th>
                    <th className="p-2.5">Riktning</th>
                    <th className="p-2.5">Entry / Exit</th>
                    <th className="p-2.5">PnL ($)</th>
                    <th className="p-2.5">Resultat</th>
                    <th className="p-2.5 text-right">Åtgärd</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-900/50">
                  {extractedTrades.map((t, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/50 transition">
                      <td className="p-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={t.date || ''}
                            onChange={(e) => handleUpdateExtractedTrade(idx, 'date', e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded p-1 w-24 font-mono"
                          />
                          <input
                            type="text"
                            value={t.time || ''}
                            onChange={(e) => handleUpdateExtractedTrade(idx, 'time', e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded p-1 w-16 font-mono"
                          />
                        </div>
                      </td>

                      <td className="p-2">
                        <input
                          type="text"
                          value={t.symbol || 'NQ'}
                          onChange={(e) => handleUpdateExtractedTrade(idx, 'symbol', e.target.value)}
                          className="bg-slate-950 border border-slate-800 text-white font-bold text-xs rounded p-1 w-16 uppercase"
                        />
                      </td>

                      <td className="p-2">
                        <select
                          value={t.type || 'LONG'}
                          onChange={(e) => handleUpdateExtractedTrade(idx, 'type', e.target.value)}
                          className={`font-bold text-xs rounded p-1 border ${
                            t.type === 'LONG'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                              : 'bg-red-950 text-red-300 border-red-800'
                          }`}
                        >
                          <option value="LONG">LONG</option>
                          <option value="SHORT">SHORT</option>
                        </select>
                      </td>

                      <td className="p-2">
                        <div className="flex items-center gap-1 font-mono text-xs">
                          <input
                            type="number"
                            value={t.entryPrice || 0}
                            onChange={(e) => handleUpdateExtractedTrade(idx, 'entryPrice', parseFloat(e.target.value))}
                            className="bg-slate-950 border border-slate-800 text-slate-300 rounded p-1 w-20"
                          />
                          <span className="text-slate-500">→</span>
                          <input
                            type="number"
                            value={t.exitPrice || 0}
                            onChange={(e) => handleUpdateExtractedTrade(idx, 'exitPrice', parseFloat(e.target.value))}
                            className="bg-slate-950 border border-slate-800 text-slate-300 rounded p-1 w-20"
                          />
                        </div>
                      </td>

                      <td className="p-2">
                        <input
                          type="number"
                          value={t.pnlDollar || 0}
                          onChange={(e) => handleUpdateExtractedTrade(idx, 'pnlDollar', parseFloat(e.target.value))}
                          className={`font-mono font-bold text-xs rounded p-1 w-24 bg-slate-950 border ${
                            (t.pnlDollar || 0) >= 0
                              ? 'border-emerald-500/50 text-emerald-400'
                              : 'border-red-500/50 text-red-400'
                          }`}
                        />
                      </td>

                      <td className="p-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            (t.pnlDollar || 0) > 0
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : (t.pnlDollar || 0) < 0
                              ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {(t.pnlDollar || 0) > 0 ? 'WIN' : (t.pnlDollar || 0) < 0 ? 'LOSS' : 'BREAKEVEN'}
                        </span>
                      </td>

                      <td className="p-2 text-right">
                        <button
                          onClick={() => handleRemoveTradeRow(idx)}
                          className="p-1 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded transition"
                          title="Ta bort denna trade"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-xs font-bold text-slate-300">
                Totalt {extractedTrades.length} trades att importera
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
                >
                  Avbryt
                </button>
                <button
                  onClick={handleConfirmImport}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Importera Alla Trades ({extractedTrades.length})</span>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
