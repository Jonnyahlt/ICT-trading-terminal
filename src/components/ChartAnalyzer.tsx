import React, { useState } from 'react';
import { ChartAnalysisResult, UserApiSettings } from '../types';
import { User } from '../firebase';
import { Upload, LineChart, Sparkles, AlertCircle, CheckCircle, ShieldAlert, ArrowRight, Loader2, Layers, Target, Compass, Key, ShieldCheck, GitCompare, ArrowUpDown, Scale } from 'lucide-react';
import { postApi } from '../utils/apiClient';
import { MarkdownText } from './MarkdownText';

interface ChartAnalyzerProps {
  onPreFillTradeLogger: (analysisData: Partial<ChartAnalysisResult>) => void;
  userApiSettings?: UserApiSettings;
  currentUser?: User | null;
  onOpenSettings?: () => void;
  onUpdateUserApiSettings?: (settings: UserApiSettings) => void;
  onTriggerMindsetCheck?: (reason?: 'CHART_ANALYSIS' | 'INACTIVITY' | 'LOSS_COOL_DOWN' | 'MANUAL' | 'PRE_TRADE') => void;
  onOpenPreSession?: () => void;
  /** The user's real risk state and journal stats (see buildRiskSnapshot). */
  riskSnapshot?: Record<string, unknown>;
  mentorTone?: string;
}

