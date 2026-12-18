import { useMemo, useState } from 'react';
import { BookOpen, Bookmark, BookmarkCheck, Search, Sparkles, Trash2, Volume2, X } from 'lucide-react';
import type { Language, TreasuryCategory, TreasuryItem } from '../types';
import { UI_COPY } from '../constants';
import { COMPREHENSIVE_DUAS, type ComprehensiveDua } from '../data/comprehensiveDuas';

interface TreasuryDrawerProps {
  open: boolean;
  onClose: () => void;
  items: TreasuryItem[];
  language: Language;
  onListen: (item: TreasuryItem) => void;
  onRemove: (id: string) => void;
  onChangeCategory: (id: string, category: TreasuryCategory) => void;
  onReciteDua: (dua: ComprehensiveDua, includeMeaning: boolean) => void;
  onBookmarkDua: (dua: ComprehensiveDua) => void;
}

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

export function TreasuryDrawer({
  open,
  onClose,
  items,
  language,
  onListen,
  onRemove,
  onChangeCategory,
  onReciteDua,
  onBookmarkDua,
}: TreasuryDrawerProps) {
  const [filter, setFilter] = useState<'all' | TreasuryCategory | 'library'>('all');
  const [duaSearch, setDuaSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'quran' | 'hadith'>('all');
  const copy = UI_COPY[language];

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

  const filteredItems =
    filter === 'all' || filter === 'library'
      ? langItems
      : langItems.filter((item) => item.category === filter);

  const categoryLabels: Record<TreasuryCategory, string> = {
    dua: copy.treasuryDuas,
    story: copy.treasuryStories,
    reminder: copy.treasuryReminders,
  };

  const libraryTabLabel =
    language === 'ml'
      ? `ദുആകൾ (${COMPREHENSIVE_DUAS.length})`
      : `Dua Book (${COMPREHENSIVE_DUAS.length})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end bg-[#3a2212]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.treasuryTitle}
    >
      {/* Backdrop click closes */}
      <button
        type="button"
        onClick={onClose}
        aria-label={copy.closeLabel}
        className="absolute inset-0 cursor-default"
      />

      {/* Bottom sheet on mobile, right side drawer on laptop */}
      <div className="relative z-10 w-full lg:max-w-md max-h-[86vh] lg:max-h-full lg:h-full bg-[#fffaf4] rounded-t-3xl lg:rounded-t-none lg:rounded-l-3xl shadow-2xl border-t lg:border-t-0 lg:border-l border-[#efd8c3] flex flex-col overflow-hidden">
        {/* Mobile drag handle */}
        <div className="lg:hidden flex justify-center pt-3 pb-1">
          <div className="w-11 h-1.5 rounded-full bg-[#d9bea6]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-3 pb-4 lg:pt-6 border-b border-[#f0dcc9]">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-600" />
              <h2 className="text-xl font-extrabold text-[#4b2e1b]">{copy.treasuryTitle}</h2>
            </div>
            <p className="text-xs font-semibold text-[#855c42] mt-0.5">{copy.treasurySubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#7a5035] hover:bg-amber-100/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Category Tabs */}
        <div className="px-5 py-3 border-b border-[#f3e3d3] bg-[#fff5ea]/70 space-y-2.5">
          <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-[#f4e2d0]">
            {(
              [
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
                className={`min-h-[36px] px-1.5 py-1.5 text-[11px] font-bold rounded-xl transition-all whitespace-nowrap truncate cursor-pointer ${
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
                    language === 'ml'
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
                    { key: 'quran', label: language === 'ml' ? 'ഖുർആൻ' : 'Quran' },
                    { key: 'hadith', label: language === 'ml' ? 'ഹദീസ്' : 'Hadith' },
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

        {/* Saved Items or Comprehensive 39-Dua Library */}
        <div className="flex-1 overflow-y-auto vibey-scroll p-5 space-y-3.5">
          {filter === 'library' ? (
            filteredDuas.length === 0 ? (
              <p className="text-center text-xs font-semibold text-[#855c42] py-10">
                {language === 'ml' ? 'ഈ തിരച്ചിലിൽ ദുആകളൊന്നും കണ്ടില്ല.' : 'No matching duas found.'}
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
                      {language === 'ml' ? dua.titleMl : dua.titleEn}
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
                      {language === 'ml' ? dua.meaningMl : dua.meaningEn}
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2 mt-3 pt-2.5 border-t border-[#f6e8da]">
                      <button
                        type="button"
                        onClick={() => onReciteDua(dua, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-xs font-bold text-[#8b4f18] transition-colors cursor-pointer min-h-[36px]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>
                          {language === 'ml' ? 'അറബിയിൽ ഓതുക' : 'Recite (Arabic)'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReciteDua(dua, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ffedd8] hover:bg-[#ffe1bf] text-xs font-bold text-[#6e380d] transition-colors cursor-pointer min-h-[36px]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>
                          {language === 'ml' ? 'അർത്ഥത്തോടെ' : 'With Meaning'}
                        </span>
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
                language === 'ml' ? 'ml-IN' : 'en-US',
                { month: 'short', day: 'numeric' }
              );
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#eed7c3] p-4 shadow-[0_4px_14px_rgba(92,58,36,0.04)]"
                >
                  {/* Clean unboxed metadata row */}
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#8c6246]">
                      <span>{categoryLabels[item.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                      {item.audioUrl && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-200/90 text-[10px] font-extrabold text-[#753412]">
                          {language === 'ml' ? '✨ യഥാർത്ഥ ശബ്ദം' : '✨ Original Voice'}
                        </span>
                      )}
                    </div>
                    {/* Category switch buttons for easy re-filing */}
                    <div className="flex items-center gap-1">
                      <select
                        aria-label={language === 'ml' ? 'വിഭാഗം' : 'Category'}
                        value={item.category}
                        onChange={(e) => onChangeCategory(item.id, e.target.value as TreasuryCategory)}
                        className="text-[11px] font-bold text-[#7a5035] bg-[#fdf3e7] border border-[#ebd2bc] rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        <option value="dua">{copy.treasuryDuas}</option>
                        <option value="story">{copy.treasuryStories}</option>
                        <option value="reminder">{copy.treasuryReminders}</option>
                      </select>
                    </div>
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
      </div>
    </div>
  );
}
