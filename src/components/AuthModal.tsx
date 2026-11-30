import React, { useState, useEffect } from 'react';
import {
  X,
  LogIn,
  UserPlus,
  Shield,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Chrome,
  UserCheck,
  Lock,
  User as UserIcon,
  Mail,
  Key,
  KeyRound,
  RefreshCw,
  Copy,
  Check,
  Edit2,
  ShieldCheck,
  LogOut,
  Send
} from 'lucide-react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  firebaseSignOut,
  updateProfile,
  updatePassword,
  updateEmail,
  sendPasswordResetEmail,
  User
} from '../firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, currentUser }) => {
  // Auth Form State (Logged out)
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Profile Edit State (Logged in)
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'SECURITY' | 'CLOUD'>('PROFILE');
  const [displayName, setDisplayName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.displayName || '');
      setNewEmail(currentUser.email || '');
    }
  }, [currentUser]);

  if (!isOpen) return null;

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 5000);
  };

  // Auth Handlers
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      if (isRegisterMode) {
        await createUserWithEmailAndPassword(auth, email, password);
        showSuccess('Konto skapat framgångsrikt!');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        showSuccess('Välkommen tillbaka! Du är inloggad.');
      }
      onClose();
    } catch (err: any) {
      let msg = err.message || 'Autentiseringsfel inträffade.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        msg = 'Felaktig e-post eller lösenord.';
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'En användare med denna e-postadress finns redan.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'Lösenordet måste vara minst 6 tecken långt.';
      }
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showSuccess('Inloggad med Google!');
      onClose();
    } catch (err: any) {
      showError(err.message || 'Google-inloggning misslyckades.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await firebaseSignOut(auth);
      showSuccess('Du har loggats ut.');
      onClose();
    } catch (err: any) {
      showError(err.message);
    }
  };

  // Profile Update Handlers
  const handleUpdateProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await updateProfile(currentUser, { displayName: displayName.trim() });
      showSuccess('✓ Visningsnamn uppdaterat!');
    } catch (err: any) {
      showError(err.message || 'Kunde inte uppdatera namnet.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEmailAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newEmail.trim()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await updateEmail(currentUser, newEmail.trim());
      showSuccess('✓ E-postadress uppdaterad!');
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        showError('Av säkerhetsskäl måste du logga ut och in igen för att ändra e-postadress.');
      } else {
        showError(err.message || 'Kunde inte uppdatera e-postadressen.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (newPassword.length < 6) {
      showError('Lösenordet måste bestå av minst 6 tecken.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showError('Lösenorden matchar inte.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      await updatePassword(currentUser, newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showSuccess('✓ Lösenordet har ändrats framgångsrikt!');
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        showError('Av säkerhetsskäl krävs en färsk inloggning. Logga ut och in igen för att byta lösenord.');
      } else {
        showError(err.message || 'Kunde inte uppdatera lösenordet.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!currentUser?.email) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      showSuccess(`✓ Återställningslänk skickad till ${currentUser.email}!`);
    } catch (err: any) {
      showError(err.message || 'Kunde inte skicka återställningslänk.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUid = () => {
    if (currentUser?.uid) {
      navigator.clipboard.writeText(currentUser.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-5 relative my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
          <div className="p-3 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-2xl shadow-inner">
            {currentUser ? <UserCheck className="w-6 h-6 text-cyan-400" /> : <Lock className="w-6 h-6 text-cyan-400" />}
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-white">
              {currentUser ? 'Min Profil & Kontohantering' : isRegisterMode ? 'Skapa Konto' : 'Logga In'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentUser
                ? 'Hantera dina personliga profiler, e-post, lösenord och molnsynkronisering.'
                : 'Säker Firebase-autentisering & gratis molnsynkning för dina trades och inställningar.'}
            </p>
          </div>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="p-3 bg-red-950/80 border border-red-500/80 text-red-200 rounded-2xl text-xs flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 bg-emerald-950/80 border border-emerald-500/80 text-emerald-200 rounded-2xl text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* LOGGED IN USER PROFILE VIEW */}
        {currentUser ? (
          <div className="space-y-4 text-xs">
            {/* Profile Navigation Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveTab('PROFILE')}
                className={`py-2 px-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'PROFILE'
                    ? 'bg-cyan-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Profil</span>
              </button>

              <button
                onClick={() => setActiveTab('SECURITY')}
                className={`py-2 px-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'SECURITY'
                    ? 'bg-cyan-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Säkerhet</span>
              </button>

              <button
                onClick={() => setActiveTab('CLOUD')}
                className={`py-2 px-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'CLOUD'
                    ? 'bg-cyan-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Molnsynk</span>
              </button>
            </div>

            {/* TAB 1: PROFILE DETAILS & EDITING */}
            {activeTab === 'PROFILE' && (
              <div className="space-y-4 animate-fade-in">
                {/* User Avatar Badge */}
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-cyan-600 to-blue-700 text-white rounded-2xl font-black text-lg flex items-center justify-center shadow-lg uppercase">
                      {(currentUser.displayName || currentUser.email || 'U').substring(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {currentUser.displayName || 'Anonym Tradare'}
                      </p>
                      <p className="text-xs text-slate-400">{currentUser.email}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold mt-0.5">
                        <CheckCircle2 className="w-3 h-3" /> E-post Verifierad
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleCopyUid}
                    className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition flex items-center gap-1 text-[11px]"
                    title="Kopiera unikt Användar-ID"
                  >
                    {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUid ? 'Kopierad' : 'UID'}</span>
                  </button>
                </div>

                {/* Edit Display Name Form */}
                <form onSubmit={handleUpdateProfileName} className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl space-y-2">
                  <label className="block text-slate-300 font-semibold text-xs flex items-center justify-between">
                    <span>Ändra Visningsnamn</span>
                    <Edit2 className="w-3.5 h-3.5 text-cyan-400" />
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ditt Namn / Nickname"
                      className="flex-grow bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      disabled={loading || displayName === currentUser.displayName}
                      className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition text-xs disabled:opacity-50"
                    >
                      Spara
                    </button>
                  </div>
                </form>

                {/* Edit Email Form */}
                <form onSubmit={handleUpdateEmailAddress} className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl space-y-2">
                  <label className="block text-slate-300 font-semibold text-xs flex items-center justify-between">
                    <span>Ändra E-postadress</span>
                    <Mail className="w-3.5 h-3.5 text-cyan-400" />
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="ny.epost@doman.se"
                      className="flex-grow bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      disabled={loading || newEmail === currentUser.email}
                      className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition text-xs disabled:opacity-50"
                    >
                      Uppdatera
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: SECURITY & PASSWORD */}
            {activeTab === 'SECURITY' && (
              <div className="space-y-4 animate-fade-in">
                {/* Change Password Form */}
                <form onSubmit={handleUpdatePassword} className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Key className="w-4 h-4 text-cyan-400" /> Ändra Lösenord
                    </span>
                    <span className="text-[10px] text-slate-400">Minst 6 tecken</span>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Nytt Lösenord</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Bekräfta Nytt Lösenord</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !newPassword}
                    className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black rounded-xl transition text-xs shadow-md disabled:opacity-50"
                  >
                    {loading ? 'Sparas...' : 'Uppdatera Lösenord'}
                  </button>
                </form>

                {/* Password Reset via Email Option */}
                <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl space-y-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Send className="w-4 h-4 text-emerald-400" /> Skicka Återställningslänk
                  </span>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Vill du hellre få en e-postlänk för att återställa eller byta ditt lösenord? Click below.
                  </p>
                  <button
                    onClick={handleSendPasswordReset}
                    disabled={loading}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold rounded-xl border border-slate-700 transition text-xs w-full flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Skicka återställnings-mejl till {currentUser.email}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: CLOUD SYNC & ACCOUNT STATUS */}
            {activeTab === 'CLOUD' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-emerald-950 text-emerald-400 rounded-xl border border-emerald-800">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">Molnsynkronisering (Firestore)</h4>
                      <p className="text-[11px] text-emerald-400 font-medium">Aktiv & Realtime Ansluten</p>
                    </div>
                  </div>

                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Alla dina registrerade trades, konton, riskparametrar och ICT-mentorminnen sparas i krypterad Firestore-databas bunden till ditt unika konto.
                  </p>

                  <div className="p-2.5 bg-slate-900 rounded-xl text-[11px] font-mono text-slate-300 border border-slate-800 space-y-1">
                    <div><strong>UID:</strong> {currentUser.uid}</div>
                    <div><strong>Provider:</strong> {currentUser.providerData[0]?.providerId || 'password'}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Logout Button */}
            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={handleSignOut}
                className="w-full py-2.5 bg-red-950/60 hover:bg-red-900 border border-red-500/50 text-red-200 font-bold rounded-xl transition text-xs flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4 text-red-400" />
                <span>Logga Ut från kontot</span>
              </button>
            </div>
          </div>
        ) : (
          /* LOGGED OUT AUTHENTICATION FORM */
          <div className="space-y-4 text-xs">
            {/* Google Quick Login */}
            <button
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 transition flex items-center justify-center space-x-2 text-xs shadow-sm disabled:opacity-50"
            >
              <Chrome className="w-4 h-4 text-emerald-400" />
              <span>Fortsätt med Google</span>
            </button>

            <div className="flex items-center my-3">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-slate-500 font-semibold text-[10px] uppercase">eller med e-post</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">E-postadress</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="din.epost@doman.se"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Lösenord</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black rounded-xl transition flex items-center justify-center space-x-2 text-xs shadow-lg shadow-cyan-600/20 disabled:opacity-50"
              >
                {isRegisterMode ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                <span>{loading ? 'Bearbetar...' : isRegisterMode ? 'Skapa Konto' : 'Logga In'}</span>
              </button>
            </form>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setErrorMsg(null);
                }}
                className="text-cyan-400 hover:underline font-semibold"
              >
                {isRegisterMode ? 'Har du redan ett konto? Logga in här' : 'Inget konto än? Skapa ett konto gratis'}
              </button>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>100% Gratis Serverlös Drift:</strong> Firebase Firestore har en generös frikvot vilket gör att dina trades och inställningar synkas helt gratis.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
