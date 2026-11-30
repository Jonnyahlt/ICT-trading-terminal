import React, { useState } from 'react';
import { BookOpen, ShieldAlert, FileText, CheckCircle2, Zap, Settings, X, Search, ChevronRight, Lock, AlertTriangle, Scale } from 'lucide-react';

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings?: () => void;
  initialTab?: 'manual' | 'disclaimer';
}

export const ManualModal: React.FC<ManualModalProps> = ({
  isOpen,
  onClose,
  onOpenSettings,
  initialTab = 'manual',
}) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'disclaimer'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const manualSections = [
    {
      id: 'ai-mentor',
      title: '1. Mentorteamet, svarslägen & 4-punkts protokollet',
      icon: Zap,
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Mentorn är ett <strong className="text-cyan-300">team med fyra roller</strong> som bygger på ICT (Inner Circle Trader). Varje roll har egna fakta och hårda regler:
          </p>
          <ul className="space-y-1 text-slate-300">
            <li>🧭 <strong>Strategen</strong> – HTF-bias, Draw on Liquidity och planen före sessionen.</li>
            <li>🎯 <strong>Exekutören</strong> – entries på 1m–15m enligt namngivna modeller (Silver Bullet, 2022-modellen, Unicorn, OTE, SMT), eller ett tydligt nej.</li>
            <li>🛡️ <strong>Riskchefen</strong> – kontraktsstorlek, expectancy och dina gränser. Tar alltid över när en gräns är nådd.</li>
            <li>🧠 <strong>Coachen</strong> – beslut och psykologi utifrån din egen journal.</li>
          </ul>
          <p className="text-slate-400">
            På <strong>Auto</strong> väljer appen vem som leder. Varje svar visar rollen. Tonen (Proffs, Rak, Pedagogisk, Hård, ICT-purist) ändrar bara hur mentorn låter.
          </p>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-1">
            <h5 className="font-bold text-white text-xs text-cyan-400">Svarslängd (Auto / Kort / Utförlig)</h5>
            <ul className="space-y-1 text-slate-300">
              <li>• 1m/5m-graf eller NQ/ES sida vid sida → bias på en rad och 1–3 entry-alternativ.</li>
              <li>• "läget?" → 3–5 punkter: session, DOL, vad som är taget, nästa nyhet.</li>
              <li>• HTF-fråga, bias eller veckoplan → full genomgång.</li>
            </ul>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-2">
            <h5 className="font-bold text-white text-xs text-cyan-400">⚡ 4-Punkts Protokollet (Snabb-mall):</h5>
            <p className="text-slate-400">
              För att få maximalt skarp analys från mentorn rekommenderas att klicka på knappen <strong>⚡ 4-punkts protokoll</strong> vid chatten:
            </p>
            <ol className="list-decimal pl-4 space-y-1 text-slate-300">
              <li><strong>HTF Narrative:</strong> T.ex. "1D Bearish, DOL = HTF Monthly FVG 26,800".</li>
              <li><strong>Tid & Killzone:</strong> T.ex. "15:52 svensk tid, NY AM Kill Zone – Macro 2".</li>
              <li><strong>Likviditet (Sweep):</strong> T.ex. "London Low svept 15:31".</li>
              <li><strong>Skärmdump:</strong> Bifoga 1m/5m + 15m/1h grafer i samma chattmeddelande.</li>
            </ol>
          </div>
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[11px] text-slate-400">
            💡 <strong>Anpassa snabbknappar:</strong> Klicka på <strong className="text-white">Inställningar (Kugghjulet) → Snabbknappar för Chatten</strong> för att redigera eller skapa nya knappar med egna mallar!
          </div>
        </div>
      ),
    },
    {
      id: 'chart-analyzer',
      title: '2. Multi-Modal Vision AI Chart-Analys',
      icon: FileText,
      iconBg: 'text-purple-400',
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Vision AI-motorn skannar skärmdumpar oberoende utan att enbart förlita sig på vad du själv ritat.
          </p>
          <ul className="space-y-1.5 list-disc pl-4 text-slate-300">
            <li><strong>Oberoende PD-array detektering:</strong> Identifierar Fair Value Gaps (FVG), Inversion FVG (IFVG), Balanced Price Ranges (BPR) och Order Blocks (OB).</li>
            <li><strong>Zon-kritik:</strong> Om du ritat ut en FVG i Premium när priset borde söka rabatt (Discount), kommer AI:n förklara varför en annan FVG är mer högsannolik.</li>
            <li><strong>Draw On Liquidity (DOL):</strong> Fastställer den magnetiska dragningskraften mot BSL (Buy-side) eller SSL (Sell-side).</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'discipline-mindset',
      title: '3. Disciplin-Check & Pre-Session Rutin',
      icon: ShieldAlert,
      iconBg: 'text-amber-400',
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Disciplinkontrollen skyddar ditt handelskonto från känslomässigt drivna misstag.
          </p>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-2">
            <p>
              Med jämna mellanrum (standard var 30:e minut, ändras i Inställningar) eller manuellt öppnas <strong>Disciplin-Checken</strong>. Du skattar ditt känslotillstånd (1–10).
            </p>
            <ul className="space-y-1 text-slate-400">
              <li>• Vid låg poäng aktiveras en <strong>nedkylningsperiod</strong> där du ombeds kliva bort från skärmen.</li>
              <li>• Du kan temporärt snooza påminnelser i headern under pågående trade.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'journal-analytics',
      title: '4. Trade Logg & Beteende-Analytics',
      icon: BookOpen,
      iconBg: 'text-emerald-400',
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Registrera alla utförda trades i <strong>Trade Loggen</strong> för att bygga en institutionell historik.
          </p>
          <ul className="space-y-1.5 list-disc pl-4 text-slate-300">
            <li>Beteende-Analytics analyserar din Win Rate, Risk/Reward (R:R) och identifierar när du riskerar FOMO eller overtrading.</li>
            <li>Exportera din historik till JSON eller ladda ned rapporter för din veckoutvärdering.</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'cloud-sync',
      title: '5. Molnsynk & Kontohantering',
      icon: Lock,
      iconBg: 'text-cyan-400',
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Med inbyggd <strong>Firebase-molnsynk</strong> sparas dina trades, källor, anteckningar och mentor-minnen automatiskt på alla dina enheter när du är inloggad.
          </p>
        </div>
      ),
    },
    {
      id: 'ict-panel',
      title: '6. ICT Levels Panel – exakta nivåer i skärmdumpen',
      icon: CheckCircle2,
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Lägg indikatorn <strong className="text-cyan-300">ICT Levels Panel (AI-läsbar)</strong> på grafen i TradingView (Indikatorer → Mina skript). Den skriver ut exakta nivåer i en tabell som mentorn läser av i din skärmdump:
          </p>
          <ul className="space-y-1 text-slate-400">
            <li>• Närmaste otagna BSL/SSL och otagna dagliga swing highs/lows (DOL-kandidater).</li>
            <li>• PWH/PWL, PDH/PDL, Asia- och London-high/low med status TAGEN/otagen.</li>
            <li>• Midnight Open, NDOG, NWOG och PD-range EQ (Premium/Discount).</li>
            <li>• Närmaste olösta FVG på grafens tidsram, 1H och 4H (med CE).</li>
          </ul>
          <p className="text-slate-400">Utan panelen läser mentorn av priser från bilden och markerar dem som ungefärliga.</p>
        </div>
      ),
    },
    {
      id: 'calendar-risk',
      title: '7. Nyhetskalender & risk-veto',
      icon: AlertTriangle,
      content: (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            Tickern och mentorn använder en <strong className="text-cyan-300">riktig ekonomisk kalender</strong>. Alla Kill Zones och Macros räknas i New York-tid och visas i svensk tid, även de veckor då USA och EU byter sommartid vid olika datum.
          </p>
          <ul className="space-y-1 text-slate-400">
            <li>• Inom ±15 min från en HIGH-impact-nyhet avråder mentorn från ny entry.</li>
            <li>• När dagens förlustgräns, max antal trades eller kritisk tilt nås leder Riskchefen och ger inga nya entries.</li>
            <li>• Statistiken bygger på dina egna trades. Exempeltrades i gästläget räknas inte.</li>
          </ul>
        </div>
      ),
    },
  ];

  const filteredSections = manualSections.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-2xl">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Plattform Manual & Juridisk Ansvarsfriskrivning
              </h3>
              <p className="text-xs text-slate-400">
                Lär dig alla funktioner & läs de juridiska användarvillkoren
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-6">
          <button
            onClick={() => setActiveTab('manual')}
            className={`py-3 px-4 font-bold text-xs border-b-2 transition flex items-center gap-2 ${
              activeTab === 'manual'
                ? 'border-cyan-400 text-cyan-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Bruksanvisning / Manual</span>
          </button>
          <button
            onClick={() => setActiveTab('disclaimer')}
            className={`py-3 px-4 font-bold text-xs border-b-2 transition flex items-center gap-2 ${
              activeTab === 'disclaimer'
                ? 'border-amber-400 text-amber-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Juridisk Ansvarsfriskrivning & Risk</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'manual' ? (
            <div className="space-y-5">
              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Sök i manualen (t.ex. 4-punkts protokoll, vision, killzone)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl pl-9 pr-4 py-2.5 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              {/* Manual sections list */}
              <div className="space-y-4">
                {filteredSections.map((sec) => (
                  <div key={sec.id} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 className="font-bold text-white text-sm flex items-center gap-2 border-b border-slate-800/80 pb-2">
                      <sec.icon className={`w-4 h-4 ${sec.iconBg || 'text-cyan-400'}`} />
                      <span>{sec.title}</span>
                    </h4>
                    {sec.content}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 text-xs text-slate-300 leading-relaxed">
              <div className="bg-amber-950/40 border-2 border-amber-500/40 p-4 rounded-2xl space-y-2">
                <h4 className="font-extrabold text-amber-300 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  VIKTIGT MEDDELANDE OCH DISCLAIMER (RISK DISCLAIMER)
                </h4>
                <p className="text-amber-200/90 text-xs">
                  Vänligen läs följande juridiska villkor noggrant innan du använder ICT Trading Partner. Genom att använda plattformen godkänner du alla nedanstående punkter utan förbehåll.
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-4">
                <div className="space-y-1">
                  <h5 className="font-bold text-white text-xs text-cyan-400">1. Endast i Utbildnings- och Pedagogiskt Syfte (Not Financial Advice)</h5>
                  <p className="text-slate-400">
                    Allt innehåll, alla analyser, AI-genererade förslag, grafelement och simuleringar som tillhandahålls i ICT Trading Partner utgör enbart <strong>pedagogisk och teoretisk information</strong>. Ingenting på denna plattform ska tolkas som finansiell rådgivning, investeringsrekommendationer, köp/sälj-signaler eller anmodan att handla med värdepapper.
                  </p>
                </div>

                <div className="space-y-1">
                  <h5 className="font-bold text-white text-xs text-cyan-400">2. Hög Risk vid Hävstångshandel (Futures, Forex & Options Risk)</h5>
                  <p className="text-slate-400">
                    Handel med finansiella derivat inklusive terminer (Futures t.ex. NQ, ES), valutor (Forex), krypto och optioner innebär <strong>substantiell och extremt hög finansiell risk</strong>. Hävstångseffekter kan arbeta både för och emot dig. Det finns en påtaglig risk att du förlorar hela ditt kapital eller mer än ditt ursprungliga insatta kapital. Du bör aldrig investera eller riskera pengar som du inte har råd att förlora helt.
                  </p>
                </div>

                <div className="space-y-1">
                  <h5 className="font-bold text-white text-xs text-cyan-400">3. Fullständigt Fråntagande av Ansvar (Limitation of Liability)</h5>
                  <p className="text-slate-400">
                    Ägarna, utvecklarna, leverantörerna och distributörerna av ICT Trading Partner samt leverantörer av AI-modeller (inklusive Google Gemini API) <strong>fråntar sig allt juridiskt och ekonomiskt ansvar</strong> för alla typer av skador, direkta förluster, följdförluster eller uteblivna vinster som kan uppstå till följd av din användning av plattformen, tekniska avbrott, felaktiga AI-analyser eller handelsbeslut du fattar.
                  </p>
                </div>

                <div className="space-y-1">
                  <h5 className="font-bold text-white text-xs text-cyan-400">4. Användarens Eget och Exklusiva Ansvar</h5>
                  <p className="text-slate-400">
                    Du bär det <strong>100% fullständiga och exklusiva ansvaret</strong> för alla transaktioner, positioner, orderläggningar, stopp-loss-inställningar och risknivåer du utför hos din mäklare (t.ex. Topstep, Tradovate, NinjaTrader, Interactive Brokers). AI-modellen eller verktygen tar inga handelsbeslut åt dig.
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <h5 className="font-bold text-white text-xs text-amber-400">5. U.S. CFTC RULE 4.41 - HYPOTHETICAL PERFORMANCE DISCLAIMER</h5>
                  <p className="text-slate-400 font-mono text-[11px] leading-relaxed bg-slate-900 p-3 rounded-xl border border-slate-800">
                    HYPOTHETICAL OR SIMULATED PERFORMANCE RESULTS HAVE CERTAIN LIMITATIONS. UNLIKE AN ACTUAL PERFORMANCE RECORD, SIMULATED RESULTS DO NOT REPRESENT ACTUAL TRADING. ALSO, SINCE THE TRADES HAVE NOT BEEN EXECUTED, THE RESULTS MAY HAVE UNDER- OR OVER-COMPENSATED FOR THE IMPACT, IF ANY, OF CERTAIN MARKET FACTORS, SUCH AS LACK OF LIQUIDITY. SIMULATED TRADING PROGRAMS IN GENERAL ARE ALSO SUBJECT TO THE FACT THAT THEY ARE DESIGNED WITH THE BENEFIT OF HINDSIGHT. NO REPRESENTATION IS BEING MADE THAT ANY ACCOUNT WILL OR IS LIKELY TO ACHIEVE PROFITS OR LOSSES SIMILAR TO THOSE SHOWN.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 flex justify-between items-center">
          <p className="text-[11px] text-slate-500">
            ICT Trading Partner v2.5 • Institutional AI Workspace
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition"
          >
            Stäng
          </button>
        </div>
      </div>
    </div>
  );
};
