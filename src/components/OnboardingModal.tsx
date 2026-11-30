import React, { useState } from 'react';
import {
  Sparkles,
  MessageSquare,
  LineChart,
  ShieldAlert,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Zap,
  Settings,
  X,
  HelpCircle,
  FolderPlus,
  Sliders,
  Maximize2,
  Lock,
  Scale,
} from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings?: () => void;
  onOpenManual?: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  onOpenSettings,
  onOpenManual,
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const steps = [
    {
      title: '1. Välkommen till ICT Trading Partner',
      subtitle: 'Din institutionella AI-mentor & multimodala chart-analytiker',
      icon: Sparkles,
      iconBg: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            Plattformen är byggd för traders som vill bemästra <strong className="text-cyan-300">ICT (Inner Circle Trader) och Smart Money Concepts</strong> på ett strukturerat, känslomässigt obundet sätt.
          </p>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-cyan-400" /> Systemets kärnkomponenter:
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>Oberoende Grafläsning:</strong> Hittar o-markerade FVG, IFVG, BPR och Order Blocks på dina skärmdumpar utan att blint förlita sig på dina linjer.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>Draw On Liquidity (DOL):</strong> Fastställer den magnetiska dragningskraften mot BSL/SSL, EQH/EQL på högre tidsramar.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>Psykologiskt Skydd:</strong> Förhindrar overtrading, hämnd-trading och handel utanför Killzones.</span>
              </li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      title: '2. Lägg till Källor & Bygg din Kunskapsbas',
      subtitle: 'Mata mentorn med din egen ICT-modell, böcker & anteckningar',
      icon: FolderPlus,
      iconBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            Klicka på <strong className="text-emerald-300">Källor & Filer</strong> i chatten för källor till den här sessionen, eller lägg permanenta <strong className="text-emerald-300">Grundkällor</strong> i Inställningar → AI Partner.
          </p>
          <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-2 text-xs">
            <h4 className="font-bold text-white text-xs text-emerald-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> Vad kan du lägga till som källa?
            </h4>
            <ul className="space-y-1.5 text-slate-300">
              <li>• <strong>PDF-dokument & e-böcker:</strong> T.ex. ICT-kompendier eller regler för din prop-firm.</li>
              <li>• <strong>Textanteckningar:</strong> Din personliga Trading Plan, checklistor och modellbeskrivningar.</li>
              <li>• <strong>Visuella Käll-bilder:</strong> Exempelgrafer på perfekta setups som AI:n citerar i sina svar!</li>
            </ul>
          </div>
          <p className="text-xs text-slate-400">
            💡 <em>AI-mentorn läser och analyserar alla dina aktiva källor när den besvarar frågor i chatten!</em>
          </p>
        </div>
      ),
    },
    {
      title: '3. Ditt Mentorteam & Snabb-knappar',
      subtitle: 'Fyra specialister som tar över efter läget – och dina egna mallar',
      icon: Sliders,
      iconBg: 'bg-purple-500/20 text-purple-400 border-purple-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            Mentorn är ett <strong className="text-purple-300">team</strong>. På Auto leder den som passar situationen; byt via <strong className="text-purple-300">Mentorteam</strong> i chatten eller Inställningar:
          </p>
          <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-2 text-xs">
            <ul className="space-y-2 text-slate-300">
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span><strong>🧭 Strategen · 🎯 Exekutören · 🛡️ Riskchefen · 🧠 Coachen:</strong> HTF och DOL, entries på 1m–15m, kontoskydd med dina riktiga siffror, och beslut/psykologi. Välj ton (Proffs, Rak, Pedagogisk, Hård, ICT-purist) – tonen ändrar inte vad mentorn vet.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span><strong>⚡ Anpassade Snabb-knappar:</strong> Skapa egna prompt-knappar för chatten med din analysstruktur så klistras de in med 1 klick!</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span><strong>Risk- & Kontoregler:</strong> Sätt max förlust per dag och max antal trades. När en gräns nås tar Riskchefen över och mentorn ger inga fler entries den dagen.</span>
              </li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      title: '4. Chatten känner av läget',
      subtitle: 'Auto / Kort / Utförlig – och 4-punkts protokollet',
      icon: MessageSquare,
      iconBg: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            På <strong className="text-cyan-300">Auto</strong> blir svaret kort när du delar en 1m/5m-graf eller skriver "läget?", och utförligt vid HTF-frågor. Välj <strong className="text-cyan-300">Kort</strong> eller <strong className="text-cyan-300">Utförlig</strong> under textfältet för att styra själv. Vill du ge mer kontext, använd protokollet:
          </p>
          <div className="bg-slate-950 border border-cyan-500/40 p-3 rounded-2xl font-mono text-xs text-cyan-200 space-y-1 shadow-inner">
            <div className="font-bold text-white mb-1">⚡ 4-Point Protocol:</div>
            <div>1. HTF NARRATIVE: (e.g. 1D Bearish, DOL = HTF Monthly FVG at 26,800)</div>
            <div>2. TIME & KILL ZONE: (e.g. 15:52 svensk tid, NY AM Kill Zone – Macro 2)</div>
            <div>3. LIQUIDITY SWEEP: (e.g. London Low swept at 15:31)</div>
            <div>4. CHART SCREENSHOT: (Attach 1m/5m + 15m/1h charts via Ctrl+V or Drag & Drop)</div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            <Maximize2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span><strong>Resizbar ruta:</strong> Dra i det nedre högra hörnet på textrutan i chatten om du vill skriva längre texter eller analysanteckningar!</span>
          </div>
        </div>
      ),
    },
    {
      title: '5. Multi-Modal Vision Chart-Analys (Crypto, Daily, Weekly & Monthly)',
      subtitle: 'Skanna och jämför grafer över alla tillgångsslag och tidsramar',
      icon: LineChart,
      iconBg: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            I fliken <strong className="text-blue-300">Chart-Analys</strong> eller i chatten laddar du upp grafer med <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-xs text-cyan-300 border border-slate-700">Ctrl+V</kbd> eller filuppladdning.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-1">
              <span className="font-bold text-cyan-400 block">Stöd för alla tillgångar:</span>
              <p className="text-slate-400">Index (NQ, ES, YM), Crypto (BTC, ETH, SOL, XRP), Forex (EURUSD, GBPUSD) & Råvaror (Guld, Silver, Olja).</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-1">
              <span className="font-bold text-emerald-400 block">Alla Tidsramar (HTF & LTF):</span>
              <p className="text-slate-400">Välj från 1m/3m/5m scalping ända upp till 1D Daily, 1W Weekly och 1M Monthly Makro-narrativ!</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: '6. Pre-Session Rutin & Känslomässig Disciplin-Check',
      subtitle: 'Förbered hjärnan och undvik FOMO & hämnd-trading',
      icon: ShieldAlert,
      iconBg: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            I headern hittar du verktyg som håller din handelssäkerhet på topp:
          </p>
          <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-white">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>Automatisk Disciplin-Check:</span>
            </div>
            <p className="text-slate-400">
              Systemet uppmanar dig med jämna mellanrum (standard var 30:e minut, ändras i Inställningar) att skatta ditt mentala fokus (1–10). Vid låga poäng låses eller varnas du från att lägga impulsiva trades.
            </p>
            <div className="pt-1 text-cyan-300 font-semibold border-t border-slate-800">
              💡 Kör även <strong>Pre-Session Rutinen</strong> i toppmenyn före NY AM Kill Zone (08:30 NY-tid, normalt 14:30 svensk tid). Den visar dagens riktiga HIGH-impact-nyheter.
            </div>
          </div>
        </div>
      ),
    },
    {
      title: '7. Manual, Ansvarsfriskrivning & Support',
      subtitle: 'Läs bruksanvisningen och juridiska villkor när du vill',
      icon: BookOpen,
      iconBg: 'bg-teal-500/20 text-teal-400 border-teal-500/40',
      content: (
        <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
          <p>
            Vill du läsa en detaljerad beskrivning av hela plattformen eller granska riskvillkoren?
          </p>
          <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <Scale className="w-4 h-4 text-amber-400" />
              <span>Manual & Juridik-knappen i toppmenyn:</span>
            </div>
            <p className="text-slate-400">
              I headern kan du när som helst klicka på <strong>Manual & Juridik</strong> för att slå upp sökbara kapitler samt läsa ansvarsfriskrivningen.
            </p>
          </div>
          <p className="text-xs text-slate-400">
            💡 <em>Du kan också när som helst klicka på <strong>Guidad Tour</strong> i headern för att öppna den här guiden igen!</em>
          </p>
        </div>
      ),
    },
  ];

  const currentStepData = steps[currentStep];
  const Icon = currentStepData.icon;

  const handleFinish = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl border ${currentStepData.iconBg} shadow-md`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-cyan-400 uppercase tracking-widest block">
                Guidad Interaktiv Tour • Steg {currentStep + 1} av {steps.length}
              </span>
              <h3 className="text-lg font-bold text-white leading-tight">{currentStepData.title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            title="Stäng turen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex-1 overflow-y-auto max-h-[60vh]">
          <p className="text-xs font-semibold text-slate-400 mb-4">{currentStepData.subtitle}</p>
          {currentStepData.content}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3">
          {/* Progress dots */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[200px] py-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className={`h-2 rounded-full transition-all shrink-0 ${
                  idx === currentStep ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-600'
                }`}
                title={`Gå till steg ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Bakåt</span>
              </button>
            )}

            {currentStep < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep + 1)}
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-cyan-600/20 flex items-center gap-1"
              >
                <span>Nästa</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-slate-950" />
                <span>Börja Handla & Analysera!</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
