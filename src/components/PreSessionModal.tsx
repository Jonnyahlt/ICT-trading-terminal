import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  X,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Sparkles,
  Clock,
  Zap,
  Target,
  Brain,
  Layers,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { DisciplineSettings } from '../types';
import { ICT_KILL_ZONES, formatNyWindow } from '../utils/ictUtils';

interface PreSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  disciplineSettings: DisciplineSettings;
  onCompletedRoutine: () => void;
}

const AFFIRMATIONS = [
  'Jag är en professionell Risk Manager, inte en spelare. Jag skyddar mitt kapital först.',
  'Jag jagar aldrig priset. Jag inväntar lugnt att priset når min PD Array (FVG / OB).',
  'En förlust är en normal affärskostnad. Den definierar inte min förmåga som trader.',
  'Jag exekverar enbart under min godkända Kill Zone med beräknad positionsstorlek.',
  'Marknaden ger oändliga möjligheter. Om jag missar ett drag väntar jag tålmodigt på nästa.'
];

export const PreSessionModal: React.FC<PreSessionModalProps> = ({
  isOpen,
  onClose,
  disciplineSettings,
  onCompletedRoutine,
}) => {
  // Today's real high-impact USD news for the checklist (same source as the ticker).
  const [todaysNews, setTodaysNews] = useState<string>('Hämtar dagens nyheter…');
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch('/api/calendar')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (!data?.available) {
          setTodaysNews('Kalendern är inte tillgänglig – kontrollera nyheterna manuellt.');
          return;
        }
        const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
        const fmt = (iso: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
        const items = (data.events || []).filter(
          (e: any) => e.impact === 'High' && e.currency === 'USD' && new Date(e.date).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' }) === today,
        );
        setTodaysNews(items.length ? `Idag: ${items.map((e: any) => `${e.title} ${fmt(e.date)}`).join(' · ')}` : 'Inga HIGH-impact USD-nyheter idag.');
      })
      .catch(() => !cancelled && setTodaysNews('Kalendern är inte tillgänglig – kontrollera nyheterna manuellt.'));
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const [activeTab, setActiveTab] = useState<'BREATHING' | 'CHECKLIST'>('BREATHING');

  // Breathing / Focus state
  const totalDurationSeconds = (disciplineSettings.preSessionProtocolMinutes || 1) * 60;
  const [timeLeft, setTimeLeft] = useState(totalDurationSeconds);
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'ANDAS IN' | 'HÅLL ANDAN' | 'ANDAS UT' | 'REDO'>('ANDAS IN');
  const [affirmationIndex, setAffirmationIndex] = useState(0);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);

  // Audio Synth Ref
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  // Checklist State
  const [checkHTF, setCheckHTF] = useState(false);
  const [checkPDArray, setCheckPDArray] = useState(false);
  const [checkLiquidity, setCheckLiquidity] = useState(false);
  const [checkNewsCalendar, setCheckNewsCalendar] = useState(false);
  const [checkKillZone, setCheckKillZone] = useState(false);
  const [checkRiskCalculated, setCheckRiskCalculated] = useState(false);

  // Reset timer on modal open
  useEffect(() => {
    if (isOpen) {
      setTimeLeft((disciplineSettings.preSessionProtocolMinutes || 1) * 60);
      setIsBreathingActive(false);
      setBreathPhase('ANDAS IN');
    } else {
      stopAudioTone();
    }
  }, [isOpen, disciplineSettings.preSessionProtocolMinutes]);

  // Handle Breathing Timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isBreathingActive && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isBreathingActive) {
      setIsBreathingActive(false);
      stopAudioTone();
      setBreathPhase('REDO');
    }
    return () => clearInterval(timer);
  }, [isBreathingActive, timeLeft]);

  // Handle Breathing Phase Animation Cycle (4s In, 4s Hold, 4s Out, 4s Hold)
  useEffect(() => {
    let cycleInterval: NodeJS.Timeout;
    if (isBreathingActive) {
      startAudioTone();
      let step = 0;
      const phases: ('ANDAS IN' | 'HÅLL ANDAN' | 'ANDAS UT' | 'HÅLL ANDAN')[] = [
        'ANDAS IN',
        'HÅLL ANDAN',
        'ANDAS UT',
        'HÅLL ANDAN'
      ];
      cycleInterval = setInterval(() => {
        step = (step + 1) % 4;
        setBreathPhase(phases[step]);
        if (step === 0) {
          setAffirmationIndex((prev) => (prev + 1) % AFFIRMATIONS.length);
        }
      }, 4000);
    } else {
      stopAudioTone();
    }
    return () => clearInterval(cycleInterval);
  }, [isBreathingActive]);

  // Web Audio Synth Tone for 432Hz Ambient Focus Sound
  const startAudioTone = () => {
    if (!isAudioEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(432, ctx.currentTime); // 432 Hz Calm Focus frequency

      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      oscRef.current = osc;
      gainRef.current = gain;
    } catch (e) {
      console.error('Audio synth error:', e);
    }
  };

  const stopAudioTone = () => {
    try {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.exponentialRampToValueAtTime(0.0001, audioCtxRef.current.currentTime + 0.5);
        setTimeout(() => {
          if (oscRef.current) {
            oscRef.current.stop();
            oscRef.current.disconnect();
            oscRef.current = null;
          }
        }, 500);
      }
    } catch (e) {
      // ignore audio stop error
    }
  };

  const allChecklistDone =
    checkHTF && checkPDArray && checkLiquidity && checkNewsCalendar && checkKillZone && checkRiskCalculated;

  const handleFinishRoutine = () => {
    stopAudioTone();
    onCompletedRoutine();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl p-6 sm:p-8 shadow-2xl relative space-y-6 my-8 text-slate-100">
        <button
          onClick={() => {
            stopAudioTone();
            onClose();
          }}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-xl bg-slate-800/80 border border-slate-700 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-gradient-to-tr from-cyan-600 to-emerald-500 text-slate-950 rounded-2xl shadow-lg shadow-cyan-500/20">
            <Brain className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-tight">
              Pre-Session ICT Rutin & Fokuskammare
            </h2>
            <p className="text-xs text-slate-400">
              Kalibrera ditt sinne och verifiera dina tekniska förutsättningar innan handelsstart.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold">
          {disciplineSettings.enablePreSessionMindsetProtocol && (
            <button
              onClick={() => setActiveTab('BREATHING')}
              className={`py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition ${
                activeTab === 'BREATHING'
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>1-Min Mindset Protocol</span>
            </button>
          )}

          {disciplineSettings.enablePreSessionChecklist && (
            <button
              onClick={() => setActiveTab('CHECKLIST')}
              className={`py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition ${
                activeTab === 'CHECKLIST'
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>Klassisk ICT Checklista</span>
            </button>
          )}
        </div>

        {/* TAB 1: BREATHING & AFFIRMATIONS PROTOCOL */}
        {activeTab === 'BREATHING' && (
          <div className="space-y-6 text-center">
            {/* Visual Animated Breathing Circle */}
            <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
              <div
                className={`absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-500/20 to-emerald-500/20 border-2 border-cyan-400/40 transition-all duration-1000 ${
                  isBreathingActive && breathPhase === 'ANDAS IN'
                    ? 'scale-110 shadow-[0_0_50px_rgba(6,182,212,0.4)] border-cyan-400'
                    : isBreathingActive && breathPhase === 'ANDAS UT'
                    ? 'scale-90 border-emerald-400 shadow-none'
                    : 'scale-100'
                }`}
              />

              <div className="relative z-10 space-y-1">
                <span className="text-3xl font-black text-white tracking-widest block font-mono">
                  {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                </span>
                <span
                  className={`text-xs font-black uppercase tracking-wider block px-3 py-1 rounded-full ${
                    breathPhase === 'ANDAS IN'
                      ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                      : breathPhase === 'ANDAS UT'
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                  }`}
                >
                  {isBreathingActive ? breathPhase : timeLeft === 0 ? 'FULLFÖRD' : 'KLAR ATT BÖRJA'}
                </span>
              </div>
            </div>

            {/* Affirmation Card */}
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-2 text-left">
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1">
                <Brain className="w-3.5 h-3.5" />
                ICT Trader Affirmation
              </span>
              <p className="text-xs font-medium text-slate-200 leading-relaxed italic">
                "{AFFIRMATIONS[affirmationIndex]}"
              </p>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setIsAudioEnabled(!isAudioEnabled)}
                className={`p-3 rounded-xl border transition ${
                  isAudioEnabled
                    ? 'bg-slate-800 text-cyan-400 border-cyan-500/40'
                    : 'bg-slate-950 text-slate-500 border-slate-800'
                }`}
                title="Växla Ambient 432Hz Fokusljud"
              >
                {isAudioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>

              {!isBreathingActive ? (
                <button
                  onClick={() => {
                    if (timeLeft === 0) setTimeLeft(totalDurationSeconds);
                    setIsBreathingActive(true);
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black rounded-xl transition shadow-lg shadow-cyan-500/20 text-xs flex items-center space-x-2"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>{timeLeft === 0 ? 'Starta Om Rutinen' : 'Starta 1-Min Fokusrutin'}</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsBreathingActive(false)}
                  className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 text-xs"
                >
                  Pausa
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CLASSIC ICT PRE-SESSION CHECKLIST */}
        {activeTab === 'CHECKLIST' && (
          <div className="space-y-4">
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl text-xs space-y-3">
              <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wide flex items-center gap-1.5">
                <Target className="w-4 h-4" />
                Verifiera samtliga 6 ICT-punkter före första trade
              </span>

              <div className="space-y-2.5 pt-1">
                {/* Check 1 */}
                <label className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition">
                  <div className="flex items-center space-x-3">
                    <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                    <div>
                      <strong className="block text-white text-xs font-bold">1. HTF Bias & Draw on Liquidity</strong>
                      <p className="text-[11px] text-slate-400">Bekräftat riktning på Månad/Vecka/Daglig graf?</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checkHTF}
                    onChange={(e) => setCheckHTF(e.target.checked)}
                    className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0"
                  />
                </label>

                {/* Check 2 */}
                <label className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition">
                  <div className="flex items-center space-x-3">
                    <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <strong className="block text-white text-xs font-bold">2. Nyckel PD Array Identifierad</strong>
                      <p className="text-[11px] text-slate-400">Markerat Fair Value Gap (FVG), Order Block (OB) eller Breaker?</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checkPDArray}
                    onChange={(e) => setCheckPDArray(e.target.checked)}
                    className="w-5 h-5 accent-emerald-500 rounded cursor-pointer shrink-0"
                  />
                </label>

                {/* Check 3 */}
                <label className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition">
                  <div className="flex items-center space-x-3">
                    <Zap className="w-4 h-4 text-indigo-400 shrink-0" />
                    <div>
                      <strong className="block text-white text-xs font-bold">3. Likviditetszoner (BSL / SSL)</strong>
                      <p className="text-[11px] text-slate-400">Identifierat Buy-side eller Sell-side liquidity sweep?</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checkLiquidity}
                    onChange={(e) => setCheckLiquidity(e.target.checked)}
                    className="w-5 h-5 accent-indigo-500 rounded cursor-pointer shrink-0"
                  />
                </label>

                {/* Check 4 */}
                <label className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition">
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <strong className="block text-white text-xs font-bold">4. Nyhetskalender (Röd Nyhets-Check)</strong>
                      <p className="text-[11px] text-slate-400">Ingen HIGH-impact-nyhet inom ±15 min från din entry?</p>
                      <p className="text-[11px] text-amber-300 mt-0.5">{todaysNews}</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checkNewsCalendar}
                    onChange={(e) => setCheckNewsCalendar(e.target.checked)}
                    className="w-5 h-5 accent-amber-500 rounded cursor-pointer shrink-0"
                  />
                </label>

                {/* Check 5 */}
                <label className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                    <div>
                      <strong className="block text-white text-xs font-bold">5. Giltigt Kill Zone Fönster</strong>
                      <p className="text-[11px] text-slate-400">
                        Trading sker inom London Open ({formatNyWindow(ICT_KILL_ZONES[1])}) eller NY AM ({formatNyWindow(ICT_KILL_ZONES[2])})?
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checkKillZone}
                    onChange={(e) => setCheckKillZone(e.target.checked)}
                    className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0"
                  />
                </label>

                {/* Check 6 */}
                <label className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition">
                  <div className="flex items-center space-x-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <strong className="block text-white text-xs font-bold">6. Strikt Riskhantering Beräknad</strong>
                      <p className="text-[11px] text-slate-400">Risk inom din max risk per trade och stop-loss-avstånd uträknat (kontrakt = risk $ ÷ (stopp i punkter × punktvärde))?</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checkRiskCalculated}
                    onChange={(e) => setCheckRiskCalculated(e.target.checked)}
                    className="w-5 h-5 accent-emerald-500 rounded cursor-pointer shrink-0"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Footer & Submit Action */}
        <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Nollställer mental spänning & ökar fokuset</span>
          </div>

          <button
            onClick={handleFinishRoutine}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black rounded-xl transition shadow-xl shadow-cyan-500/20 text-xs flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Godkänn Pre-Session & Öppna Bänken</span>
          </button>
        </div>
      </div>
    </div>
  );
};
