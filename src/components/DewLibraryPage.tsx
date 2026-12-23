import { useMemo, useState, type FormEvent } from 'react';
import {
  BookHeart,
  BookOpen,
  Droplets,
  FileText,
  MessageCircleHeart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { COMPREHENSIVE_DUAS } from '../data/comprehensiveDuas';
import {
  AFTER_SALAH_ADHKAR,
  MORAL_STORIES,
  SALAWAT_ITEM,
  STUDY_DUAS,
} from '../data/vibeyKnowledge';
import type {
  CustomDewCategory,
  CustomDewItem,
  DewPdfItem,
  Language,
  VibeyMood,
} from '../types';

type DewFilter = 'all' | 'dua' | 'zikr' | 'story' | 'heart';

interface DewLibraryPageProps {
  language: Language;
  pdfItems: DewPdfItem[];
  customItems: CustomDewItem[];
  hiddenIds: string[];
  isAdmin?: boolean;
  onAddDewItem?: (item: Omit<CustomDewItem, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteDewItem?: (cardId: string) => Promise<void>;
  onListen: (text: string, lang: Language, mood?: VibeyMood) => void;
  onAskVibey: (prompt: string) => void;
}

interface UnifiedDewCard {
  id: string;
  filter: Exclude<DewFilter, 'all'>;
  badge: string;
  titleEn: string;
  titleMl: string;
  arabic?: string;
  transliteration?: string;
  bodyEn: string;
  bodyMl: string;
  reference?: string;
}

export function DewLibraryPage({
  language,
  pdfItems,
  customItems,
  hiddenIds,
  isAdmin = false,
  onAddDewItem,
  onDeleteDewItem,
  onListen,
  onAskVibey,
}: DewLibraryPageProps) {
  const [filter, setFilter] = useState<DewFilter>('all');
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [category, setCategory] = useState<CustomDewCategory>('dua');
  const [titleEn, setTitleEn] = useState('');
  const [titleMl, setTitleMl] = useState('');
  const [arabic, setArabic] = useState('');
  const [transliteration, setTransliteration] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyMl, setBodyMl] = useState('');
  const [reference, setReference] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const isMl = language === 'ml';

  const cards = useMemo<UnifiedDewCard[]>(() => {
    const hiddenSet = new Set(hiddenIds);

    const customCards: UnifiedDewCard[] = customItems.map((item) => ({
      id: item.id,
      filter: item.category,
      badge:
        item.badge ||
        (item.category === 'dua'
          ? 'Custom Dua'
          : item.category === 'zikr'
            ? 'Custom Zikr'
            : item.category === 'story'
              ? 'Custom Story'
              : 'Heart Note'),
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      arabic: item.arabic,
      transliteration: item.transliteration,
      bodyEn: item.bodyEn,
      bodyMl: item.bodyMl,
      reference: item.reference,
    }));

    const duaCards: UnifiedDewCard[] = COMPREHENSIVE_DUAS.map((d) => ({
      id: `dua_${d.id}`,
      filter: 'dua',
      badge: 'Daily Dua',
      titleEn: d.titleEn,
      titleMl: d.titleMl,
      arabic: d.arabic,
      transliteration: d.transliteration,
      bodyEn: d.meaningEn,
      bodyMl: d.meaningMl,
      reference: d.source,
    }));

    const studyDuaCards: UnifiedDewCard[] = STUDY_DUAS.map((d) => ({
      id: `study_dua_${d.id}`,
      filter: 'dua',
      badge: 'Study Dua',
      titleEn: d.title,
      titleMl: d.titleMl,
      arabic: d.arabic,
      transliteration: d.transliteration,
      bodyEn: d.en,
      bodyMl: d.ml,
      reference: d.reference,
    }));

    const salawatCard: UnifiedDewCard = {
      id: `zikr_${SALAWAT_ITEM.id}`,
      filter: 'zikr',
      badge: 'Salawat',
      titleEn: SALAWAT_ITEM.title,
      titleMl: SALAWAT_ITEM.titleMl,
      arabic: SALAWAT_ITEM.arabic,
      transliteration: SALAWAT_ITEM.transliteration,
      bodyEn: SALAWAT_ITEM.en,
      bodyMl: SALAWAT_ITEM.ml,
      reference: 'Sunnah Salawat',
    };

    const salahCards: UnifiedDewCard[] = AFTER_SALAH_ADHKAR.map((a) => ({
      id: `adhkar_${a.id}`,
      filter: 'zikr',
      badge: `After Salah · ${a.count}`,
      titleEn: a.title,
      titleMl: a.titleMl,
      arabic: a.arabic,
      transliteration: a.transliteration,
      bodyEn: a.en,
      bodyMl: a.ml,
      reference: a.ref,
    }));

    const storyCards: UnifiedDewCard[] = MORAL_STORIES.map((s) => ({
      id: `story_${s.id}`,
      filter: 'story',
      badge: 'Moral Story',
      titleEn: s.title,
      titleMl: s.titleMl,
      bodyEn: `${s.en} Lesson: ${s.lessonEn}`,
      bodyMl: `${s.ml} പാഠം: ${s.lessonMl}`,
    }));

    const heartCards: UnifiedDewCard[] = pdfItems.map((pdf) => ({
      id: `heart_${pdf.id}`,
      filter: 'heart',
      badge: `Heart Notes · ${pdf.language.toUpperCase()}`,
      titleEn: pdf.title,
      titleMl: pdf.title,
      bodyEn: pdf.summary || pdf.content.slice(0, 320),
      bodyMl: pdf.summary || pdf.content.slice(0, 320),
      reference: 'Curated from Vibey Heart',
    }));

    return [
      ...customCards,
      ...duaCards,
      ...studyDuaCards,
      salawatCard,
      ...salahCards,
      ...storyCards,
      ...heartCards,
    ].filter((c) => !hiddenSet.has(c.id));
  }, [pdfItems, customItems, hiddenIds]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => {
      if (filter !== 'all' && c.filter !== filter) return false;
      if (!q) return true;
      return (
        c.titleEn.toLowerCase().includes(q) ||
        c.titleMl.toLowerCase().includes(q) ||
        (c.transliteration || '').toLowerCase().includes(q) ||
        c.bodyEn.toLowerCase().includes(q) ||
        c.bodyMl.toLowerCase().includes(q)
      );
    });
  }, [cards, filter, query]);

  const tabs: Array<{ id: DewFilter; label: string }> = [
    { id: 'all', label: `All (${cards.length})` },
    { id: 'dua', label: 'Duas' },
    { id: 'zikr', label: 'Daily Zikr' },
    { id: 'story', label: 'Stories' },
    { id: 'heart', label: `Heart Teachings (${cards.filter((c) => c.filter === 'heart').length})` },
  ];

  const handleCreateDew = async (e: FormEvent) => {
    e.preventDefault();
    if (!onAddDewItem || busyId) return;
    const cleanTitleEn = titleEn.trim();
    const cleanTitleMl = titleMl.trim();
    const cleanBodyEn = bodyEn.trim();
    const cleanBodyMl = bodyMl.trim();
    if ((!cleanTitleEn && !cleanTitleMl) || (!cleanBodyEn && !cleanBodyMl)) return;

    setBusyId('__add__');
    setAdminError(null);
    try {
      await onAddDewItem({
        category,
        titleEn: cleanTitleEn || cleanTitleMl,
        titleMl: cleanTitleMl || cleanTitleEn,
        arabic: arabic.trim() || undefined,
        transliteration: transliteration.trim() || undefined,
        bodyEn: cleanBodyEn || cleanBodyMl,
        bodyMl: cleanBodyMl || cleanBodyEn,
        reference: reference.trim() || undefined,
      });
      setTitleEn('');
      setTitleMl('');
      setArabic('');
      setTransliteration('');
      setBodyEn('');
      setBodyMl('');
      setReference('');
      setShowAddForm(false);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to add Dew item.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDew = async (cardId: string) => {
    if (!onDeleteDewItem || busyId) return;
    setBusyId(cardId);
    setAdminError(null);
    try {
      await onDeleteDewItem(cardId);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to delete Dew item.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* Header + Search + Tabs + Admin Controls */}
      <div className="shrink-0 vibey-card-surface border rounded-2xl p-3 flex flex-col gap-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700">
              <Droplets className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#4b2e1b]">
                Dew Library · Duas, Zikr &amp; Heart Wisdom
              </h2>
              <p className="text-[11px] font-semibold text-[#7c553b]">
                Refreshing Islamic reminders, prophetic Duas, and curated Heart notes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#8b6246] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dua, zikr, story..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white border border-[#e6ccb3] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {isAdmin && onAddDewItem && (
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((v) => !v);
                  setAdminError(null);
                }}
                className="shrink-0 px-3 py-1.5 rounded-full bg-[#6e452b] hover:bg-[#57351f] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>
                  {showAddForm ? (isMl ? 'അടയ്ക്കൂ' : 'Close') : isMl ? 'ചേർക്കൂ' : 'Add Item'}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-all border ${
                filter === t.id
                  ? 'bg-[#6e452b] text-white border-[#6e452b]'
                  : 'bg-white text-[#6e452b] border-[#e6ccb3] hover:bg-amber-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {adminError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-800">
            {adminError}
          </div>
        )}

        {isAdmin && showAddForm && (
          <form
            onSubmit={handleCreateDew}
            className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CustomDewCategory)}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="dua">Dua</option>
                <option value="zikr">Daily Zikr</option>
                <option value="story">Story</option>
                <option value="heart">Heart Note</option>
              </select>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Title (English)"
                maxLength={140}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={titleMl}
                onChange={(e) => setTitleMl(e.target.value)}
                placeholder="തലക്കെട്ട് (മലയാളം)"
                maxLength={140}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Source / Reference (optional)"
                maxLength={140}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-semibold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                dir="rtl"
                value={arabic}
                onChange={(e) => setArabic(e.target.value)}
                placeholder="Arabic Dua / Text (optional)"
                maxLength={1000}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={transliteration}
                onChange={(e) => setTransliteration(e.target.value)}
                placeholder="Transliteration (optional)"
                maxLength={1000}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-semibold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <textarea
                rows={2}
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                placeholder="Meaning / Story / Content (English)"
                maxLength={3000}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-semibold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
              />
              <textarea
                rows={2}
                value={bodyMl}
                onChange={(e) => setBodyMl(e.target.value)}
                placeholder="അർത്ഥം / കഥ / ഉള്ളടക്കം (മലയാളം)"
                maxLength={3000}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-semibold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#6e452b] cursor-pointer"
              >
                {isMl ? 'റദ്ദാക്കുക' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={
                  busyId === '__add__' ||
                  (!titleEn.trim() && !titleMl.trim()) ||
                  (!bodyEn.trim() && !bodyMl.trim())
                }
                className="px-4 py-1.5 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-xs font-extrabold cursor-pointer disabled:opacity-45"
              >
                {busyId === '__add__'
                  ? isMl
                    ? 'സേവ് ചെയ്യുന്നു...'
                    : 'Saving...'
                  : isMl
                    ? 'Dew Library-ൽ ചേർക്കൂ'
                    : 'Add to Dew Library'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Scrollable Dew Cards Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1">
        {filteredCards.length === 0 ? (
          <div className="vibey-card-surface border rounded-2xl p-8 text-center">
            <Sparkles className="w-6 h-6 text-amber-500 mx-auto mb-2" />
            <p className="text-sm font-extrabold text-[#4b2e1b]">No matching Dew items found</p>
            <p className="text-xs font-semibold text-[#7c553b] mt-1">
              Try clearing your search or choosing another category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-2">
            {filteredCards.map((card) => {
              const isDeleting = busyId === card.id;
              return (
                <div
                  key={card.id}
                  className="vibey-card-surface border rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-[#6e452b] text-[10px] font-extrabold">
                        {card.filter === 'heart' ? (
                          <FileText className="w-3 h-3" />
                        ) : card.filter === 'story' ? (
                          <BookOpen className="w-3 h-3" />
                        ) : (
                          <BookHeart className="w-3 h-3" />
                        )}
                        <span>{card.badge}</span>
                      </span>

                      <div className="flex items-center gap-1.5 min-w-0">
                        {card.reference && (
                          <span className="text-[10px] font-bold text-[#8b6246] truncate max-w-[140px]">
                            {card.reference}
                          </span>
                        )}
                        {isAdmin && onDeleteDewItem && (
                          <button
                            type="button"
                            disabled={Boolean(busyId)}
                            onClick={() => void handleDeleteDew(card.id)}
                            aria-label={`Delete ${card.titleEn}`}
                            title={isMl ? 'നീക്കം ചെയ്യുക' : 'Delete item'}
                            className="p-1 rounded-full text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                          >
                            <Trash2 className={`w-3.5 h-3.5 ${isDeleting ? 'animate-pulse' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-sm font-extrabold text-[#4b2e1b]">
                      {isMl ? card.titleMl : card.titleEn}
                    </h3>

                    {card.arabic && (
                      <p
                        dir="rtl"
                        className="text-base font-bold leading-relaxed text-[#3b2110] bg-amber-50/75 rounded-xl px-3 py-2 border border-amber-200/70"
                      >
                        {card.arabic}
                      </p>
                    )}

                    {card.transliteration && (
                      <p className="text-xs font-extrabold text-[#854d0e]">
                        {card.transliteration}
                      </p>
                    )}

                    <p className="text-xs font-semibold text-[#5c3a24] leading-relaxed">
                      {isMl ? card.bodyMl : card.bodyEn}
                    </p>
                    <p className="text-[11px] font-medium text-[#7c553b] leading-relaxed">
                      {isMl ? card.bodyEn : card.bodyMl}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#edd4bc]">
                    <button
                      type="button"
                      onClick={() => {
                        const spoken = card.arabic
                          ? `${card.arabic}. ${isMl ? card.bodyMl : card.bodyEn}`
                          : isMl
                            ? card.bodyMl
                            : card.bodyEn;
                        onListen(spoken, language, 'reading');
                      }}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-[#4b2e1b] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onAskVibey(
                          isMl
                            ? `"${card.titleMl}" എന്നതിനെ കുറിച്ച് കൂടുതൽ ലളിതമായി പറഞ്ഞുതരാമോ?`
                            : `Tell me more about "${card.titleEn}" and how to practice it daily.`
                        )
                      }
                      className="flex-1 py-1.5 px-3 rounded-xl bg-white border border-[#e6ccb3] hover:bg-amber-50 text-[#6e452b] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircleHeart className="w-3.5 h-3.5" />
                      <span>Ask Vibey</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