export const ChartAnalyzer: React.FC<ChartAnalyzerProps> = ({
  onPreFillTradeLogger,
  userApiSettings,
  currentUser,
  onOpenSettings,
  onUpdateUserApiSettings,
  onTriggerMindsetCheck,
  onOpenPreSession,
  riskSnapshot,
  mentorTone,
}) => {
  const [analysisType, setAnalysisType] = useState<'SINGLE' | 'CROSS'>('SINGLE');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImageB, setSelectedImageB] = useState<string | null>(null);
  const [symbol, setSymbol] = useState('NQ (Nasdaq)');
  const [symbolB, setSymbolB] = useState('ES (S&P500)');
  const [timeframe, setTimeframe] = useState('5m');
  const [userNotes, setUserNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ChartAnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isImageB = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (isImageB) {
        setSelectedImageB(reader.result as string);
      } else {
        setSelectedImage(reader.result as string);
      }
      setAnalysisResult(null);
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRunAnalysis = async () => {
    if (!selectedImage) {
      setErrorMsg('Vänligen välj eller släpp minst en chart-bild först.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await postApi('/api/analyze-chart', {
        analysisType,
        imageBase64: selectedImage,
        imageBBase64: selectedImageB || undefined,
        symbol,
        symbolB: analysisType === 'CROSS' ? symbolB : undefined,
        timeframe,
        userNotes,
        userApiKey: userApiSettings?.userApiKey,
        userId: currentUser?.uid || undefined,
        riskSnapshot,
        tone: mentorTone,
      });

      if (response.status === 403) {
        const errData = await response.json();
        if (errData.error === 'FREE_QUERIES_EXHAUSTED') {
          setErrorMsg('Provfrågor slut: Du har förbrukat dina 10 kostnadsfria testfrågor. Lägg till din egen gratis API-nyckel i Inställningar för obegränsad användning!');
          setIsLoading(false);
          return;
        }
        throw new Error(errData.error || errData.message || 'Åtkomst nekad.');
      }

      if (!response.ok) {
        let serverErr = 'Serverfel vid chart-analys.';
        try {
          const errData = await response.json();
          if (errData?.error) serverErr = errData.error;
          else if (errData?.message) serverErr = errData.message;
        } catch {}
        throw new Error(serverErr);
      }

      const data = await response.json();

      if (data.freeQueriesRemaining !== undefined && onUpdateUserApiSettings && userApiSettings) {
        onUpdateUserApiSettings({
          ...userApiSettings,
          freeQueriesUsed: 10 - data.freeQueriesRemaining,
        });
      }

      setAnalysisResult(data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Kunde inte slutföra chart-analysen.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-[1920px] mx-auto p-3 sm:p-6 lg:p-8 space-y-6">
      {/* Title & Mode Switcher */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl">
              <LineChart className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white">ICT Multimodal Chart Vision</h2>
              <p className="text-xs text-slate-400">
                Identifiera FVG, Order Blocks, Liquidity Sweeps samt SMT Korsanalys mellan korrelerade tillgångar.
              </p>
            </div>
          </div>

          {/* Mode Selector Tabs */}
          <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700/80 shrink-0">
            <button
              onClick={() => {
                setAnalysisType('SINGLE');
                setAnalysisResult(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                analysisType === 'SINGLE'
                  ? 'bg-cyan-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              <span>Singel Chart</span>
            </button>

            <button
              onClick={() => {
                setAnalysisType('CROSS');
                setAnalysisResult(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                analysisType === 'CROSS'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>Korsanalys / SMT</span>
            </button>
          </div>
        </div>

        {/* Input Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Symbol A */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {analysisType === 'CROSS' ? 'Ticker A (Primär)' : 'Asset / Symbol'}
            </label>
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 font-bold"
            >
              <optgroup label="Index & Futures">
                <option value="NQ (Nasdaq)">NQ (Nasdaq 100)</option>
                <option value="ES (S&P500)">ES (S&P 500)</option>
                <option value="YM (Dow Jones)">YM (Dow Jones 30)</option>
                <option value="RTY (Russell)">RTY (Russell 2000)</option>
                <option value="DXY (Dollar Index)">DXY (Dollar Index)</option>
              </optgroup>
              <optgroup label="Crypto">
                <option value="BTCUSD">BTCUSD / BTCUSDT (Bitcoin)</option>
                <option value="ETHUSD">ETHUSD / ETHUSDT (Ethereum)</option>
                <option value="SOLUSD">SOLUSD / SOLUSDT (Solana)</option>
                <option value="XRPUSD">XRPUSD / XRPUSDT (Ripple)</option>
                <option value="DOGEUSD">DOGEUSD (Dogecoin)</option>
                <option value="BNBUSD">BNBUSD (Binance Coin)</option>
                <option value="AVAXUSD">AVAXUSD (Avalanche)</option>
                <option value="SUIUSD">SUIUSD (Sui)</option>
              </optgroup>
              <optgroup label="Forex & Råvaror">
                <option value="EURUSD">EURUSD</option>
                <option value="GBPUSD">GBPUSD</option>
                <option value="AUDUSD">AUDUSD</option>
                <option value="USDCAD">USDCAD</option>
                <option value="USDJPY">USDJPY</option>
                <option value="XAUUSD (Guld)">XAUUSD (Guld)</option>
                <option value="XAGUSD (Silver)">XAGUSD (Silver)</option>
                <option value="CL (Råolja)">CL (Råolja / WTI)</option>
              </optgroup>
            </select>
          </div>

          {/* Symbol B for Cross-Analysis */}
          {analysisType === 'CROSS' ? (
            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">
                Ticker B (Jämförelse för SMT)
              </label>
              <select
                value={symbolB}
                onChange={(e) => setSymbolB(e.target.value)}
                className="w-full bg-slate-800 border border-emerald-500/50 text-emerald-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-emerald-400 font-bold"
              >
                <optgroup label="Index & Futures">
                  <option value="ES (S&P500)">ES (S&P 500)</option>
                  <option value="NQ (Nasdaq)">NQ (Nasdaq 100)</option>
                  <option value="YM (Dow Jones)">YM (Dow Jones 30)</option>
                  <option value="DXY (Dollar Index)">DXY (Dollar Index)</option>
                </optgroup>
                <optgroup label="Crypto">
                  <option value="ETHUSD">ETHUSD / ETHUSDT (Ethereum)</option>
                  <option value="BTCUSD">BTCUSD / BTCUSDT (Bitcoin)</option>
                  <option value="SOLUSD">SOLUSD (Solana)</option>
                  <option value="XRPUSD">XRPUSD (Ripple)</option>
                </optgroup>
                <optgroup label="Forex & Råvaror">
                  <option value="GBPUSD">GBPUSD</option>
                  <option value="EURUSD">EURUSD</option>
                  <option value="XAUUSD (Guld)">XAUUSD (Guld)</option>
                  <option value="XAGUSD (Silver)">XAGUSD (Silver)</option>
                </optgroup>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 font-bold">Timeframe</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 font-bold"
              >
                <optgroup label="Intradag / LTF">
                  <option value="1m">1m (Scalping)</option>
                  <option value="3m">3m (ICT Silver Bullet Entry)</option>
                  <option value="5m">5m (Standard Intra-day)</option>
                  <option value="15m">15m (Structure / Intra-day HTF)</option>
                </optgroup>
                <optgroup label="Högre Tidsramar (HTF)">
                  <option value="1h">1h (Hourly Bias & FVG)</option>
                  <option value="4h">4h (4-Hour Structure)</option>
                  <option value="1D / Daily">1D / Daily (Daily HTF Bias & DOL)</option>
                  <option value="1W / Weekly">1W / Weekly (Weekly Profile & HTF FVG)</option>
                  <option value="1M / Monthly">1M / Monthly (Monthly Macro Narrative)</option>
                </optgroup>
              </select>
            </div>
          )}

          {/* Timeframe for Cross-analysis or User Notes */}
          {analysisType === 'CROSS' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 font-bold">Timeframe</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 font-bold"
              >
                <optgroup label="Intradag / LTF">
                  <option value="1m">1m (Scalping)</option>
                  <option value="3m">3m (ICT Silver Bullet Entry)</option>
                  <option value="5m">5m (Standard Intra-day)</option>
                  <option value="15m">15m (Structure / Intra-day HTF)</option>
                </optgroup>
                <optgroup label="Högre Tidsramar (HTF)">
                  <option value="1h">1h (Hourly Bias & FVG)</option>
                  <option value="4h">4h (4-Hour Structure)</option>
                  <option value="1D / Daily">1D / Daily (Daily HTF Bias & DOL)</option>
                  <option value="1W / Weekly">1W / Weekly (Weekly Profile & HTF FVG)</option>
                  <option value="1M / Monthly">1M / Monthly (Monthly Macro Narrative)</option>
                </optgroup>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Anmärkning / Vinkel (frivilligt)</label>
              <input
                type="text"
                placeholder="t.ex. Väntar på FVG re-test i NY session eller HTF Sweep"
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
              />
            </div>
          )}
        </div>

        {/* File Upload Box(es) */}
        <div className="space-y-3 pt-2">
          {analysisType === 'CROSS' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Image A */}
              <div>
                <span className="block text-xs font-bold text-slate-300 mb-1.5">
                  Bild 1: {symbol} (eller Delad Skärmbild)
                </span>
                <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-cyan-500/60 bg-slate-800/40 hover:bg-slate-800/80 rounded-2xl p-4 cursor-pointer transition min-h-[160px]">
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, false)} className="hidden" />
                  {selectedImage ? (
                    <div className="relative w-full max-h-48 overflow-hidden rounded-xl border border-slate-700">
                      <img src={selectedImage} alt="Chart preview A" className="w-full h-auto object-contain mx-auto" />
                    </div>
                  ) : (
                    <div className="text-center py-3">
                      <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-slate-200">Ladda upp Bild A ({symbol})</p>
                      <p className="text-[10px] text-slate-400">Kan även vara en delad skärmbild</p>
                    </div>
                  )}
                </label>
              </div>

              {/* Image B */}
              <div>
                <span className="block text-xs font-bold text-emerald-300 mb-1.5">
                  Bild 2: {symbolB} (Valfritt om Bild 1 är delad)
                </span>
                <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-800/40 hover:bg-slate-800/80 rounded-2xl p-4 cursor-pointer transition min-h-[160px]">
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, true)} className="hidden" />
                  {selectedImageB ? (
                    <div className="relative w-full max-h-48 overflow-hidden rounded-xl border border-slate-700">
                      <img src={selectedImageB} alt="Chart preview B" className="w-full h-auto object-contain mx-auto" />
                    </div>
                  ) : (
                    <div className="text-center py-3">
                      <Upload className="w-8 h-8 text-emerald-400 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-slate-200">Ladda upp Bild B ({symbolB})</p>
                      <p className="text-[10px] text-slate-400">Lämna tom om Bild A innehåller båda</p>
                    </div>
                  )}
                </label>
              </div>
            </div>
          ) : (
            <div>
              <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-cyan-500/60 bg-slate-800/40 hover:bg-slate-800/80 rounded-2xl p-6 cursor-pointer transition group">
                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, false)} className="hidden" />

                {selectedImage ? (
                  <div className="relative w-full max-h-96 overflow-hidden rounded-xl border border-slate-700">
                    <img src={selectedImage} alt="Chart preview" className="w-full h-auto object-contain mx-auto" />
                    <div className="absolute top-2 right-2 px-3 py-1 bg-slate-900/90 text-xs text-cyan-300 border border-cyan-500/50 rounded-lg">
                      Klicka för att byta bild
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Upload className="w-10 h-10 text-cyan-400 group-hover:scale-110 transition mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-200">Klicka för att ladda upp eller dra & släpp din chart-bild</p>
                    <p className="text-xs text-slate-400 mt-1">Stöder PNG, JPG, WebP skärmdumpar från TradingView</p>
                  </div>
                )}
              </label>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mt-4 p-3.5 bg-red-950/80 border border-red-800 text-red-200 rounded-xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
            {onOpenSettings && (errorMsg.includes('Provfrågor') || errorMsg.includes('API-nyckel')) && (
              <button
                onClick={onOpenSettings}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition text-xs shrink-0 flex items-center gap-1.5 shadow"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Öppna Inställningar</span>
              </button>
            )}
          </div>
        )}

        {/* Analyze Action Button */}
        <div className="mt-6">
          <button
            onClick={handleRunAnalysis}
            disabled={!selectedImage || isLoading}
            className={`w-full py-3.5 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center space-x-2 ${
              analysisType === 'CROSS'
                ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 shadow-emerald-600/20'
                : 'bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 shadow-cyan-600/20'
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>
                  {analysisType === 'CROSS'
                    ? `Analyserar Kors-korrelation & SMT mellan ${symbol} och ${symbolB}...`
                    : 'ICT AI Läser av FVGs & Liquidity Sweeps...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>
                  {analysisType === 'CROSS'
                    ? `Kör SMT Korsanalys (${symbol} vs ${symbolB})`
                    : 'Analysera Chart med ICT AI'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Output Section */}
      {analysisResult && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
          {/* SMT Divergence Result Card (if cross-analysis) */}
          {analysisResult.smtAnalysis && (
            <div className="bg-gradient-to-r from-emerald-950/90 via-slate-900 to-cyan-950/90 border border-emerald-500/50 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/30 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-xl">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-emerald-200">
                      ICT SMT Korsanalys & Relativ Styrka
                    </h3>
                    <p className="text-xs text-slate-300">
                      Jämförande analys för {symbol} vs {symbolB}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-black border ${
                      analysisResult.smtAnalysis.hasDivergence
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300 animate-pulse'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {analysisResult.smtAnalysis.divergenceType}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block mb-1">Starkast Instrument (Relativ Styrka):</span>
                  <strong className="text-emerald-300 text-sm font-extrabold">
                    {analysisResult.smtAnalysis.strongerSymbol}
                  </strong>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block mb-1">SMT Divergens Status:</span>
                  <strong className="text-cyan-300 text-sm font-extrabold">
                    {analysisResult.smtAnalysis.hasDivergence
                      ? 'Bekräftad Crack in Correlation'
                      : 'Korrelerade (Standard rörelse)'}
                  </strong>
                </div>
              </div>

              <p className="text-xs text-emerald-100/90 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-emerald-900/50">
                {analysisResult.smtAnalysis.explanation}
              </p>
            </div>
          )}

          {/* Top Row: Quality & Confluence */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Setup Quality Card */}
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Setup-Kvalitet</span>
              <div className="flex items-center space-x-2 mt-2">
                <span
                  className={`text-2xl font-black px-3 py-1 rounded-lg border ${
                    analysisResult.setupQuality === 'HÖG'
                      ? 'bg-emerald-950 text-emerald-400 border-emerald-600'
                      : analysisResult.setupQuality === 'MEDEL'
                      ? 'bg-amber-950 text-amber-400 border-amber-600'
                      : 'bg-red-950 text-red-400 border-red-600'
                  }`}
                >
                  {analysisResult.setupQuality}
                </span>
              </div>
            </div>

            {/* Bias */}
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Market Bias</span>
              <div className="flex items-center space-x-2 mt-2">
                <Compass className="w-5 h-5 text-cyan-400" />
                <span className="text-xl font-bold text-white">{analysisResult.marketBias}</span>
              </div>
            </div>

            {/* Confluence Score */}
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Confluence Score</span>
              <div className="mt-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-2xl font-black text-cyan-400">{analysisResult.confluenceScore}/10</span>
                  <span className="text-xs text-slate-400">
                    {analysisResult.confluenceScore >= 8 ? 'A+ Setup' : analysisResult.confluenceScore >= 5 ? 'B Setup' : 'Låg Confluence'}
                  </span>
                </div>
                <div className="w-full bg-slate-700 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      analysisResult.confluenceScore >= 8
                        ? 'bg-emerald-400'
                        : analysisResult.confluenceScore >= 5
                        ? 'bg-amber-400'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${analysisResult.confluenceScore * 10}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Draw on Liquidity: where price is most likely going next */}
          {analysisResult.drawOnLiquidity && (
            <div className="bg-gradient-to-r from-slate-900 to-cyan-950/40 border border-cyan-500/40 rounded-xl p-5">
              <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                  <Target className="w-4 h-4 text-cyan-400" />
                  Draw on Liquidity – vart dras priset?
                </h3>
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={`px-2 py-0.5 rounded border font-semibold ${
                      analysisResult.dataSource === 'ICT_PANEL'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                        : 'bg-amber-950 text-amber-300 border-amber-700'
                    }`}
                    title={analysisResult.dataSource === 'ICT_PANEL' ? 'Nivåerna är lästa från ICT Panel-tabellen (exakta).' : 'Nivåerna är avlästa från bilden. Lägg till ICT Levels Panel för exakta priser.'}
                  >
                    {analysisResult.dataSource === 'ICT_PANEL' ? 'Exakta nivåer (ICT Panel)' : 'Avläst från bild'}
                  </span>
                  <span className="px-2 py-0.5 rounded border border-slate-600 bg-slate-900 text-slate-200 font-semibold">
                    Säkerhet {analysisResult.drawOnLiquidity.confidence}/10
                  </span>
                </div>
              </div>

              <div className="flex items-baseline gap-3 flex-wrap mb-3">
                <span className="text-lg font-bold text-white">{analysisResult.drawOnLiquidity.primaryTarget}</span>
                {analysisResult.drawOnLiquidity.targetPrice && (
                  <span className="text-lg font-mono font-black text-cyan-300">{analysisResult.drawOnLiquidity.targetPrice}</span>
                )}
              </div>
              <p className="text-xs text-slate-300 mb-4">{analysisResult.drawOnLiquidity.whyThisTarget}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Tas troligen först (Judas)</span>
                  <span className="text-amber-300 font-semibold">{analysisResult.drawOnLiquidity.firstLikelySweep || 'ingen tydlig'}</span>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Invalidation</span>
                  <span className="text-red-300 font-semibold">{analysisResult.drawOnLiquidity.invalidation}</span>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Saknas innan entry</span>
                  <span className="text-slate-200 font-semibold">{analysisResult.drawOnLiquidity.missingConfirmation || 'inget'}</span>
                </div>
              </div>

              {analysisResult.drawOnLiquidity.alreadyTaken && analysisResult.drawOnLiquidity.alreadyTaken.length > 0 && (
                <div className="mt-3 flex items-center gap-2 flex-wrap text-[11px]">
                  <span className="text-slate-500">Redan tagen (inte mål):</span>
                  {analysisResult.drawOnLiquidity.alreadyTaken.map((p, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 line-through">
                      {p}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Low-timeframe entry alternatives */}
          {Array.isArray(analysisResult.entryOptions) && (
            <div>
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-emerald-400" />
                Entry-alternativ
              </h3>
              {analysisResult.entryOptions.length === 0 ? (
                <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-3 text-xs text-slate-300">
                  Ingen giltig setup just nu. Se "Saknas innan entry" ovan för vad som ska hända först.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {analysisResult.entryOptions.map((opt, idx) => (
                    <div key={idx} className={`rounded-xl p-3 border text-xs ${idx === 0 ? 'bg-emerald-950/30 border-emerald-600/50' : 'bg-slate-800/60 border-slate-700'}`}>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-bold text-white">{String.fromCharCode(65 + idx)}) {opt.model}</span>
                        {typeof opt.rr === 'number' && <span className="font-mono text-cyan-300 font-bold">{opt.rr}R</span>}
                      </div>
                      <p className="text-slate-300 mb-2"><span className="text-slate-500">Trigger:</span> {opt.trigger}</p>
                      <div className="grid grid-cols-3 gap-1.5 font-mono">
                        <div><span className="block text-[10px] text-slate-500">Entry</span><span className="text-white">{opt.entry}</span></div>
                        <div><span className="block text-[10px] text-slate-500">SL</span><span className="text-red-300">{opt.stopLoss}</span></div>
                        <div><span className="block text-[10px] text-slate-500">TP</span><span className="text-emerald-300">{opt.takeProfit}</span></div>
                      </div>
                      {opt.validUntil && <p className="mt-2 text-[10px] text-slate-500">Giltig till: {opt.validUntil}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Identified Concepts List */}
          <div>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              Identifierade ICT-Koncept på Chart
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysisResult.identifiedConcepts.map((item, idx) => (
                <div key={idx} className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-3">
                  <span className="text-xs font-bold text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                    {item.concept}
                  </span>
                  <p className="text-xs text-slate-300 mt-2">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Suggested Trade Execution Plan */}
          {analysisResult.suggestedTrade && (
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 border border-cyan-500/30 rounded-xl p-5">
              <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-cyan-400" />
                Föreslagen ICT Exekveringsplan
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Riktning</span>
                  <strong className={`text-base font-bold ${analysisResult.suggestedTrade.type === 'LONG' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {analysisResult.suggestedTrade.type}
                  </strong>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Entry Område</span>
                  <strong className="text-white text-sm">{analysisResult.suggestedTrade.entryRange}</strong>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Stop Loss</span>
                  <strong className="text-red-400 text-sm">{analysisResult.suggestedTrade.stopLoss}</strong>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-700">
                  <span className="text-slate-400 block mb-1">Take Profit (R:R)</span>
                  <strong className="text-emerald-400 text-sm">
                    {analysisResult.suggestedTrade.takeProfit} ({analysisResult.suggestedTrade.estimatedRR}R)
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* Psychological / Risk Warning */}
          {analysisResult.psychologicalWarning && (
            <div className="bg-amber-950/60 border border-amber-600/50 rounded-xl p-4 text-xs text-amber-200 flex items-start space-x-3">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300 block mb-1">Psykologisk & Risk-Varning:</strong>
                <span>{analysisResult.psychologicalWarning}</span>
              </div>
            </div>
          )}

          {/* Detailed Full Text Analysis */}
          <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-4 text-xs text-slate-300 space-y-2 leading-relaxed">
            <h4 className="font-bold text-slate-200 text-sm mb-2">Fördjupad ICT Motivering</h4>
            <MarkdownText text={analysisResult.fullAnalysisText} />
          </div>

          {/* Action buttons: Discipline Check, Pre-Session, and Log Trade */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {onTriggerMindsetCheck && (
                <button
                  onClick={() => onTriggerMindsetCheck('CHART_ANALYSIS')}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs rounded-xl border border-cyan-500/30 transition flex items-center gap-2"
                  title="Öppna mentalt disciplintest"
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>Kör Disciplinkontroll</span>
                </button>
              )}

              {onOpenPreSession && (
                <button
                  onClick={onOpenPreSession}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-xs rounded-xl border border-emerald-500/30 transition flex items-center gap-2"
                  title="Öppna Pre-Session ICT Rutin & Fokuskammare"
                >
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Pre-Session Rutin</span>
                </button>
              )}
            </div>

            <button
              onClick={() => onPreFillTradeLogger(analysisResult)}
              className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-2"
            >
              <span>Överför & Logga i Trade-Journalen</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

