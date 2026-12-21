import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  mergeSiteConfig,
  SITE_THEME_PRESETS,
} from '../data/siteConfig';
import type {
  Language,
  SiteAvatarStyle,
  SiteCardRadius,
  SiteConfig,
  SiteFontStyle,
  SiteThemeColors,
  SiteThemePreset,
} from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  siteConfig: SiteConfig;
  persistentStoreConfigured: boolean;
  adminCredentials?: { adminId: string; password: string } | null;
  onSaveSiteConfig: (
    nextConfig: SiteConfig,
    creds: { adminId: string; password: string }
  ) => Promise<{
    config: SiteConfig;
    persistentStoreConfigured: boolean;
  }>;
  onResetSiteConfig: (creds: { adminId: string; password: string }) => Promise<SiteConfig>;
  onPreviewConfig: (draftConfig: SiteConfig) => void;
}

const SETTINGS_UNLOCK_KEY = 'vibey_admin_pw_v1';

const COLOR_FIELDS: Array<{ key: keyof SiteThemeColors; label: string }> = [
  { key: 'bgStart', label: 'Background Top' },
  { key: 'bgMid', label: 'Background Middle' },
  { key: 'bgEnd', label: 'Background Bottom' },
  { key: 'headerBg', label: 'Header Bar' },
  { key: 'surfaceBg', label: 'Card Surface' },
  { key: 'borderColor', label: 'Borders' },
  { key: 'textPrimary', label: 'Primary Text' },
  { key: 'textSecondary', label: 'Secondary Text' },
  { key: 'accentPrimary', label: 'Accent / Glow' },
  { key: 'accentText', label: 'Accent Text' },
];

