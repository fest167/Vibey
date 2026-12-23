import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  Circle,
  MoonStar,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { DEFAULT_VALUE_TASKS } from '../data/valueTasks';
import type { DailyValueTask, Language, UserValueChecks, VibeyMood } from '../types';

export { DEFAULT_VALUE_TASKS };
export type { DailyValueTask };

export function computeTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeValuePoints(
  checkedIds: string[],
  tasks: DailyValueTask[] = DEFAULT_VALUE_TASKS
): number {
  const set = new Set(checkedIds);
  return tasks.reduce(
    (sum, t) => (set.has(t.id) ? sum + t.points : sum),
    0
  );
}

interface ValueCheckPageProps {
  language: Language;
  userName: string;
  tasks: DailyValueTask[];
  valueChecks: UserValueChecks;
  isAdmin?: boolean;
  onToggleItem: (taskId: string) => void;
  onAddTask?: (task: Omit<DailyValueTask, 'id'>) => Promise<void>;
  onDeleteTask?: (taskId: string) => Promise<void>;
  onSpeakReview: (text: string, lang: Language, mood?: VibeyMood, happy?: boolean) => void;
}

export function ValueCheckPage({
  language,
  userName,
  tasks,
  valueChecks,
  isAdmin = false,
  onToggleItem,
  onAddTask,
  onDeleteTask,
  onSpeakReview,
}: ValueCheckPageProps) {
  const isMl = language === 'ml';
  const todayKey = computeTodayKey();
  const [showAddForm, setShowAddForm] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleMl, setTitleMl] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descMl, setDescMl] = useState('');
  const [pointsInput, setPointsInput] = useState('10');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  const activeChecks = useMemo(
    () => (Array.isArray(valueChecks[todayKey]) ? valueChecks[todayKey] : []),
    [valueChecks, todayKey]
  );
  const checkedSet = useMemo(() => new Set(activeChecks), [activeChecks]);
  const completedCount = useMemo(
    () => tasks.filter((t) => checkedSet.has(t.id)).length,
    [tasks, checkedSet]
  );

  const maxPoints = useMemo(
    () => tasks.reduce((acc, t) => acc + t.points, 0),
    [tasks]
  );
  const earnedPoints = useMemo(
    () => computeValuePoints(activeChecks, tasks),
    [activeChecks, tasks]
  );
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
        merged.set(dateKey, computeValuePoints(ids, tasks));
      }
    }
    merged.set(todayKey, earnedPoints);
    return Array.from(merged.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7);
  }, [valueChecks, tasks, todayKey, earnedPoints]);

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!onAddTask || busyId) return;
    const cleanEn = titleEn.trim();
    const cleanMl = titleMl.trim();
    if (!cleanEn && !cleanMl) return;

    const pts = Math.min(100, Math.max(1, Math.round(Number(pointsInput) || 10)));
    setBusyId('__add__');
    setAdminError(null);
    try {
      await onAddTask({
        points: pts,
        titleEn: cleanEn || cleanMl,
        titleMl: cleanMl || cleanEn,
        descEn: descEn.trim() || descMl.trim() || (cleanEn || cleanMl),
        descMl: descMl.trim() || descEn.trim() || (cleanMl || cleanEn),
      });
      setTitleEn('');
      setTitleMl('');
      setDescEn('');
      setDescMl('');
      setPointsInput('10');
      setShowAddForm(false);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to add Value Check item.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveTask = async (taskId: string) => {
    if (!onDeleteTask || busyId) return;
    setBusyId(taskId);
    setAdminError(null);
    try {
      await onDeleteTask(taskId);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to delete Value Check item.');
    } finally {
      setBusyId(null);
    }
  };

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
              {completedCount}/{tasks.length} Done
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

      {/* Right Scrollable Checklist + Admin Add/Delete Controls */}
      <div className="vibey-card-surface border rounded-3xl p-3.5 flex flex-col min-h-0 overflow-hidden shadow-xs">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[#edd4bc]">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4b2e1b]">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Tick Your Daily Muslim Values &amp; Duties</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#7c553b]">
              Saved privately for @{userName}
            </span>
            {isAdmin && onAddTask && (
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((v) => !v);
                  setAdminError(null);
                }}
                className="px-2.5 py-1 rounded-full bg-[#6e452b] hover:bg-[#57351f] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{showAddForm ? (isMl ? 'അടയ്ക്കുക' : 'Close') : isMl ? 'ചേർക്കൂ' : 'Add Task'}</span>
              </button>
            )}
          </div>
        </div>

        {adminError && (
          <div className="shrink-0 mb-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-800">
            {adminError}
          </div>
        )}

        {isAdmin && showAddForm && (
          <form
            onSubmit={handleCreateTask}
            className="shrink-0 mb-2.5 rounded-2xl bg-amber-50/90 border border-amber-200 p-3 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Title (English)"
                maxLength={120}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={titleMl}
                onChange={(e) => setTitleMl(e.target.value)}
                placeholder="തലക്കെട്ട് (മലയാളം)"
                maxLength={120}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={pointsInput}
                onChange={(e) => setPointsInput(e.target.value)}
                placeholder="Points (1-100)"
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                placeholder="Short description (English)"
                maxLength={240}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-semibold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={descMl}
                onChange={(e) => setDescMl(e.target.value)}
                placeholder="വിവരണം (മലയാളം)"
                maxLength={240}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#e2c6ab] text-xs font-semibold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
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
                disabled={busyId === '__add__' || (!titleEn.trim() && !titleMl.trim())}
                className="px-4 py-1.5 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-xs font-extrabold cursor-pointer disabled:opacity-45"
              >
                {busyId === '__add__'
                  ? isMl
                    ? 'സേവ് ചെയ്യുന്നു...'
                    : 'Saving...'
                  : isMl
                    ? 'Value Check-ൽ ചേർക്കൂ'
                    : 'Save Task'}
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
          {tasks.length === 0 ? (
            <div className="col-span-full text-center py-8 text-xs font-bold text-[#7c553b]">
              {isMl
                ? 'ഇപ്പോൾ ടാസ്ക്കുകൾ ഒന്നുമില്ല. Admin-ന് പുതിയത് ചേർക്കാം.'
                : 'No Value Check tasks yet. Admins can add new tasks above.'}
            </div>
          ) : (
            tasks.map((task) => {
              const done = checkedSet.has(task.id);
              const isDeleting = busyId === task.id;
              return (
                <div
                  key={task.id}
                  onClick={() => onToggleItem(task.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onToggleItem(task.id);
                    }
                  }}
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
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            done
                              ? 'bg-emerald-200 text-emerald-900'
                              : 'bg-amber-100 text-[#6e452b]'
                          }`}
                        >
                          +{task.points}
                        </span>
                        {isAdmin && onDeleteTask && (
                          <button
                            type="button"
                            disabled={Boolean(busyId)}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleRemoveTask(task.id);
                            }}
                            aria-label={`Delete ${task.titleEn}`}
                            title={isMl ? 'നീക്കം ചെയ്യുക' : 'Delete task'}
                            className="p-1 rounded-full text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className={`w-3.5 h-3.5 ${isDeleting ? 'animate-pulse' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] font-semibold text-[#7c553b] mt-0.5 leading-snug">
                      {isMl ? task.descMl : task.descEn}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
