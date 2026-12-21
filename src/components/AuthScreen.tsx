import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { AuthUserSession, Language, SiteConfig } from '../types';
import { signInWithGoogleDrive } from '../utils/googleDriveHistory';

interface AuthScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  siteConfig: SiteConfig;
  googleClientId: string;
  onAuthenticated: (session: AuthUserSession) => void;
}

export function AuthScreen({
  language,
  onChangeLanguage,
  siteConfig,
  googleClientId,
  onAuthenticated,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'client' | 'admin'>('client');
  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMl = language === 'ml';
  const texts = siteConfig.texts[language];

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await signInWithGoogleDrive(googleClientId);
      onAuthenticated({
        role: 'client',
        name: user.name,
        email: user.email,
        picture: user.picture,
        googleAccessToken: user.accessToken,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isMl
            ? 'Gmail ലോഗിൻ പൂർത്തിയാക്കാൻ കഴിഞ്ഞില്ല.'
            : 'Could not complete Gmail sign-in.'
      );
    } finally {
      setLoading(false);
    }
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

          {/* Login Mode Switcher */}
          <div className="w-full grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3] mt-4">
            <button
              type="button"
              onClick={() => {
                setMode('client');
                setError(null);
              }}
              className={`py-2 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'client' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isMl ? 'Gmail ലോഗിൻ' : 'Gmail Access'}</span>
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
              <span>{isMl ? 'അഡ്മിൻ' : 'Admin Desk'}</span>
            </button>
          </div>

          {mode === 'client' ? (
            <div className="w-full mt-4 space-y-3">
              <p
                className="text-xs leading-relaxed font-semibold"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {isMl
                  ? 'നിങ്ങളുടെ Gmail വഴി പ്രവേശിക്കൂ. നിങ്ങളുടെ Chat History സുരക്ഷിതമായി Google Drive-ൽ സേവ് ചെയ്യപ്പെടും.'
                  : 'Sign in with Gmail to chat with VIBEY AI. Your Chat History saves automatically to your own Google Drive.'}
              </p>

              <button
                type="button"
                disabled={loading || !googleClientId}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-[#fffaf3] border border-[#e2c6ab] text-[#4b2e1b] text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
                <span>
                  {loading
                    ? isMl
                      ? 'കണക്ട് ചെയ്യുന്നു...'
                      : 'Connecting Gmail...'
                    : isMl
                      ? 'Gmail ഉപയോഗിച്ച് തുടരുക'
                      : 'Continue with Gmail'}
                </span>
              </button>

              {!googleClientId && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-900">
                  Google OAuth Client ID (<code>GOOGLE_CLIENT_ID</code>) is not configured yet.
                  Admins can set it in Vercel Env Vars or inside Admin Desk → Texts & Content.
                </div>
              )}
            </div>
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
