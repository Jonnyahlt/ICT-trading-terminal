import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, XCircle, AlertTriangle, X, Sparkles, Clock, Flame, ShieldCheck, HeartHandshake, EyeOff } from 'lucide-react';
import { DisciplineMode } from '../types';
import { getCurrentKillZoneInfo } from '../utils/ictUtils';

export type MindsetTriggerReason = 'CHART_ANALYSIS' | 'INACTIVITY' | 'LOSS_COOL_DOWN' | 'MANUAL' | 'PRE_TRADE';

interface MindsetCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPassedCheck: () => void;
  onSnooze?: () => void;
  triggerReason?: MindsetTriggerReason;
  disciplineMode?: DisciplineMode;
}

export const MindsetCheckModal: React.FC<MindsetCheckModalProps> = ({
  isOpen,
  onClose,
  onPassedCheck,
  onSnooze,
  triggerReason = 'MANUAL',
  disciplineMode = 'STANDARD',
}) => {
  const [q1, setQ1] = useState<boolean | null>(null);
  const [q2, setQ2] = useState<boolean | null>(null);
  const [q3, setQ3] = useState<boolean | null>(null);
  const [q4, setQ4] = useState<boolean | null>(null);
  const [q5, setQ5] = useState<boolean | null>(null);
  const [q6, setQ6] = useState<boolean | null>(null);

  if (!isOpen) return null;

  const questionsCount = 6;
  const answeredCount = [q1, q2, q3, q4, q5, q6].filter((q) => q !== null).length;
  const allAnswered = answeredCount === questionsCount;
  const noAnswers = answeredCount === 0;

  const redFlagsCount = [q1, q2, q3, q4, q5, q6].filter((q) => q === false).length;
  const passedAll = allAnswered && redFlagsCount === 0;

  const handleConfirmFullPass = () => {
    onPassedCheck();
    onClose();
  };

  const handleStandDown = () => {
    // User acknowledged rule mismatch and decided to stand down (Disciplined decision!)
    onPassedCheck();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 relative my-8">
        {/* Top Close Button - ALWAYS accessible so user is never trapped */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition flex items-center gap-1 text-xs"
          title="Stäng utan att spara"
        >
          <span className="text-[10px] text-slate-500 font-semibold hidden sm:inline">Avbryt</span>
          <X className="w-5 h-5" />
        </button>

        {/* Reason Banner */}
        {triggerReason === 'CHART_ANALYSIS' && (
          <div className="p-3 bg-cyan-950/90 border border-cyan-500/50 rounded-xl text-xs text-cyan-200 flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <strong className="block text-cyan-300 font-bold">Disciplinkontroll efter Chart-Analys</strong>
              <span>Självskattning för att undvika överilade beslut baserade på känslor.</span>
            </div>
          </div>
        )}

        {triggerReason === 'LOSS_COOL_DOWN' && (
          <div className="p-3 bg-red-950/90 border border-red-500/60 rounded-xl text-xs text-red-200 flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-red-400 shrink-0 animate-bounce" />
            <div>
              <strong className="block text-red-300 font-extrabold">Post-Loss Hämndskydd</strong>
              <span>Du har nyligen haft en förlust. Ta ett djupt andetag och utvärdera ärligt.</span>
            </div>
          </div>
        )}

        {triggerReason === 'INACTIVITY' && (
          <div className="p-3 bg-indigo-950/90 border border-indigo-500/50 rounded-xl text-xs text-indigo-200 flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-indigo-400 shrink-0" />
            <div>
              <strong className="block text-indigo-300 font-bold">Periodisk Fokus-Avstämning</strong>
              <span>Nollställ sinnet inför nästa handelsdrag.</span>
            </div>
          </div>
        )}

        {triggerReason === 'PRE_TRADE' && (
          <div className="p-3 bg-emerald-950/90 border border-emerald-500/50 rounded-xl text-xs text-emerald-200 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <strong className="block text-emerald-300 font-bold">Pre-Trade Gatekeeper</strong>
              <span>Gå igenom checklistan. Inga krav på perfekta svar — bara ärlighet mot dig själv.</span>
            </div>
          </div>
        )}

        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <div className="p-2 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded-xl">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">ICT Disciplin & Sinnstämnings-Check</h3>
            <p className="text-xs text-slate-400">Var 100% ärlig. Du behöver inte ljuga för att stänga detta fönster.</p>
          </div>
        </div>

        {/* Questions Checklist */}
        <div className="space-y-2.5 text-xs">
          {/* Question 1: Killzone */}
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/80 flex items-center justify-between">
            <span className="text-slate-200 font-semibold">
              1. Är din Kill Zone aktiv just nu?{' '}
              <span className="text-[10px] font-normal text-slate-400">(Klockan: {getCurrentKillZoneInfo().activeZoneLabel})</span>
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setQ1(true)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q1 === true ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Ja
              </button>
              <button
                onClick={() => setQ1(false)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q1 === false ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Nej
              </button>
            </div>
          </div>

          {/* Question 2: DOL */}
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/80 flex items-center justify-between">
            <span className="text-slate-200 font-semibold">2. Har du en klar DOL (Draw On Liquidity)?</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setQ2(true)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q2 === true ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Ja
              </button>
              <button
                onClick={() => setQ2(false)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q2 === false ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Nej
              </button>
            </div>
          </div>

          {/* Question 3: Liquidity Sweep */}
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/80 flex items-center justify-between">
            <span className="text-slate-200 font-semibold">3. Har du en bekräftad Liquidity Sweep (BSL / SSL)?</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setQ3(true)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q3 === true ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Ja
              </button>
              <button
                onClick={() => setQ3(false)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q3 === false ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Nej
              </button>
            </div>
          </div>

          {/* Question 4: Approved PDA */}
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/80 flex items-center justify-between">
            <span className="text-slate-200 font-semibold">4. Har du en godkänd PDA (FVG / Order Block)?</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setQ4(true)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q4 === true ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Ja
              </button>
              <button
                onClick={() => setQ4(false)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q4 === false ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Nej
              </button>
            </div>
          </div>

          {/* Question 5: Risk */}
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/80 flex items-center justify-between">
            <span className="text-slate-200 font-semibold">5. Håller du dig inom din max risk per trade?</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setQ5(true)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q5 === true ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Ja
              </button>
              <button
                onClick={() => setQ5(false)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q5 === false ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Nej
              </button>
            </div>
          </div>

          {/* Question 6: Emotion */}
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/80 flex items-center justify-between">
            <span className="text-slate-200 font-semibold">6. Är du lugn och fri från FOMO eller hämndkänsla?</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setQ6(true)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q6 === true ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Ja
              </button>
              <button
                onClick={() => setQ6(false)}
                className={`px-3 py-1 rounded-lg font-bold border transition ${
                  q6 === false ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Nej
              </button>
            </div>
          </div>
        </div>

        {/* Constructive Verdict Feedback */}
        {answeredCount > 0 && (
          <div
            className={`p-4 rounded-xl text-xs border transition ${
              passedAll
                ? 'bg-emerald-950/80 border-emerald-600 text-emerald-200'
                : redFlagsCount > 0
                ? 'bg-amber-950/80 border-amber-600/80 text-amber-200'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {passedAll ? (
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <strong className="block text-emerald-300 font-bold text-sm">100% GODKÄND EXECUTION!</strong>
                  <span>Alla kriterier uppfyllda. Följ din plan och placera din Stop Loss direkt.</span>
                </div>
              </div>
            ) : redFlagsCount > 0 ? (
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-amber-300 font-bold text-sm">
                    {redFlagsCount} varning(ar) identifierade
                  </strong>
                  <p className="text-[11px] text-amber-200/90 mt-1 leading-relaxed">
                    Tack för din ärlighet! Appens regel: när kriterier saknas står du över eller halverar positionsstorleken. Du kan avsluta lugnt här utan tvång.
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <button
            onClick={() => {
              if (onSnooze) onSnooze();
              onClose();
            }}
            className="w-full sm:w-auto px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-2 border border-slate-700 hover:border-amber-500/50"
            title="Dölj pop-ups. Kontrollen är fortsatt aktiv via knappen i Headern."
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Snooza (Aktiv i Header)</span>
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            {redFlagsCount > 0 && (
              <button
                onClick={handleStandDown}
                className="w-full sm:w-auto px-4 py-2.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 font-bold text-xs rounded-xl border border-amber-500/40 transition flex items-center justify-center gap-1.5"
              >
                <HeartHandshake className="w-4 h-4 text-amber-400" />
                <span>Jag står över denna trade</span>
              </button>
            )}

            {passedAll && (
              <button
                onClick={handleConfirmFullPass}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Bekräfta & Fortsätt</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

