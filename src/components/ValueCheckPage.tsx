import { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  Circle,
  MoonStar,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { Language, UserValueChecks, VibeyMood } from '../types';

export interface DailyValueTask {
  id: string;
  points: number;
  titleEn: string;
  titleMl: string;
  descEn: string;
  descMl: string;
}

export const DAILY_VALUE_TASKS: DailyValueTask[] = [
  {
    id: 'fajr',
    points: 15,
    titleEn: 'Fajr Prayer on Time',
    titleMl: 'സുബ്ഹി നമസ്കാരം കൃത്യസമയത്ത്',
    descEn: 'Started the day by answering the call to Fajr',
    descMl: 'പ്രഭാതത്തിൽ നമസ്കാരത്തോടെ ദിവസം തുടങ്ങി',
  },
  {
    id: 'dhuhr',
    points: 10,
    titleEn: 'Dhuhr Prayer',
    titleMl: 'ളുഹ്ർ നമസ്കാരം',
    descEn: 'Paused at midday to remember Allah',
    descMl: 'മധ്യാഹ്നത്തിൽ അല്ലാഹുവിനെ സ്മരിച്ചു',
  },
  {
    id: 'asr',
    points: 10,
    titleEn: 'Asr Prayer',
    titleMl: 'അസ്ർ നമസ്കാരം',
    descEn: 'Protected the afternoon prayer',
    descMl: 'സായാഹ്ന നമസ്കാരം കൃത്യമായി നിർവ്വഹിച്ചു',
  },
  {
    id: 'maghrib',
    points: 10,
    titleEn: 'Maghrib Prayer',
    titleMl: 'മഗ്‌രിബ് നമസ്കാരം',
    descEn: 'Thanked Allah at sunset',
    descMl: 'സൂര്യാസ്തമയ സമയത്ത് നമസ്കാരം നിർവ്വഹിച്ചു',
  },
  {
    id: 'isha',
    points: 10,
    titleEn: 'Isha Prayer',
    titleMl: 'ഇശാ നമസ്കാരം',
    descEn: 'Ended the evening prayers with peace',
    descMl: 'രാത്രിയിലെ നമസ്കാരം ശാന്തിയോടെ നിർവ്വഹിച്ചു',
  },
  {
    id: 'morning_zikr',
    points: 10,
    titleEn: 'Morning Zikr & Wake-Up Dua',
    titleMl: 'പ്രഭാത ദിക്റുകളും പ്രാർത്ഥനയും',
    descEn: 'Remembered Allah upon waking up',
    descMl: 'ഉണർന്നപ്പോൾ ദിക്റുകൾ ചൊല്ലി',
  },
  {
    id: 'quran',
    points: 15,
    titleEn: "Qur'an Reading / Reflection",
    titleMl: 'ഖുർആൻ പാരായണം / ചിന്ത',
    descEn: 'Read or listened to at least a few verses today',
    descMl: 'ഇന്ന് കുറച്ചു ആയത്തുകളെങ്കിലും ഓതി അല്ലെങ്കിൽ കേട്ടു',
  },
  {
    id: 'parents',
    points: 10,
    titleEn: 'Respected Parents & Elders',
    titleMl: 'മാതാപിതാക്കളോടും മുതിർന്നവരോടും ആദരവ്',
    descEn: 'Spoke kindly and helped at home',
    descMl: 'വീട്ടിൽ സ്നേഹത്തോടെയും ബഹുമാനത്തോടെയും പെരുമാറി',
  },
  {
    id: 'kindness',
    points: 10,
    titleEn: 'Kindness, Charity or Smile',
    titleMl: 'നന്മ, സഹായം അല്ലെങ്കിൽ പുഞ്ചിരി',
    descEn: 'Shared goodness with a friend, neighbor, or animal',
    descMl: 'മറ്റുള്ളവർക്ക് ഒരു ചെറിയ സഹായമോ സന്തോഷമോ നൽകി',
  },
  {
    id: 'evening_zikr',
    points: 10,
    titleEn: 'Evening Adhkar',
    titleMl: 'സായാഹ്ന അസ്കാർ',
    descEn: 'Recited protective Zikr at dusk',
    descMl: 'വൈകുന്നേരത്തെ ദിക്റുകൾ ചൊല്ലി',
  },
  {
    id: 'sleep_zikr',
    points: 10,
    titleEn: 'Bedtime Zikr & Clean Heart',
    titleMl: 'ഉറങ്ങുന്നതിന് മുമ്പുള്ള ദിക്റും ക്ഷമയും',
    descEn: 'Recited Bismika Allahumma & forgave others before sleep',
    descMl: 'ഉറങ്ങും മുമ്പ് ദിക്ർ ചൊല്ലി മനസ്സ് ശുദ്ധമാക്കി',
  },
  {
    id: 'day_game',
    points: 10,
    titleEn: 'A Day with Vibey Storyboard',
    titleMl: 'വൈബി 3D സ്റ്റോറിബോർഡ് ഗെയിം',
    descEn: 'Practiced daily Duas in the 3D Day Game',
    descMl: '3D ഗെയിമിലൂടെ ദൈനംദിന ദിക്റുകൾ പരിശീലിച്ചു',
  },
];

export function computeTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeValuePoints(checkedIds: string[]): number {
  const set = new Set(checkedIds);
  return DAILY_VALUE_TASKS.reduce(
    (sum, t) => (set.has(t.id) ? sum + t.points : sum),
    0
  );
}

interface ValueCheckPageProps {
  language: Language;
  userName: string;
  valueChecks: UserValueChecks;
  onToggleItem: (taskId: string) => void;
  onSpeakReview: (text: string, lang: Language, mood?: VibeyMood, happy?: boolean) => void;
}

export function ValueCheckPage({
  language,
  userName,
  valueChecks,
  onToggleItem,
  onSpeakReview,
}: ValueCheckPageProps) {
  const isMl = language === 'ml';
  const todayKey = computeTodayKey();
  const activeChecks = useMemo(
    () => (Array.isArray(valueChecks[todayKey]) ? valueChecks[todayKey] : []),
    [valueChecks, todayKey]
  );
  const checkedSet = useMemo(() => new Set(activeChecks), [activeChecks]);

  const maxPoints = useMemo(
    () => DAILY_VALUE_TASKS.reduce((acc, t) => acc + t.points, 0),
    []
  );
  const earnedPoints = useMemo(() => computeValuePoints(activeChecks), [activeChecks]);
  const percentage = Math.round((earnedPoints / Math.max(1, maxPoints)) * 100);

  const badge = useMemo(() => {
    if (percentage >= 85) {
      return {
        labelEn: 'Noor Champion 🌟',
        labelMl: 'നൂർ ചാമ്പ്യൻ 🌟',
        noteEn: `Alhamdulillah ${userName}! Tonight your heart shines brightly with devotion.`,
        noteMl: `അൽഹംദുലില്ലാഹ് ${userName}! ഇന്ന് നിങ്ങൾ മനോഹരമായി മൂല്യങ്ങൾ കാത്തുസൂക്ഷിച്ചു.`,
      };
    }
    if (percentage >= 50) {
      return {
        labelEn: 'Shining Lantern ✨',
        labelMl: 'പ്രകാശിക്കുന്ന വിളക്ക് ✨',
        noteEn: `Great effort today, ${userName}! Every prayer and kind word counts with Allah.`,
        noteMl: `നല്ല പരിശ്രമം ${userName}! ഓരോ നമസ്കാരവും നല്ല വാക്കും വലിയ പുണ്യമാണ്.`,
      };
    }
    return {
      labelEn: 'Growing Seed 🌱',
      labelMl: 'വളരുന്ന വിത്ത് 🌱',
      noteEn: `Take a peaceful breath tonight, ${userName}. Tomorrow brings fresh Barakah!`,
      noteMl: `ശാന്തമായി ഉറങ്ങൂ ${userName}, നാളെ കൂടുതൽ നന്മകൾ ചെയ്യാൻ നമുക്ക് സാധിക്കും!`,
    };
  }, [percentage, userName]);

  const historyDays = useMemo(() => {
    const merged = new Map<string, number>();
    for (const [dateKey, ids] of Object.entries(valueChecks || {})) {
      if (Array.isArray(ids)) {
        merged.set(dateKey, computeValuePoints(ids));
      }
    }
    merged.set(todayKey, earnedPoints);
    return Array.from(merged.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7);
  }, [valueChecks, todayKey, earnedPoints]);

  return (
    <div className="h-full min-h-0 flex flex-col lg:grid lg:grid-cols-[340px_1fr] gap-3 overflow-hidden">
      {/* Left Nightly Score Summary */}
      <div className="vibey-card-surface border rounded-3xl p-4 flex flex-col justify-between gap-3 shrink-0 shadow-xs">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
                <MoonStar className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#4b2e1b]">
                  Value Check Dashboard
                </h2>
                <p className="text-[11px] font-bold text-[#7c553b]">{todayKey}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-extrabold">
              {activeChecks.length}/{DAILY_VALUE_TASKS.length} Done
            </span>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#fffaf1] to-[#fef3c7] border border-amber-200 p-3.5 text-center space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8b6246]">
              Tonight&apos;s Noor Points
            </p>
            <div className="text-3xl font-black text-[#4b2e1b]">
              {earnedPoints}{' '}
              <span className="text-sm font-bold text-[#8b6246]">/ {maxPoints}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/80 border border-amber-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-amber-200 text-xs font-extrabold text-[#6e452b] mt-1">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>{isMl ? badge.labelMl : badge.labelEn}</span>
            </div>
          </div>

          <p className="text-xs font-semibold text-[#5c3a24] leading-relaxed bg-white/75 rounded-2xl p-3 border border-[#edd4bc]">
            {isMl ? badge.noteMl : badge.noteEn}
          </p>

          {/* 7-day mini history */}
          {historyDays.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold text-[#7c553b]">Recent Days</p>
              <div className="grid grid-cols-7 gap-1">
                {historyDays.map(([dateStr, pts]) => (
                  <div
                    key={dateStr}
                    className={`rounded-xl p-1 text-center border text-[10px] font-extrabold ${
                      dateStr === todayKey
                        ? 'bg-amber-200/80 border-amber-400 text-[#4b2e1b]'
                        : 'bg-white/80 border-[#edd4bc] text-[#7c553b]'
                    }`}
                  >
                    <div>{dateStr.slice(8)}</div>
                    <div className="text-emerald-700">{pts}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            onSpeakReview(
              isMl
                ? `${badge.noteMl} നിങ്ങൾക്ക് ഇന്ന് ${earnedPoints} പോയിന്റുകൾ ലഭിച്ചു!`
                : `${badge.noteEn} Your nightly score is ${earnedPoints} out of ${maxPoints} points!`,
              language,
              percentage >= 50 ? 'happy' : 'main',
              percentage >= 50
            )
          }
          className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#f59e0b] hover:brightness-105 text-[#4b2e1b] text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>Hear Nightly Review from Vibey</span>
        </button>
      </div>

      {/* Right Scrollable Checklist */}
      <div className="vibey-card-surface border rounded-3xl p-3.5 flex flex-col min-h-0 overflow-hidden shadow-xs">
        <div className="shrink-0 flex items-center justify-between pb-2.5 mb-2 border-b border-[#edd4bc]">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4b2e1b]">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Tick Your Daily Muslim Values & Duties</span>
          </div>
          <span className="text-[11px] font-bold text-[#7c553b]">
            Saved privately for @{userName}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
          {DAILY_VALUE_TASKS.map((task) => {
            const done = checkedSet.has(task.id);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onToggleItem(task.id)}
                className={`text-left rounded-2xl p-3 border transition-all flex items-start gap-2.5 cursor-pointer ${
                  done
                    ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950 shadow-xs'
                    : 'bg-white/85 border-[#e6ccb3] text-[#4b2e1b] hover:bg-amber-50/70'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-[#c7a889] shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold leading-tight">
                      {isMl ? task.titleMl : task.titleEn}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        done
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-amber-100 text-[#6e452b]'
                      }`}
                    >
                      +{task.points}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#7c553b] mt-0.5 leading-snug">
                    {isMl ? task.descMl : task.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
