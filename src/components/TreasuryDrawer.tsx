import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Heart,
  Lock,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import type { HeartPdfDocument, Language, TreasuryCategory, TreasuryItem } from '../types';
import { UI_COPY } from '../constants';
import { COMPREHENSIVE_DUAS, type ComprehensiveDua } from '../data/comprehensiveDuas';

interface TreasuryDrawerProps {
  open: boolean;
  onClose: () => void;
  items: TreasuryItem[];
  language: Language;
  customTitle?: string;
  customSubtitle?: string;
  adminCredentials?: { adminId: string; password: string } | null;
  onListen: (item: TreasuryItem) => void;
  onRemove: (id: string) => void;
  onChangeCategory: (id: string, category: TreasuryCategory) => void;
  onReciteDua: (dua: ComprehensiveDua, includeMeaning: boolean) => void;
  onBookmarkDua: (dua: ComprehensiveDua) => void;
  onAskAboutPdf?: (pdf: HeartPdfDocument) => void;
}

const ADMIN_PW_KEY = 'vibey_admin_pw_v1';

function formatDuaSource(source: string, language: Language): string {
  if (language !== 'ml') return source;
  return source
    .replace('Quran', 'ഖുർആൻ')
    .replace('Sahih al-Bukhari', 'സ്വഹീഹ് ബുഖാരി')
    .replace('Sahih Muslim', 'സ്വഹീഹ് മുസ്‌ലിം')
    .replace('Bukhari', 'ബുഖാരി')
    .replace('Muslim', 'മുസ്‌ലിം')
    .replace('Tirmidhi', 'തിർമിദി')
    .replace('Mustadrak', 'മുസ്തദ്റക്')
    .replace('Ibn Majah', 'ഇബ്നു മാജ')
    .replace('Ahmad', 'അഹ്മദ്');
}

const PDF_LANGUAGE_OPTIONS = [
  { value: 'multi', label: 'Any / Multi-Language' },
  { value: 'ml', label: 'Malayalam (മലയാളം)' },
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'Arabic (العربية)' },
  { value: 'ur', label: 'Urdu / Hindi / Tamil / Other' },
];