export function SettingsModal({
  open,
  onClose,
  language,
  siteConfig,
  persistentStoreConfigured,
  adminCredentials,
  onSaveSiteConfig,
  onResetSiteConfig,
  onPreviewConfig,
}: SettingsModalProps) {
  const isMl = language === 'ml';
  const [unlockedAuth, setUnlockedAuth] = useState<{ adminId: string; password: string } | null>(
    () => adminCredentials ?? null
  );
  const effectiveAuth = adminCredentials || unlockedAuth;
  const isUnlocked = Boolean(effectiveAuth?.adminId && effectiveAuth?.password);

  const [adminIdInput, setAdminIdInput] = useState('admindeskvibey');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'design' | 'texts'>('design');
  const [editLang, setEditLang] = useState<Language>(language);
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraft(siteConfig);
      setEditLang(language);
      setStatusMessage(null);
      setPasswordError(null);
      setShowImportBox(false);
    }
    wasOpenRef.current = open;
  }, [open, siteConfig, language]);

  if (!open) return null;

  const updateDraft = (updater: (prev: SiteConfig) => SiteConfig) => {
    setDraft((prev) => {
      const next = updater(prev);
      onPreviewConfig(next);
      return next;
    });
  };

  const handleClose = () => {
    // Restore committed config if user closed without saving
    onPreviewConfig(siteConfig);
    onClose();
  };

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || verifyingPassword) return;
    setVerifyingPassword(true);
    setPasswordError(null);
    try {
      const res = await fetch('/api/settings/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminIdInput.trim(), password: passwordInput }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPasswordError(
          isMl ? 'ഐഡി അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.' : data.error || 'Invalid Admin ID or Password.'
        );
        return;
      }
      setUnlockedAuth({ adminId: adminIdInput.trim(), password: passwordInput });
      setPasswordInput('');
    } catch {
      setPasswordError(isMl ? 'പരിശോധിക്കാൻ കഴിഞ്ഞില്ല.' : 'Could not verify password.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(SETTINGS_UNLOCK_KEY);
    } catch {
      // Ignore
    }
    setUnlockedAuth(null);
    setPasswordInput('');
    setPasswordError(null);
    onPreviewConfig(siteConfig);
  };

  const handleSelectPreset = (presetKey: Exclude<SiteThemePreset, 'custom'>) => {
    updateDraft((prev) => ({
      ...prev,
      design: {
        ...prev.design,
        themePreset: presetKey,
        colors: { ...SITE_THEME_PRESETS[presetKey].colors },
      },
    }));
  };

  const handleColorChange = (key: keyof SiteThemeColors, value: string) => {
    updateDraft((prev) => ({
      ...prev,
      design: {
        ...prev.design,
        themePreset: 'custom',
        colors: {
          ...prev.design.colors,
          [key]: value,
        },
      },
    }));
  };

  const updateLocalizedField = (
    field:
      | 'brandName'
      | 'subtitle'
      | 'heroBadge'
      | 'welcomeGreeting'
      | 'typePlaceholder'
      | 'dailyReminderTitle'
      | 'treasuryTitle'
      | 'treasurySubtitle'
      | 'emptyHistory'
      | 'footerCredit',
    value: string
  ) => {
    updateDraft((prev) => ({
      ...prev,
      texts: {
        ...prev.texts,
        [editLang]: {
          ...prev.texts[editLang],
          [field]: value,
        },
      },
    }));
  };

  const handleSave = async () => {
    if (!effectiveAuth) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      const result = await onSaveSiteConfig(draft, effectiveAuth);
      setDraft(result.config);
      setStatusMessage({
        ok: true,
        text: result.persistentStoreConfigured
          ? 'Saved & published live to all connected clients!'
          : 'Saved on active server! For permanent persistence across Vercel serverless cold starts, set KV_REST_API_URL + KV_REST_API_TOKEN.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save changes.';
      if (msg.toLowerCase().includes('password') || msg.toLowerCase().includes('admin')) {
        handleLock();
      }
      setStatusMessage({ ok: false, text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!effectiveAuth) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      const resetCfg = await onResetSiteConfig(effectiveAuth);
      setDraft(resetCfg);
      setStatusMessage({ ok: true, text: 'Restored default Islamic AI design & texts.' });
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not reset configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft, null, 2));
      setStatusMessage({ ok: true, text: 'Copied site configuration JSON to clipboard!' });
    } catch {
      setStatusMessage({ ok: false, text: 'Clipboard copy failed.' });
    }
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(importJsonText);
      const merged = mergeSiteConfig(parsed);
      setDraft(merged);
      onPreviewConfig(merged);
      setShowImportBox(false);
      setImportJsonText('');
      setStatusMessage({ ok: true, text: 'Imported configuration preview! Click Save & Publish to apply.' });
    } catch {
      setStatusMessage({ ok: false, text: 'Invalid JSON configuration.' });
    }
  };

  const currentTexts = draft.texts[editLang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2f1a0d]/45 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? 'അഡ്മിൻ സ്റ്റുഡിയോ' : 'Admin Design & Text Studio'}
    >
      <button
        type="button"
        onClick={handleClose}
        aria-label={isMl ? 'അടയ്ക്കുക' : 'Close'}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 w-full max-w-3xl max-h-[90dvh] bg-[#fffaf4] rounded-3xl border border-[#ebd2bc] shadow-2xl flex flex-col overflow-hidden text-[#4b2e1b]">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[#f0dcc9] flex items-center justify-between bg-white/85">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                {isMl ? 'അഡ്മിൻ ഡിസൈൻ & ടെക്സ്റ്റ് സ്റ്റുഡിയോ' : 'Admin Design & Text Studio'}
              </h2>
              <p className="text-xs text-[#855c42] font-medium">
                {isMl
                  ? 'വെബ്സൈറ്റ് നിറങ്ങളും ടെക്സ്റ്റുകളും തത്സമയം എഡിറ്റ് ചെയ്യാം'
                  : 'Customize Vibey themes, layout & texts for vibeey.vercel.app'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isUnlocked && (
              <button
                type="button"
                onClick={handleLock}
                title="Lock Admin Studio"
                className="px-2.5 py-1.5 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-[11px] font-bold text-[#613f29] flex items-center gap-1 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isMl ? 'ലോക്ക്' : 'Lock'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label={isMl ? 'അടയ്ക്കുക' : 'Close'}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-[#7a5035] hover:bg-amber-100/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!isUnlocked ? (
          <form onSubmit={handleUnlockSubmit} className="p-6 sm:p-8 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 mb-4 shadow-xs">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-[#4b2e1b]">
              {isMl ? 'അഡ്മിൻ ലോഗിൻ' : 'Admin Studio Locked'}
            </h3>
            <p className="text-xs sm:text-sm text-[#7c553b] mt-1 max-w-sm leading-relaxed">
              {isMl
                ? 'സൈറ്റിന്റെ ഡിസൈനുകളും ടെക്സ്റ്റുകളും മാറ്റാൻ അഡ്മിൻ പാസ്‌വേഡ് നൽകുക.'
                : 'Enter the admin password to edit site designs, colors, themes, and texts.'}
            </p>

            <div className="w-full max-w-xs mt-5 space-y-3">
              <input
                type="text"
                value={adminIdInput}
                onChange={(e) => setAdminIdInput(e.target.value)}
                placeholder="Admin ID"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={isMl ? 'പാസ്‌വേഡ് നൽകുക...' : 'Enter admin password...'}
                  autoFocus
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b6246] hover:text-[#4b2e1b] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {passwordError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">
                  {passwordError}
                </div>
              )}

              <button
                type="submit"
                disabled={!passwordInput.trim() || verifyingPassword}
                className="w-full py-2.5 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {verifyingPassword
                    ? isMl
                      ? 'പരിശോധിക്കുന്നു...'
                      : 'Verifying...'
                    : isMl
                      ? 'അൺലോക്ക് ചെയ്യുക'
                      : 'Unlock Admin Studio'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Admin Studio Tab Bar */}
            <div className="shrink-0 px-5 pt-3 pb-2 border-b border-[#f3e3d3] bg-white/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]">
                <button
                  type="button"
                  onClick={() => setActiveTab('design')}
                  className={`px-4 py-1.5 text-xs font-extrabold rounded-full flex items-center gap-1.5 cursor-pointer transition-all ${
                    activeTab === 'design'
                      ? 'bg-white text-[#4b2e1b] shadow-xs'
                      : 'text-[#7c553b] hover:text-[#4b2e1b]'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>{isMl ? 'ഡിസൈൻ & തീം' : 'Design & Theme'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('texts')}
                  className={`px-4 py-1.5 text-xs font-extrabold rounded-full flex items-center gap-1.5 cursor-pointer transition-all ${
                    activeTab === 'texts'
                      ? 'bg-white text-[#4b2e1b] shadow-xs'
                      : 'text-[#7c553b] hover:text-[#4b2e1b]'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>{isMl ? 'ടെക്സ്റ്റുകൾ & ഉള്ളടക്കം' : 'Texts & Content'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="px-2.5 py-1.5 rounded-full bg-white hover:bg-[#faf1e6] border border-[#e2c6ab] text-[11px] font-bold text-[#613f29] flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowImportBox((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full bg-white hover:bg-[#faf1e6] border border-[#e2c6ab] text-[11px] font-bold text-[#613f29] flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>Import JSON</span>
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 vibey-scroll">
              {showImportBox && (
                <div className="rounded-2xl bg-white border border-[#e2c6ab] p-3.5 space-y-2">
                  <textarea
                    rows={4}
                    value={importJsonText}
                    onChange={(e) => setImportJsonText(e.target.value)}
                    placeholder="Paste exported Vibey SiteConfig JSON here..."
                    className="w-full rounded-xl bg-[#fffaf3] border border-[#e2c6ab] p-2.5 text-xs font-mono text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowImportBox(false)}
                      className="px-3 py-1 rounded-full text-xs font-bold text-[#7c553b] hover:bg-[#faf1e6] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleImportJson}
                      className="px-3 py-1 rounded-full bg-amber-400 text-[#4b2e1b] text-xs font-extrabold cursor-pointer"
                    >
                      Apply JSON
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'design' ? (
                <>
                  {/* Theme Presets */}
                  <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#8b6246]">
                      Theme Presets
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {(Object.keys(SITE_THEME_PRESETS) as Array<Exclude<SiteThemePreset, 'custom'>>).map(
                        (presetKey) => {
                          const preset = SITE_THEME_PRESETS[presetKey];
                          const active = draft.design.themePreset === presetKey;
                          return (
                            <button
                              key={presetKey}
                              type="button"
                              onClick={() => handleSelectPreset(presetKey)}
                              className={`text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                                active
                                  ? 'border-amber-500 ring-2 ring-amber-300/60 bg-amber-50/40'
                                  : 'border-[#ebd4be] bg-[#fffaf4] hover:bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="text-xs font-extrabold text-[#4b2e1b]">
                                  {preset.name}
                                </span>
                                <div className="flex items-center -space-x-1">
                                  <span
                                    className="w-4 h-4 rounded-full border border-white shadow-xs"
                                    style={{ backgroundColor: preset.colors.bgMid }}
                                  />
                                  <span
                                    className="w-4 h-4 rounded-full border border-white shadow-xs"
                                    style={{ backgroundColor: preset.colors.textPrimary }}
                                  />
                                  <span
                                    className="w-4 h-4 rounded-full border border-white shadow-xs"
                                    style={{ backgroundColor: preset.colors.accentPrimary }}
                                  />
                                </div>
                              </div>
                              <p className="text-[11px] text-[#7c553b] leading-snug">
                                {preset.description}
                              </p>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </section>

                  {/* Custom Palette */}
                  <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#8b6246]">
                      Custom Palette Colors
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                      {COLOR_FIELDS.map(({ key, label }) => (
                        <label
                          key={key}
                          className="rounded-xl bg-[#fffaf4] border border-[#ebd4be] p-2 flex flex-col gap-1.5 cursor-pointer"
                        >
                          <span className="text-[11px] font-bold text-[#6e4a31]">{label}</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={draft.design.colors[key]}
                              onChange={(e) => handleColorChange(key, e.target.value)}
                              className="w-7 h-7 rounded-md border border-[#d9bea6] cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-bold text-[#4b2e1b]">
                              {draft.design.colors[key]}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </section>

                  {/* Typography, Character & Layout */}
                  <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#8b6246]">
                      Typography, Character & Layout
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="block text-[11px] font-bold text-[#7c553b] mb-1.5">
                          Font Family
                        </span>
                        <select
                          value={draft.design.fontStyle}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              design: {
                                ...prev.design,
                                fontStyle: e.target.value as SiteFontStyle,
                              },
                            }))
                          }
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        >
                          <option value="nunito">Nunito (Friendly Rounded)</option>
                          <option value="modern">Plus Jakarta (Clean Modern)</option>
                          <option value="classic">Amiri + Sans (Islamic Classic)</option>
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] font-bold text-[#7c553b] mb-1.5">
                          Card Corner Style
                        </span>
                        <select
                          value={draft.design.cardRadius}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              design: {
                                ...prev.design,
                                cardRadius: e.target.value as SiteCardRadius,
                              },
                            }))
                          }
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        >
                          <option value="soft">Soft Rounded</option>
                          <option value="pill">Extra Pill</option>
                          <option value="crisp">Crisp Subtle</option>
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] font-bold text-[#7c553b] mb-1.5">
                          Vibey Character Mode
                        </span>
                        <select
                          value={draft.design.avatarStyle}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              design: {
                                ...prev.design,
                                avatarStyle: e.target.value as SiteAvatarStyle,
                              },
                            }))
                          }
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        >
                          <option value="3d">Interactive 3D Stage</option>
                          <option value="illustrated">Illustrated 2D Stage</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {(
                        [
                          ['showHeroBadge', 'Show Islamic AI Badge above Vibey'],
                          ['showDailyReminder', 'Show Daily Islamic Reminder Card'],
                          ['showFooterCredit', 'Show Footer Credits'],
                        ] as const
                      ).map(([field, label]) => (
                        <label
                          key={field}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#fffaf4] border border-[#ebd4be] px-3 py-2 cursor-pointer"
                        >
                          <span className="text-xs font-bold text-[#4b2e1b]">{label}</span>
                          <input
                            type="checkbox"
                            checked={draft.design[field]}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                design: {
                                  ...prev.design,
                                  [field]: e.target.checked,
                                },
                              }))
                            }
                            className="w-4 h-4 accent-amber-500 cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                <>
                  {/* Language Switch for Text Editing */}
                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-white border border-[#ebd4be] p-3">
                    <span className="text-xs font-extrabold text-[#6e4a31]">
                      Editing Language Copy:
                    </span>
                    <div className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]">
                      <button
                        type="button"
                        onClick={() => setEditLang('en')}
                        className={`px-3.5 py-1 text-xs font-extrabold rounded-full cursor-pointer ${
                          editLang === 'en' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditLang('ml')}
                        className={`px-3.5 py-1 text-xs font-extrabold rounded-full cursor-pointer ${
                          editLang === 'ml' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
                        }`}
                      >
                        മലയാളം
                      </button>
                    </div>
                  </div>

                  {/* Site Text Fields */}
                  <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Site Brand Name
                        </label>
                        <input
                          type="text"
                          value={currentTexts.brandName}
                          onChange={(e) => updateLocalizedField('brandName', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Header Subtitle
                        </label>
                        <input
                          type="text"
                          value={currentTexts.subtitle}
                          onChange={(e) => updateLocalizedField('subtitle', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Hero Badge Text
                        </label>
                        <input
                          type="text"
                          value={currentTexts.heroBadge}
                          onChange={(e) => updateLocalizedField('heroBadge', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Daily Reminder Title
                        </label>
                        <input
                          type="text"
                          value={currentTexts.dailyReminderTitle}
                          onChange={(e) => updateLocalizedField('dailyReminderTitle', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Heart Title (Admin Knowledge Drawer)
                        </label>
                        <input
                          type="text"
                          value={currentTexts.treasuryTitle}
                          onChange={(e) => updateLocalizedField('treasuryTitle', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Input Box Placeholder
                        </label>
                        <input
                          type="text"
                          value={currentTexts.typePlaceholder}
                          onChange={(e) => updateLocalizedField('typePlaceholder', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                        Initial Welcome Greeting Bubble
                      </label>
                      <textarea
                        rows={2}
                        value={currentTexts.welcomeGreeting}
                        onChange={(e) => updateLocalizedField('welcomeGreeting', e.target.value)}
                        className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Empty Chat History Text
                        </label>
                        <input
                          type="text"
                          value={currentTexts.emptyHistory}
                          onChange={(e) => updateLocalizedField('emptyHistory', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7c553b] mb-1">
                          Footer Credit Text
                        </label>
                        <input
                          type="text"
                          value={currentTexts.footerCredit}
                          onChange={(e) => updateLocalizedField('footerCredit', e.target.value)}
                          className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Quick Suggestion Chips Editor */}
                  <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#8b6246]">
                        Quick Suggestion Chips ({editLang.toUpperCase()})
                      </h3>
                      {currentTexts.suggestionChips.length < 8 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              texts: {
                                ...prev.texts,
                                [editLang]: {
                                  ...prev.texts[editLang],
                                  suggestionChips: [
                                    ...prev.texts[editLang].suggestionChips,
                                    { label: 'New Topic', prompt: 'Share a useful Islamic reminder.' },
                                  ],
                                },
                              },
                            }))
                          }
                          className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-[#5c3a24] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Chip</span>
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {currentTexts.suggestionChips.map((chip, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={chip.label}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const chips = [...prev.texts[editLang].suggestionChips];
                                chips[idx] = { ...chips[idx], label: e.target.value };
                                return {
                                  ...prev,
                                  texts: {
                                    ...prev.texts,
                                    [editLang]: { ...prev.texts[editLang], suggestionChips: chips },
                                  },
                                };
                              })
                            }
                            placeholder="Button Label"
                            className="sm:col-span-4 rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-2.5 py-1.5 text-xs font-bold text-[#4b2e1b]"
                          />
                          <input
                            type="text"
                            value={chip.prompt}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const chips = [...prev.texts[editLang].suggestionChips];
                                chips[idx] = { ...chips[idx], prompt: e.target.value };
                                return {
                                  ...prev,
                                  texts: {
                                    ...prev.texts,
                                    [editLang]: { ...prev.texts[editLang], suggestionChips: chips },
                                  },
                                };
                              })
                            }
                            placeholder="Prompt sent to Vibey"
                            className="sm:col-span-7 rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-2.5 py-1.5 text-xs font-semibold text-[#4b2e1b]"
                          />
                          <button
                            type="button"
                            disabled={currentTexts.suggestionChips.length <= 1}
                            onClick={() =>
                              updateDraft((prev) => {
                                const chips = prev.texts[editLang].suggestionChips.filter(
                                  (_, i) => i !== idx
                                );
                                return {
                                  ...prev,
                                  texts: {
                                    ...prev.texts,
                                    [editLang]: { ...prev.texts[editLang], suggestionChips: chips },
                                  },
                                };
                              })
                            }
                            aria-label="Remove chip"
                            className="sm:col-span-1 min-h-[32px] flex items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Custom AI Assistant Persona Guidance & Google Client ID */}
                  <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-3">
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wide text-[#8b6246] mb-1">
                        Islamic AI Assistant Custom Context (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={draft.assistant.customPersonaNote}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            assistant: {
                              ...prev.assistant,
                              customPersonaNote: e.target.value,
                            },
                          }))
                        }
                        placeholder="Example: Represent our Islamic learning center warmly and encourage daily Quran reading."
                        className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-semibold text-[#4b2e1b]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wide text-[#8b6246] mb-1">
                        Google OAuth Web Client ID (for Client Gmail & Drive Login)
                      </label>
                      <input
                        type="text"
                        value={draft.assistant.googleClientId || ''}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            assistant: {
                              ...prev.assistant,
                              googleClientId: e.target.value,
                            },
                          }))
                        }
                        placeholder="1234567890-abcdef.apps.googleusercontent.com"
                        className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-mono font-semibold text-[#4b2e1b]"
                      />
                    </div>
                  </section>
                </>
              )}

              {statusMessage && (
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold border flex items-start gap-2 ${
                    statusMessage.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {statusMessage.ok && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {!persistentStoreConfigured && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-[11px] font-medium text-amber-900">
                  Tip: Connect Vercel KV / Upstash Redis (<code>KV_REST_API_URL</code> +{' '}
                  <code>KV_REST_API_TOKEN</code>) in Vercel Project Settings so edits save permanently
                  for every public visitor across serverless restarts, or use <strong>Export JSON</strong>.
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="shrink-0 px-5 py-3.5 border-t border-[#f0dcc9] bg-white/85 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleReset()}
                className="px-3.5 py-2 rounded-full bg-white hover:bg-rose-50 border border-[#e2c6ab] text-xs font-bold text-[#7a5035] hover:text-rose-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] text-xs font-bold text-[#613f29] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="px-5 py-2 rounded-full bg-[#6e452b] hover:bg-[#57351f] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
