import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles, User, UserCheck } from 'lucide-react';
import type { AuthUserSession, Language, SiteConfig } from '../types';

interface AuthScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  siteConfig: SiteConfig;
  onAuthenticated: (session: AuthUserSession) => void;
}

export function AuthScreen({
  language,
  onChangeLanguage,
  siteConfig,
  onAuthenticated,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'guest' | 'admin'>('guest');
  const [guestName, setGuestName] = useState('');
  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMl = language === 'ml';
  const texts = siteConfig.texts[language];

  const handleGuestContinue = (e: FormEvent) => {
    e.preventDefault();
    onAuthenticated({
      role: 'client',
      name: guestName.trim() || (isMl ? 'ഗസ്റ്റ്' : 'Guest'),
    });
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminId.trim() || !adminPassword || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: adminId.trim(),
          password: adminPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        adminId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Invalid Admin ID or Password.');
        return;
      }
      onAuthenticated({
        role: 'admin',
        name: 'Admin Desk',
        adminId: data.adminId || adminId.trim(),
        adminPassword,
      });
    } catch {
      setError('Could not reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="vibey-bg h-[100dvh] w-full overflow-hidden flex flex-col justify-between p-4 sm:p-6"
      style={{ color: 'var(--vibey-text-primary)' }}
    >
      {/* Top Language Bar */}
      <div className="shrink-0 flex items-center justify-between max-w-4xl w-full mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[#edd4bc] text-xs font-extrabold shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>{texts.heroBadge}</span>
        </div>

        <div className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]">
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`px-3.5 py-1 text-xs font-extrabold rounded-full cursor-pointer transition-all ${
              language === 'en' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('ml')}
            className={`px-3.5 py-1 text-xs font-extrabold rounded-full cursor-pointer transition-all ${
              language === 'ml' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
            }`}
          >
            മലയാളം
          </button>
        </div>
      </div>

      {/* Centered Cute Login Card */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div className="vibey-card-surface w-full max-w-md border backdrop-blur-md p-5 sm:p-7 shadow-[0_20px_50px_rgba(92,58,36,0.12)] flex flex-col items-center text-center">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 border-2 border-white shadow-md p-1.5 mb-3 flex items-center justify-center">
            <img
              src="/assets/vibey/happy.png"
              alt={texts.brandName}
              className="w-full h-full object-contain"
            />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight">{texts.brandName}</h1>
          <p
            className="text-xs font-bold mt-0.5"
            style={{ color: 'var(--vibey-text-secondary)' }}
          >
            {texts.subtitle}
          </p>

          {/* Login Mode Switcher: Guest vs Admin */}
          <div className="w-full grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3] mt-4">
            <button
              type="button"
              onClick={() => {
                setMode('guest');
                setError(null);
              }}
              className={`py-2 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'guest' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>{isMl ? 'ഗസ്റ്റ് ലോഗിൻ' : 'Guest Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError(null);
              }}
              className={`py-2 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'admin' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isMl ? 'അഡ്മിൻ' : 'Admin Login'}</span>
            </button>
          </div>

          {mode === 'guest' ? (
            <form onSubmit={handleGuestContinue} className="w-full mt-4 space-y-3 text-left">
              <p
                className="text-xs leading-relaxed font-semibold text-center"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {isMl
                  ? 'ഇമെയിൽ ആവശ്യമില്ല! ഗസ്റ്റ് ആയി പ്രവേശിക്കാം — നിങ്ങളുടെ Chat History നിങ്ങളുടെ ഫോണിൽ/ബ്രൗസറിൽ തന്നെ സേവ് ആകും.'
                  : 'No email needed! Enter as a guest and your Chat History stays saved directly on your phone or device.'}
              </p>

              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--vibey-text-secondary)' }}>
                  {isMl ? 'നിങ്ങളുടെ പേര് (ഐച്ഛികം)' : 'Your Name (Optional)'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={isMl ? 'പേര് നൽകൂ (അല്ലെങ്കിൽ ഒഴിച്ചിടൂ)...' : 'Enter name or leave blank...'}
                    maxLength={40}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#f59e0b] hover:brightness-105 text-[#4b2e1b] text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isMl ? 'വൈബിയുമായി സംസാരിക്കൂ' : 'Continue as Guest'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} className="w-full mt-4 space-y-2.5 text-left">
              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--vibey-text-secondary)' }}>
                  Admin ID
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    placeholder="Enter Admin ID"
                    autoComplete="username"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--vibey-text-secondary)' }}>
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter Password"
                    autoComplete="current-password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b6246] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!adminId.trim() || !adminPassword || loading}
                className="w-full py-2.5 mt-1 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{loading ? 'Signing in...' : 'Sign in as Admin'}</span>
              </button>
            </form>
          )}

          {error && (
            <div className="w-full mt-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Campaign Tagline */}
      <div className="shrink-0 text-center text-[11px] font-bold opacity-80">
        {siteConfig.design.showFooterCredit && texts.footerCredit
          ? texts.footerCredit
          : 'VIBEY AI · VIBE IN VALUES'}
      </div>
    </div>
  );
}
