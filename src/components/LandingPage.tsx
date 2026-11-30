import React, { useState } from 'react';
import {
  Zap,
  ShieldCheck,
  TrendingUp,
  Brain,
  BookOpen,
  Clock,
  Lock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Chrome,
  Mail,
  UserPlus,
  LogIn,
  ChevronRight,
  BarChart3,
  LineChart,
  Target,
  HelpCircle,
  Layers,
  ShieldAlert,
  Award,
  AlertCircle,
  Play
} from 'lucide-react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  User
} from '../firebase';

interface LandingPageProps {
  currentUser: User | null;
  onEnterApp: () => void;
  onOpenAuthModal?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentUser,
  onEnterApp,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      if (isRegisterMode) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onEnterApp();
    } catch (err: any) {
      let msg = err.message || 'Autentiseringsfel inträffade.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        msg = 'Felaktig e-postadress eller lösenord.';
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'En användare med denna e-postadress finns redan.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'Lösenordet måste vara minst 6 tecken långt.';
      }
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onEnterApp();
    } catch (err: any) {
      setErrorMsg(err.message || 'Google-inloggning misslyckades.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500 selection:text-slate-950 flex flex-col justify-between overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-tr from-cyan-600 to-emerald-500 rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white">
                ICT <span className="text-cyan-400">Trading Partner</span>
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {currentUser ? (
              <button
                onClick={onEnterApp}
                className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 font-black rounded-xl transition shadow-lg shadow-cyan-500/20 text-xs flex items-center gap-2"
              >
                <span>Öppna Handelsplattformen</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onEnterApp}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl transition text-xs flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400" />
                <span>Utforska Gästläge</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Hero & Presentation */}
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative pt-10 pb-20 md:pt-16 md:pb-28 overflow-hidden">
          {/* Subtle Background Glow Gradients */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-cyan-500/10 blur-[140px] pointer-events-none rounded-full" />
          <div className="absolute top-1/3 right-10 w-[400px] h-[300px] bg-emerald-500/10 blur-[120px] pointer-events-none rounded-full" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              
              {/* Left Column: Value Proposition & Taglines */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 text-xs font-semibold tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                  <span>Sveriges Ledande AI-Partner för ICT & SMC Traders</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1]">
                  Bemästra <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400">ICT-koncepten</span> med din personliga AI-Mentor
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-normal max-w-2xl">
                  Automatisera din chart-analys, få direkt feedback på <span className="text-cyan-300 font-semibold">Fair Value Gaps</span>, <span className="text-emerald-300 font-semibold">Order Blocks</span> och <span className="text-cyan-300 font-semibold">Kill Zones</span>. Eliminera psykologiska misstag med inbyggd beteendeanalys och säker molnsynkning.
                </p>

                {/* Feature Highlights List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="flex items-center space-x-2 text-slate-300 text-xs font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Multimodal Chart AI (Vision/BILD)</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-300 text-xs font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Live Kill Zone Klocka (London/NY AM/PM)</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-300 text-xs font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Psykologisk Tilt- & FOMO-varnare</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-300 text-xs font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Säker Firebase Molnsynkning</span>
                  </div>
                </div>

                {/* Trust Metrics / Badges */}
                <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center gap-6 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-cyan-400" />
                    <span><strong>Mentorteam</strong>: Strateg, Exekutör, Risk & Coach</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-400" />
                    <span>Inspirerad av <strong>Michael J. Huddleston</strong></span>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Login / Register Presentation Box */}
              <div className="lg:col-span-5">
                <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative space-y-6">
                  {/* Subtle top badge */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center space-x-2">
                      <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-white">
                          {currentUser ? 'Välkommen tillbaka!' : isRegisterMode ? 'Skapa Ditt Konto' : 'Logga In På Kontot'}
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          {currentUser ? 'Du är inloggad och redo' : 'Gratis tillgång till alla ICT-verktyg'}
                        </p>
                      </div>
                    </div>

                    {!currentUser && (
                      <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex text-[11px] font-bold">
                        <button
                          onClick={() => { setIsRegisterMode(false); setErrorMsg(null); }}
                          className={`px-3 py-1 rounded-lg transition ${!isRegisterMode ? 'bg-cyan-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                        >
                          Logga in
                        </button>
                        <button
                          onClick={() => { setIsRegisterMode(true); setErrorMsg(null); }}
                          className={`px-3 py-1 rounded-lg transition ${isRegisterMode ? 'bg-cyan-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                        >
                          Skapa konto
                        </button>
                      </div>
                    )}
                  </div>

                  {currentUser ? (
                    <div className="space-y-4 py-2">
                      <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex items-center space-x-3">
                        <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-[10px] font-semibold text-slate-400">Aktiv Användare</p>
                          <p className="text-xs font-bold text-white truncate">{currentUser.email || currentUser.displayName || 'Traders Profil'}</p>
                          <span className="text-[10px] text-emerald-400 font-semibold block mt-0.5">Molnsynkning synkroniserad</span>
                        </div>
                      </div>

                      <button
                        onClick={onEnterApp}
                        className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black rounded-xl transition shadow-xl shadow-cyan-500/20 flex items-center justify-center space-x-2 text-xs"
                      >
                        <span>Fortsätt till handelsplattformen</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {errorMsg && (
                        <div className="p-3 bg-red-950/80 border border-red-500/50 text-red-200 rounded-xl flex items-center gap-2 text-xs">
                          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      {/* Google Quick Login Button */}
                      <button
                        onClick={handleGoogleAuth}
                        disabled={loading}
                        className="w-full py-3 bg-slate-950 hover:bg-slate-800 text-slate-100 font-bold rounded-xl border border-slate-800 transition flex items-center justify-center space-x-2.5 text-xs shadow-sm disabled:opacity-50"
                      >
                        <Chrome className="w-4 h-4 text-emerald-400" />
                        <span>Fortsätt med Google</span>
                      </button>

                      <div className="flex items-center my-2">
                        <div className="flex-grow border-t border-slate-800"></div>
                        <span className="flex-shrink mx-3 text-slate-500 font-semibold text-[10px] uppercase">eller e-post</span>
                        <div className="flex-grow border-t border-slate-800"></div>
                      </div>

                      <form onSubmit={handleEmailAuth} className="space-y-3.5">
                        <div>
                          <label className="block text-slate-300 font-bold text-[11px] mb-1">E-postadress</label>
                          <div className="relative">
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="trader@doman.se"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
                            />
                            <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                          </div>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-bold text-[11px] mb-1">Lösenord</label>
                          <div className="relative">
                            <input
                              type="password"
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
                            />
                            <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl transition flex items-center justify-center space-x-2 text-xs shadow-lg shadow-cyan-500/20 disabled:opacity-50"
                        >
                          {isRegisterMode ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                          <span>{loading ? 'Laddar...' : isRegisterMode ? 'Skapa Mitt Konto Gratis' : 'Logga In'}</span>
                        </button>
                      </form>

                      {/* Guest mode button */}
                      <div className="pt-2 border-t border-slate-800 text-center">
                        <button
                          type="button"
                          onClick={onEnterApp}
                          className="text-xs text-slate-400 hover:text-cyan-300 font-semibold transition flex items-center justify-center gap-1 mx-auto"
                        >
                          <span>Vill du bara testa först? Utforska i Gästläge</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Feature Bento Grid Presentation */}
        <section className="py-16 bg-slate-900/50 border-y border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest bg-cyan-950/80 border border-cyan-800/60 px-3 py-1 rounded-full">
                Funktionsöversikt
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Allt du behöver för institutionell precision
              </h2>
              <p className="text-slate-400 text-sm">
                Inget kladd, inga gissningar. Byggt efter Michael J. Huddlestons ICT-principer för systematisk riskhantering och edge.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Feature 1 */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition">
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl w-fit">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Multimodal Chart Analyzer</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Ladda upp skärmdumpar på dina grafer. AI vision identifierar Market Structure Shift (MSS), Fair Value Gaps (FVG) och Draw on Liquidity. Med ICT Levels Panel på grafen läser den exakta nivåer i stället för att gissa.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl w-fit">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Kill Zones & Nyhetskalender</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Kill Zones, Silver Bullet och Macros räknade i New York-tid och visade i svensk tid, även när sommartiden skiljer. Riktig ekonomisk kalender med varning ±15 min runt HIGH-impact-nyheter.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl w-fit">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Smart Trade Journaling</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Logga exekveringar, risk-reward (R:R), Silver Bullet setups, känslotillstånd och bildbevis. Beräkna din Win Rate och vinstfaktor automatiskt.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition">
                <div className="p-3 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl w-fit">
                  <Brain className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Beteende- & Tilt-Analys</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Upptäck om du hets-tradar (revenge trading) eller avviker från din riskplan. Mentorn räknar med din riktiga statistik och slutar ge entries när du nått dagens förlustgräns.
                </p>
              </div>

              {/* Feature 5 */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition">
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl w-fit">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">AI Veckorapporter</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Generera djupgående veckorapporter med konkret feedback på din prestation, vad du gjorde rätt och vad du ska fokusera på nästa vecka.
                </p>
              </div>

              {/* Feature 6 */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition">
                <div className="p-3 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-xl w-fit">
                  <Target className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Prop Firm & Risk Regler</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Sätt max daglig förlust, kontostorlek och få varningar innan du överskrider dina gränser. Perfekt för FTMO, Funding Pips och egna konton.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works Section */}
        <section className="py-16 bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-white">Så kommer du igång på 1 minut</h2>
              <p className="text-xs text-slate-400">Inga komplicerade installationer. Fungerar direkt i webbläsaren på dator och mobil.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl text-center space-y-3 relative">
                <div className="w-10 h-10 bg-cyan-500 text-slate-950 font-black rounded-full flex items-center justify-center mx-auto text-sm">
                  1
                </div>
                <h3 className="text-base font-bold text-white">Skapa konto eller välj gästläge</h3>
                <p className="text-xs text-slate-400">
                  Logga in enkelt via Google eller e-post för molnsynkning, eller utforska plattformen anonymt i gästläge.
                </p>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl text-center space-y-3 relative">
                <div className="w-10 h-10 bg-cyan-500 text-slate-950 font-black rounded-full flex items-center justify-center mx-auto text-sm">
                  2
                </div>
                <h3 className="text-base font-bold text-white">Analysera & Logga dina trades</h3>
                <p className="text-xs text-slate-400">
                  Droppa in dina chart-skärmdumpar för omedelbar AI-analys eller ställ frågor direkt till din ICT-AI mentor.
                </p>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl text-center space-y-3 relative">
                <div className="w-10 h-10 bg-cyan-500 text-slate-950 font-black rounded-full flex items-center justify-center mx-auto text-sm">
                  3
                </div>
                <h3 className="text-base font-bold text-white">Nå dina finansiella mål</h3>
                <p className="text-xs text-slate-400">
                  Följ dina veckorapporter, minska emotionella misstag och optimera din risk management över tid.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-12 bg-gradient-to-r from-cyan-950/60 via-slate-900 to-emerald-950/60 border-t border-slate-800">
          <div className="max-w-5xl mx-auto px-4 text-center space-y-6">
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Redo att ta din ICT-trading till nästa nivå?
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto">
              Börja direkt gratis. Ingen installation eller kreditkort krävs.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={onEnterApp}
                className="px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black rounded-xl transition shadow-xl shadow-cyan-500/20 text-xs flex items-center gap-2"
              >
                <span>Öppna Handelsplattformen Nu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/80 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-slate-300">ICT Trading Partner</span>
            <span>© {new Date().getFullYear()} — Alla rättigheter förbehållna</span>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={onEnterApp} className="hover:text-cyan-400 transition">
              Öppna Appen
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