export function TreasuryDrawer({
  open,
  onClose,
  items,
  language,
  customTitle,
  customSubtitle,
  adminCredentials,
  onListen,
  onRemove,
  onChangeCategory,
  onReciteDua,
  onBookmarkDua,
  onAskAboutPdf,
}: TreasuryDrawerProps) {
  const [unlockedAuth, setUnlockedAuth] = useState<{ adminId: string; password: string } | null>(
    () => adminCredentials ?? null
  );
  const effectiveAuth = adminCredentials || unlockedAuth;
  const isUnlocked = Boolean(effectiveAuth?.adminId && effectiveAuth?.password);

  const [adminIdInput, setAdminIdInput] = useState('admindeskvibey');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [filter, setFilter] = useState<'pdfs' | 'library' | 'all' | TreasuryCategory>('pdfs');
  const [duaSearch, setDuaSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'quran' | 'hadith'>('all');

  // Heart PDF state
  const [pdfs, setPdfs] = useState<HeartPdfDocument[]>([]);
  const [loadingPdfs, setLoadingPdfs] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfLang, setPdfLang] = useState('multi');
  const [selectedFile, setSelectedFile] = useState<{ name: string; base64: string } | null>(null);
  const [manualPdfText, setManualPdfText] = useState('');
  const [pdfStatus, setPdfStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [expandedPdfId, setExpandedPdfId] = useState<string | null>(null);

  const copy = UI_COPY[language];
  const isMl = language === 'ml';
  const drawerTitle = customTitle || copy.treasuryTitle;
  const drawerSubtitle = customSubtitle || copy.treasurySubtitle;

  useEffect(() => {
    if (!open) return;
    setAuthError(null);
    setPdfStatus(null);
  }, [open]);

  const fetchPdfs = useCallback(async (auth: { adminId: string; password: string }) => {
    if (!auth?.adminId || !auth?.password) return;
    setLoadingPdfs(true);
    try {
      const res = await fetch('/api/heart/pdfs/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(auth),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        pdfs?: HeartPdfDocument[];
        error?: string;
      };
      if (res.status === 401) {
        setUnlockedAuth(null);
        return;
      }
      if (res.ok && Array.isArray(data.pdfs)) {
        setPdfs(data.pdfs);
      }
    } catch {
      // Ignore network error
    } finally {
      setLoadingPdfs(false);
    }
  }, []);

  useEffect(() => {
    if (open && effectiveAuth) {
      void fetchPdfs(effectiveAuth);
    }
  }, [open, effectiveAuth, fetchPdfs]);

  const langItems = useMemo(
    () => items.filter((item) => item.language === language),
    [items, language]
  );

  const bookmarkedDuaIds = useMemo(
    () => new Set(langItems.map((i) => i.sourceId)),
    [langItems]
  );

  const filteredDuas = useMemo(() => {
    const q = duaSearch.trim().toLowerCase();
    return COMPREHENSIVE_DUAS.filter((d) => {
      if (sourceFilter !== 'all' && d.sourceType !== sourceFilter) return false;
      if (!q) return true;
      return (
        d.titleEn.toLowerCase().includes(q) ||
        d.titleMl.includes(q) ||
        d.meaningEn.toLowerCase().includes(q) ||
        d.meaningMl.includes(q) ||
        d.source.toLowerCase().includes(q) ||
        d.arabic.includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [duaSearch, sourceFilter]);

  if (!open) return null;

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || verifying) return;
    setVerifying(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/settings/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminIdInput.trim(), password: passwordInput }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setAuthError(isMl ? 'തെറ്റായ അഡ്മിൻ വിവരങ്ങൾ.' : data.error || 'Invalid Admin ID or Password.');
        return;
      }
      setUnlockedAuth({ adminId: adminIdInput.trim(), password: passwordInput });
      setPasswordInput('');
    } catch {
      setAuthError(isMl ? 'പരിശോധിക്കാൻ കഴിഞ്ഞില്ല.' : 'Could not verify admin password.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLock = () => {
    setUnlockedAuth(null);
    setPdfs([]);
    setPasswordInput('');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setPdfStatus({ ok: false, text: 'Please select a PDF under 6 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setSelectedFile({ name: file.name, base64 });
      if (!pdfTitle.trim()) {
        setPdfTitle(file.name.replace(/\.pdf$/i, ''));
      }
      setPdfStatus(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPdf = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveAuth || (!selectedFile && !manualPdfText.trim()) || uploadingPdf) return;
    setUploadingPdf(true);
    setPdfStatus(null);
    try {
      const res = await fetch('/api/heart/pdfs/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: effectiveAuth.adminId,
          password: effectiveAuth.password,
          title: pdfTitle.trim() || selectedFile?.name.replace(/\.pdf$/i, '') || 'Heart Document',
          fileName: selectedFile?.name || 'notes.pdf',
          language: pdfLang,
          pdfBase64: selectedFile?.base64 || '',
          manualText: manualPdfText.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        pdf?: HeartPdfDocument;
        pdfs?: HeartPdfDocument[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'PDF upload failed.');
      }
      if (Array.isArray(data.pdfs)) setPdfs(data.pdfs);
      setPdfTitle('');
      setSelectedFile(null);
      setManualPdfText('');
      setPdfStatus({
        ok: true,
        text: `Added "${data.pdf?.title || 'PDF'}" to Heart! VIBEY AI now uses it in answers.`,
      });
    } catch (err) {
      setPdfStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to upload PDF.',
      });
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleTogglePdf = async (doc: HeartPdfDocument) => {
    if (!effectiveAuth) return;
    try {
      const res = await fetch('/api/heart/pdfs/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: effectiveAuth.adminId,
          password: effectiveAuth.password,
          id: doc.id,
          enabled: !doc.enabled,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        pdfs?: HeartPdfDocument[];
      };
      if (res.ok && Array.isArray(data.pdfs)) setPdfs(data.pdfs);
    } catch {
      // Ignore
    }
  };

  const handleDeletePdf = async (id: string) => {
    if (!effectiveAuth) return;
    try {
      const res = await fetch('/api/heart/pdfs/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: effectiveAuth.adminId,
          password: effectiveAuth.password,
          id,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        pdfs?: HeartPdfDocument[];
      };
      if (res.ok && Array.isArray(data.pdfs)) setPdfs(data.pdfs);
    } catch {
      // Ignore
    }
  };

  const filteredItems =
    filter === 'all' || filter === 'library' || filter === 'pdfs'
      ? langItems
      : langItems.filter((item) => item.category === filter);

  const categoryLabels: Record<TreasuryCategory, string> = {
    dua: copy.treasuryDuas,
    story: copy.treasuryStories,
    reminder: copy.treasuryReminders,
  };

  const libraryTabLabel = isMl
    ? `ദുആകൾ (${COMPREHENSIVE_DUAS.length})`
    : `Duas (${COMPREHENSIVE_DUAS.length})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end bg-[#3a2212]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={drawerTitle}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={copy.closeLabel}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 w-full lg:max-w-lg max-h-[88vh] lg:max-h-full lg:h-full bg-[#fffaf4] rounded-t-3xl lg:rounded-t-none lg:rounded-l-3xl shadow-2xl border-t lg:border-t-0 lg:border-l border-[#efd8c3] flex flex-col overflow-hidden text-[#4b2e1b]">
        <div className="lg:hidden flex justify-center pt-3 pb-1">
          <div className="w-11 h-1.5 rounded-full bg-[#d9bea6]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-4 lg:pt-6 border-b border-[#f0dcc9]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-500">
                <Heart className="w-4 h-4 fill-rose-500" />
              </span>
              <h2 className="text-xl font-extrabold text-[#4b2e1b]">{drawerTitle}</h2>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[10px] font-extrabold text-[#8b4f18]">
                Admin Only
              </span>
            </div>
            <p className="text-xs font-semibold text-[#855c42] mt-1">{drawerSubtitle}</p>
          </div>
          <div className="flex items-center gap-1">
            {isUnlocked && (
              <button
                type="button"
                onClick={handleLock}
                title="Lock Heart"
                className="px-2.5 py-1.5 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-[11px] font-bold text-[#613f29] flex items-center gap-1 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isMl ? 'ലോക്ക്' : 'Lock'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeLabel}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#7a5035] hover:bg-amber-100/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!isUnlocked ? (
          <form onSubmit={handleUnlockSubmit} className="p-6 sm:p-8 flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-500 mb-4 shadow-xs">
              <Heart className="w-8 h-8 fill-rose-400" />
            </div>
            <h3 className="text-lg font-extrabold text-[#4b2e1b]">
              {isMl ? 'Heart — അഡ്മിൻ പ്രവേശനം മാത്രം' : 'Heart — Admins Only'}
            </h3>
            <p className="text-xs sm:text-sm text-[#7c553b] mt-1.5 max-w-sm leading-relaxed">
              {isMl
                ? 'എല്ലാ ഭാഷയിലുമുള്ള PDF അറിവുകൾ ചേർക്കാനും Heart തുറക്കാനും അഡ്മിൻ പാസ്‌വേഡ് നൽകുക.'
                : 'Enter the admin password to unlock Heart, upload multi-language PDF knowledge for VIBEY AI, and manage saved items.'}
            </p>

            <div className="w-full max-w-xs mt-5 space-y-3">
              <input
                type="text"
                value={adminIdInput}
                onChange={(e) => setAdminIdInput(e.target.value)}
                placeholder="Admin ID"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-rose-300"
              />
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={isMl ? 'അഡ്മിൻ പാസ്‌വേഡ്...' : 'Enter admin password...'}
                  autoFocus
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-rose-300"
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

              {authError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={!passwordInput.trim() || verifying}
                className="w-full py-2.5 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {verifying
                    ? isMl
                      ? 'പരിശോധിക്കുന്നു...'
                      : 'Verifying...'
                    : isMl
                      ? 'Heart തുറക്കുക'
                      : 'Unlock Heart'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Interactive Tabs */}
            <div className="px-4 py-3 border-b border-[#f3e3d3] bg-[#fff5ea]/70 space-y-2.5">
              <div className="grid grid-cols-6 gap-1 p-1 rounded-2xl bg-[#f4e2d0]">
                {(
                  [
                    { key: 'pdfs', label: `PDFs (${pdfs.length})` },
                    { key: 'library', label: libraryTabLabel },
                    { key: 'all', label: copy.treasuryAll },
                    { key: 'dua', label: copy.treasuryDuas },
                    { key: 'story', label: copy.treasuryStories },
                    { key: 'reminder', label: copy.treasuryReminders },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`min-h-[34px] px-1 py-1 text-[10px] font-extrabold rounded-xl transition-all whitespace-nowrap truncate cursor-pointer ${
                      filter === tab.key
                        ? 'bg-white text-[#4b2e1b] shadow-sm'
                        : 'text-[#7c553b] hover:text-[#4b2e1b]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filter === 'library' && (
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#8c6246] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={duaSearch}
                      onChange={(e) => setDuaSearch(e.target.value)}
                      placeholder={
                        isMl
                          ? 'ദുആ തിരയുക (ക്ഷമ, അറിവ്, കുടുംബം)...'
                          : 'Search 39 duas (patience, mercy, light)...'
                      }
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-[#ebd2bc] text-xs font-medium text-[#4b2e1b] placeholder-[#9e7559] focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[#f4e2d0]">
                    {(
                      [
                        { key: 'all', label: copy.treasuryAll },
                        { key: 'quran', label: isMl ? 'ഖുർആൻ' : 'Quran' },
                        { key: 'hadith', label: isMl ? 'ഹദീസ്' : 'Hadith' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setSourceFilter(s.key)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          sourceFilter === s.key
                            ? 'bg-white text-[#4b2e1b] shadow-xs'
                            : 'text-[#7c553b] hover:text-[#4b2e1b]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto vibey-scroll p-4 sm:p-5 space-y-3.5">
              {filter === 'pdfs' ? (
                <>
                  {/* Multi-Language PDF Upload Form */}
                  <form
                    onSubmit={handleUploadPdf}
                    className="rounded-2xl bg-white border border-[#ebd4be] p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#4b2e1b]">
                      <FileUp className="w-4 h-4 text-rose-500" />
                      <span>
                        {isMl
                          ? 'ഏത് ഭാഷയിലുമുള്ള PDF ചേർക്കുക (വൈബി ഇതിൽ നിന്ന് മറുപടി നൽകും)'
                          : 'Add PDF Knowledge (Any Language — Used Live by VIBEY AI)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={pdfTitle}
                        onChange={(e) => setPdfTitle(e.target.value)}
                        placeholder={isMl ? 'ഡോക്യുമെന്റ് പേര്...' : 'Document title (optional)...'}
                        className="rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                      />
                      <select
                        value={pdfLang}
                        onChange={(e) => setPdfLang(e.target.value)}
                        className="rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-bold text-[#4b2e1b]"
                      >
                        {PDF_LANGUAGE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#e5c5a7] bg-[#fffaf4] hover:bg-[#fff3e6] p-3.5 text-center cursor-pointer transition-colors">
                      <FileText className="w-5 h-5 text-amber-600" />
                      <span className="text-xs font-extrabold text-[#5c3a24]">
                        {selectedFile ? selectedFile.name : 'Choose PDF file (English, മലയാളം, العربية, etc.)'}
                      </span>
                      <span className="text-[10px] font-semibold text-[#8b6246]">
                        Max 6 MB · Scanned & Unicode PDFs supported
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>

                    <textarea
                      rows={2}
                      value={manualPdfText}
                      onChange={(e) => setManualPdfText(e.target.value)}
                      placeholder="Optional extra notes or pasted text in any language..."
                      className="w-full rounded-xl bg-[#fffaf4] border border-[#e2c6ab] px-3 py-2 text-xs font-medium text-[#4b2e1b]"
                    />

                    {pdfStatus && (
                      <div
                        className={`rounded-xl px-3 py-2 text-xs font-semibold border flex items-start gap-1.5 ${
                          pdfStatus.ok
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}
                      >
                        {pdfStatus.ok && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                        <span>{pdfStatus.text}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={(!selectedFile && !manualPdfText.trim()) || uploadingPdf}
                      className="w-full py-2.5 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      <FileUp className="w-4 h-4" />
                      <span>{uploadingPdf ? 'Extracting Knowledge...' : 'Add PDF to Heart'}</span>
                    </button>
                  </form>

                  {/* Uploaded PDFs List */}
                  {loadingPdfs ? (
                    <p className="text-center text-xs font-semibold text-[#855c42] py-6">
                      Loading Heart PDF library...
                    </p>
                  ) : pdfs.length === 0 ? (
                    <div className="rounded-2xl bg-white/80 border border-[#ebd4be] p-5 text-center space-y-1.5">
                      <p className="text-xs font-bold text-[#613f29]">No PDFs added to Heart yet.</p>
                      <p className="text-[11px] text-[#855c42]">
                        Upload Islamic PDFs in Malayalam, Arabic, English, or any language — VIBEY AI will use them to answer questions!
                      </p>
                    </div>
                  ) : (
                    pdfs.map((doc) => {
                      const expanded = expandedPdfId === doc.id;
                      return (
                        <article
                          key={doc.id}
                          className="rounded-2xl bg-white border border-[#eed7c3] p-4 shadow-[0_4px_14px_rgba(92,58,36,0.04)] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[10px] font-extrabold text-rose-700 uppercase">
                                  {doc.language}
                                </span>
                                {doc.pageCount && (
                                  <span className="text-[10px] font-bold text-[#8b6246]">
                                    {doc.pageCount} pages
                                  </span>
                                )}
                                <span className="text-[10px] font-bold text-[#8b6246]">
                                  {doc.extractedText.length.toLocaleString()} chars
                                </span>
                              </div>
                              <h3 className="text-sm font-extrabold text-[#4b2e1b] truncate">
                                {doc.title}
                              </h3>
                            </div>

                            <label className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#5c3a24] cursor-pointer shrink-0">
                              <input
                                type="checkbox"
                                checked={doc.enabled}
                                onChange={() => void handleTogglePdf(doc)}
                                className="w-4 h-4 accent-emerald-600 cursor-pointer"
                              />
                              <span>{doc.enabled ? 'Active' : 'Paused'}</span>
                            </label>
                          </div>

                          {doc.summary && (
                            <p className="text-xs text-[#613f29] leading-relaxed">{doc.summary}</p>
                          )}

                          {expanded && (
                            <pre className="rounded-xl bg-[#fffaf3] border border-[#f0dcc9] p-3 text-[11px] text-[#4b2e1b] whitespace-pre-wrap max-h-48 overflow-y-auto font-sans leading-relaxed">
                              {doc.extractedText}
                            </pre>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#f6e8da]">
                            <button
                              type="button"
                              onClick={() => setExpandedPdfId(expanded ? null : doc.id)}
                              className="text-[11px] font-bold text-[#8b4f18] hover:underline cursor-pointer"
                            >
                              {expanded ? 'Hide Extracted Text' : 'Preview Extracted Text'}
                            </button>

                            <div className="flex items-center gap-1.5">
                              {onAskAboutPdf && (
                                <button
                                  type="button"
                                  onClick={() => onAskAboutPdf(doc)}
                                  className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-[11px] font-bold text-[#8b4f18] cursor-pointer"
                                >
                                  Ask VIBEY
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDeletePdf(doc.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-rose-50 text-[11px] font-bold text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </>
              ) : filter === 'library' ? (
                filteredDuas.length === 0 ? (
                  <p className="text-center text-xs font-semibold text-[#855c42] py-10">
                    {isMl ? 'ഈ തിരച്ചിലിൽ ദുആകളൊന്നും കണ്ടില്ല.' : 'No matching duas found.'}
                  </p>
                ) : (
                  filteredDuas.map((dua, idx) => {
                    const isSaved = bookmarkedDuaIds.has(dua.id);
                    return (
                      <article
                        key={dua.id}
                        className="rounded-2xl bg-white border border-[#eed7c3] p-4 shadow-[0_4px_14px_rgba(92,58,36,0.04)]"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-100/80 text-[11px] font-extrabold text-[#8b4f18]">
                            <Sparkles className="w-3 h-3" />
                            <span>
                              {idx + 1}. {formatDuaSource(dua.source, language)}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onBookmarkDua(dua)}
                            aria-label={isSaved ? copy.savedBookmark : copy.saveBookmark}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              isSaved
                                ? 'bg-amber-200/80 text-[#6e380d]'
                                : 'bg-[#fdf3e7] text-[#855c42] hover:bg-amber-100'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
                            <span>{isSaved ? copy.savedBookmark : copy.saveBookmark}</span>
                          </button>
                        </div>

                        <h3 className="text-sm font-extrabold text-[#4b2e1b] mb-2">
                          {isMl ? dua.titleMl : dua.titleEn}
                        </h3>

                        <p
                          dir="rtl"
                          lang="ar"
                          className="text-right text-lg leading-loose font-bold text-[#3f2310] bg-[#fff9f1] border border-[#f5e4d2] rounded-xl px-3.5 py-2.5 mb-2"
                        >
                          {dua.arabic}
                        </p>

                        {language === 'en' && (
                          <p className="text-xs italic text-[#9b6127] mb-1.5">{dua.transliteration}</p>
                        )}

                        <p className="text-xs text-[#5c3a24] leading-relaxed">
                          {isMl ? dua.meaningMl : dua.meaningEn}
                        </p>

                        <div className="flex flex-wrap items-center justify-end gap-2 mt-3 pt-2.5 border-t border-[#f6e8da]">
                          <button
                            type="button"
                            onClick={() => onReciteDua(dua, false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-xs font-bold text-[#8b4f18] transition-colors cursor-pointer min-h-[36px]"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{isMl ? 'അറബിയിൽ ഓതുക' : 'Recite (Arabic)'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReciteDua(dua, true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ffedd8] hover:bg-[#ffe1bf] text-xs font-bold text-[#6e380d] transition-colors cursor-pointer min-h-[36px]"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{isMl ? 'അർത്ഥത്തോടെ' : 'With Meaning'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })
                )
              ) : filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-12 px-4">
                  <div className="w-14 h-14 rounded-full bg-amber-100/80 flex items-center justify-center mb-3 text-amber-600">
                    <Bookmark className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-[#7a5035] max-w-xs leading-relaxed">
                    {copy.treasuryEmpty}
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const dateStr = new Date(item.savedAt).toLocaleDateString(
                    isMl ? 'ml-IN' : 'en-US',
                    { month: 'short', day: 'numeric' }
                  );
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white border border-[#eed7c3] p-4 shadow-[0_4px_14px_rgba(92,58,36,0.04)]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#8c6246]">
                          <span>{categoryLabels[item.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{dateStr}</span>
                        </div>
                        <select
                          aria-label={isMl ? 'വിഭാഗം' : 'Category'}
                          value={item.category}
                          onChange={(e) => onChangeCategory(item.id, e.target.value as TreasuryCategory)}
                          className="text-[11px] font-bold text-[#7a5035] bg-[#fdf3e7] border border-[#ebd2bc] rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                        >
                          <option value="dua">{copy.treasuryDuas}</option>
                          <option value="story">{copy.treasuryStories}</option>
                          <option value="reminder">{copy.treasuryReminders}</option>
                        </select>
                      </div>

                      <h3 className="text-sm font-extrabold text-[#4b2e1b] mb-1">{item.title}</h3>
                      {item.arabicOrPhrase && (
                        <p className="text-xs font-bold text-[#a6621b] mb-1.5">{item.arabicOrPhrase}</p>
                      )}
                      <p className="text-sm text-[#5c3a24] leading-relaxed whitespace-pre-line">
                        {item.content}
                      </p>

                      <div className="flex items-center justify-end gap-2 mt-3 pt-2.5 border-t border-[#f6e8da]">
                        <button
                          type="button"
                          onClick={() => onListen(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-xs font-bold text-[#8b4f18] transition-colors cursor-pointer min-h-[36px]"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{copy.replay}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          aria-label={copy.removeBookmark}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl hover:bg-red-50 text-xs font-bold text-[#9a6b48] hover:text-red-700 transition-colors cursor-pointer min-h-[36px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{copy.removeBookmark}</span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
