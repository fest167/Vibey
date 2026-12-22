import { useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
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
  const [mode, setMode] = useState<'user' | 'admin'>('user');
  const [userFlow, setUserFlow] = useState<'join' | 'login'>('join');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const texts = siteConfig.texts[language];
  const normalizedPreview = username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);

  const handleUserSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !pin.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/user-join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          pin: pin.trim(),
          mode: userFlow,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        username?: string;
        displayName?: string;
        error?: string;
        data?: SyncedUserPayload;
      };
      if (!res.ok || !data.ok || !data.username) {
        setError(data.error || 'Could not sign in with that username.');
        return;
      }
      onAuthenticated(
        {
          role: 'client',
          name: data.displayName || data.username,
          username: data.username,
          pin: pin.trim(),
        },
        data.data
      );
    } catch {
      setError('Could not reach Vibey server. Please check your connection.');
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

      {/* Centered Cute Login Card */}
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

          {/* Login Mode Switcher: Unique User vs Admin */}
          <div className="w-full grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3] mt-3.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('user');
                setError(null);
              }}
              className={`py-1.5 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'user' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Unique User</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError(null);
              }}
              className={`py-1.5 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'admin' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Login</span>
            </button>
          </div>

          {mode === 'user' ? (
            <form onSubmit={handleUserSubmit} className="w-full mt-3.5 space-y-2.5 text-left">
              {/* New Join vs Returning toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-amber-50/90 border border-amber-200/80">
                <button
                  type="button"
                  onClick={() => {
                    setUserFlow('join');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${
                    userFlow === 'join'
                      ? 'bg-amber-400 text-[#4b2e1b] shadow-xs'
                      : 'text-[#7c553b] hover:bg-white/60'
                  }`}
                >
                  New Join (Claim ID)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUserFlow('login');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${
                    userFlow === 'login'
                      ? 'bg-amber-400 text-[#4b2e1b] shadow-xs'
                      : 'text-[#7c553b] hover:bg-white/60'
                  }`}
                >
                  Returning User
                </button>
              </div>

              <p
                className="text-[11px] leading-snug font-semibold text-center px-1"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {userFlow === 'join'
                  ? 'Pick a unique Username & 4+ digit PIN. Nobody else can join with your username — your Chat History, Game & Value Check stay private to you.'
                  : 'Sign back in with your claimed Username & PIN to load your unique Chat History, Day Game, and Value Check.'}
              </p>

              <div>
                <label
                  className="block text-[11px] font-bold mb-1"
                  style={{ color: 'var(--vibey-text-secondary)' }}
                >
                  Unique Username (3–24 chars)
                </label>
                <div className="relative">
                  <span className="text-xs font-extrabold text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2">
                    @
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. ahmad_vibes"
                    maxLength={24}
                    autoComplete="username"
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                {normalizedPreview && (
                  <p className="text-[10px] font-bold text-[#8b6246] mt-0.5 pl-1">
                    Your unique handle: <span className="text-[#4b2e1b]">@{normalizedPreview}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-[11px] font-bold mb-1"
                  style={{ color: 'var(--vibey-text-secondary)' }}
                >
                  Secret PIN (at least 4 characters)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Enter 4+ digit PIN"
                    minLength={4}
                    maxLength={24}
                    required
                    className="w-full pl-9 pr-10 py-2 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b6246] cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || normalizedPreview.length < 3 || pin.trim().length < 4}
                className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#f59e0b] hover:brightness-105 text-[#4b2e1b] text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Checking Username...'
                    : userFlow === 'join'
                      ? 'Claim Username & Start'
                      : 'Sign In to My Vibey'}
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} className="w-full mt-3.5 space-y-2.5 text-left">
              <div>
                <label
                  className="block text-[11px] font-bold mb-1"
                  style={{ color: 'var(--vibey-text-secondary)' }}
                >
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
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-[11px] font-bold mb-1"
                  style={{ color: 'var(--vibey-text-secondary)' }}
                >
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
                    className="w-full pl-9 pr-10 py-2 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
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
