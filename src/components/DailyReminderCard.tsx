import { Bookmark, RefreshCw, Volume2 } from 'lucide-react';
import type { DailyReminder, Language } from '../types';
import { UI_COPY } from '../constants';

interface DailyReminderCardProps {
  reminder: DailyReminder | null;
  loading: boolean;
  error: string | null;
  language: Language;
  customTitle?: string;
  isBookmarked: boolean;
  onRefresh: () => void;
  onListen: (text: string, lang: Language) => void;
  onToggleBookmark?: () => void;
}

export function DailyReminderCard({
  reminder,
  loading,
  error,
  language,
  customTitle,
  isBookmarked,
  onRefresh,
  onListen,
  onToggleBookmark,
}: DailyReminderCardProps) {
  const copy = UI_COPY[language];

  return (
    <section className="vibey-card-surface backdrop-blur-md border p-5 shadow-[0_8px_24px_rgba(92,58,36,0.06)]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div
          className="flex items-center gap-2 text-xs font-bold"
          style={{ color: 'var(--vibey-text-secondary)' }}
        >
          <span>{customTitle || copy.dailyReminderTitle}</span>
          {reminder && (
            <>
              <span aria-hidden="true">·</span>
              <span>{copy.topicLabels[reminder.topic]}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          {reminder && (
            <>
              <button
                type="button"
                onClick={() => onListen(`${reminder.arabicOrPhrase}. ${reminder.reminder}`, reminder.language)}
                aria-label={copy.replay}
                title={copy.replay}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#855c42] hover:bg-amber-50 hover:text-[#5c3a24] transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              {onToggleBookmark && (
                <button
                  type="button"
                  onClick={onToggleBookmark}
                  aria-label={isBookmarked ? copy.savedBookmark : copy.saveBookmark}
                  title={isBookmarked ? copy.savedBookmark : copy.saveBookmark}
                  className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isBookmarked
                      ? 'bg-amber-100 text-amber-700'
                      : 'text-[#855c42] hover:bg-amber-50 hover:text-[#5c3a24]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500 text-amber-600' : ''}`} />
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label={copy.newReminder}
            title={copy.newReminder}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#855c42] hover:bg-amber-50 hover:text-[#5c3a24] transition-colors disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && !reminder ? (
        <div className="space-y-2 py-1 animate-pulse">
          <div className="h-4 w-2/5 rounded-full bg-amber-100" />
          <div className="h-3.5 w-full rounded-full bg-amber-50" />
          <div className="h-3.5 w-4/5 rounded-full bg-amber-50" />
        </div>
      ) : error && !reminder ? (
        <p className="text-sm text-[#855c42] font-medium">{error}</p>
      ) : reminder ? (
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <h3
              className="text-base font-extrabold"
              style={{ color: 'var(--vibey-text-primary)' }}
            >
              {reminder.title}
            </h3>
            {reminder.arabicOrPhrase && (
              <span
                className="text-xs font-bold whitespace-nowrap shrink-0"
                style={{ color: 'var(--vibey-accent)' }}
              >
                {reminder.arabicOrPhrase}
              </span>
            )}
          </div>
          <p
            className="text-sm leading-relaxed font-medium"
            style={{ color: 'var(--vibey-text-secondary)' }}
          >
            {reminder.reminder}
          </p>
        </div>
      ) : null}
    </section>
  );
}
