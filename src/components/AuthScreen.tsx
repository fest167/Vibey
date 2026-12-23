import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Sparkles, UserCheck } from 'lucide-react';
import type {
  AuthUserSession,
  ChatMessage,
  Language,
  SiteConfig,
  UserGameProgress,
  UserValueChecks,
} from '../types';

export interface SyncedUserPayload {
  messages?: ChatMessage[];
  valueChecks?: UserValueChecks;
  gameProgress?: UserGameProgress;
}

interface AuthScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  siteConfig: SiteConfig;
  onAuthenticated: (session: AuthUserSession, syncedData?: SyncedUserPayload) => void;
}

export function AuthScreen({
  language,
  onChangeLanguage,
  siteConfig,
  onAuthenticated,
}: AuthScreenProps) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMl = language === 'ml';
  const texts = siteConfig.texts[language];
  const cleanIdPreview = loginId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const rawId = loginId.trim();
    if (!rawId || !password || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: rawId,
          password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        role?: 'admin' | 'client';
        adminId?: string;
        username?: string;
        displayName?: string;
        error?: string;
        data?: SyncedUserPayload;
      };

      if (!res.ok || !data.ok) {
        setError(
          data.error ||
            (isMl
              ? 'ID അല്ലെങ്കിൽ പാസ്‌വേഡ് ശരിയല്ല.'
              : 'Could not sign in with that ID and password.')
        );
        return;
      }

      if (data.role === 'admin') {
        onAuthenticated({
          role: 'admin',
          name: 'Admin Desk',
          adminId: data.adminId || rawId,
          adminPassword: password,
        });
        return;
      }

      if (!data.username) {
        setError(isMl ? 'ലോഗിൻ ചെയ്യാൻ കഴിഞ്ഞില്ല.' : 'Could not complete sign in.');
        return;
      }

      onAuthenticated(
        {
          role: 'client',
          name: data.displayName || data.username,
          username: data.username,
          pin: password.trim(),
        },
        data.data
      );
    } catch {
      setError(
        isMl
          ? 'സെർവറുമായി ബന്ധപ്പെടാൻ കഴിഞ്ഞില്ല. ഇന്റർനെറ്റ് പരിശോധിക്കൂ.'
          : 'Could not reach Vibey server. Please check your connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="vibey-bg h-[100dvh] w-full overflow-hidden flex flex-col justify-between p-4 sm:p-6"
      style={{ color: 'var(--vibey-text-primary)' }}
    >
      {/* Top Status Bar */}
      <div className="shrink-0 flex items-center justify-between max-w-4xl w-full mx-auto gap-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[#edd4bc] text-xs font-extrabold shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>{texts.heroBadge}</span>
        </div>

        <div
          role="group"
          aria-label="Language"
          className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]"
        >
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`px-3 py-1 text-xs font-extrabold rounded-full cursor-pointer transition-all ${
              language === 'en' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('ml')}
            className={`px-3 py-1 text-xs font-extrabold rounded-full cursor-pointer transition-all ${
              language === 'ml' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
            }`}
          >
            മലയാളം
          </button>
        </div>
      </div>

      {/* Centered Unified Login Card */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-2">
        <div className="vibey-card-surface w-full max-w-md border backdrop-blur-md p-5 sm:p-6 shadow-[0_20px_50px_rgba(92,58,36,0.12)] flex flex-col items-center text-center max-h-full overflow-y-auto custom-scrollbar">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 border-2 border-white shadow-md p-1.5 mb-2.5 flex items-center justify-center shrink-0">
            <img
              src="/assets/vibey/happy.png"
              alt={texts.brandName}
              className="w-full h-full object-contain"
            />
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {texts.brandName}
          </h1>
          <p
            className="text-xs font-bold mt-0.5"
            style={{ color: 'var(--vibey-text-secondary)' }}
          >
            {texts.subtitle}
          </p>

          <form onSubmit={handleSubmit} className="w-full mt-4 space-y-3 text-left">
            <p
              className="text-[11px] leading-snug font-semibold text-center px-1"
              style={{ color: 'var(--vibey-text-secondary)' }}
            >
              {isMl
                ? 'നിങ്ങളുടെ ID-യും Password-ഉം നൽകി പ്രവേശിക്കൂ. പുതിയ ID ആണെങ്കിൽ പുതിയ പേജ് തുറക്കും; പഴയ ID ആണെങ്കിൽ നിങ്ങളുടെ പേജ് ലഭിക്കും.'
                : 'Enter your ID and Password to continue. New IDs create a private page automatically; existing IDs open your saved page.'}
            </p>

            <div>
              <label
                className="block text-[11px] font-bold mb-1"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {isMl ? 'ID / യൂസർനെയിം (3–24 അക്ഷരങ്ങൾ)' : 'ID / Username (3–24 chars)'}
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder={isMl ? 'ഉദാ: ahmad_vibes' : 'e.g. ahmad_vibes'}
                  maxLength={32}
                  autoComplete="username"
                  required
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              {cleanIdPreview && (
                <p className="text-[10px] font-bold text-[#8b6246] mt-0.5 pl-1">
                  ID: <span className="text-[#4b2e1b]">{cleanIdPreview}</span>
                </p>
              )}
            </div>

            <div>
              <label
                className="block text-[11px] font-bold mb-1"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {isMl ? 'പാസ്‌വേഡ് (കുറഞ്ഞത് 4 അക്ഷരങ്ങൾ)' : 'Password (4+ characters)'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isMl ? 'പാസ്‌വേഡ് നൽകൂ' : 'Enter password'}
                  minLength={4}
                  maxLength={32}
                  autoComplete="current-password"
                  required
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
              disabled={loading || cleanIdPreview.length < 3 || password.trim().length < 4}
              className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#f59e0b] hover:brightness-105 text-[#4b2e1b] text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {loading
                  ? isMl
                    ? 'പരിശോധിക്കുന്നു...'
                    : 'Signing in...'
                  : isMl
                    ? 'പ്രവേശിക്കുക'
                    : 'Sign In / Continue'}
              </span>
            </button>
          </form>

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
