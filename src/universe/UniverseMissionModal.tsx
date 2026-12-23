import { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { Language, VibeyMood } from '../types';
import type { WorldMission } from './universeData';

interface UniverseMissionModalProps {
  mission: WorldMission;
  language: Language;
  isCompleted: boolean;
  onClose: () => void;
  onComplete: (mission: WorldMission) => void;
  onAskAiHint: (mission: WorldMission) => void;
  onSpeak: (text: string, lang: Language, mood?: VibeyMood, happy?: boolean) => void;
}

export function UniverseMissionModal({
  mission,
  language,
  isCompleted,
  onClose,
  onComplete,
  onAskAiHint,
  onSpeak,
}: UniverseMissionModalProps) {
  const isMl = language === 'ml';
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [puzzleOrder, setPuzzleOrder] = useState<string[]>([]);
  const [puzzleResult, setPuzzleResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);

  const selectedOption = mission.options?.find((o) => o.id === selectedOptionId) ?? null;

  const handleChooseOption = (optionId: string) => {
    setSelectedOptionId(optionId);
    const opt = mission.options?.find((o) => o.id === optionId);
    if (!opt) return;
    const explanation = isMl ? opt.explanationMl : opt.explanationEn;
    onSpeak(explanation, language, opt.isCorrect ? 'happy' : 'smile', opt.isCorrect);
    if (opt.isCorrect) {
      onComplete(mission);
    }
  };

  const handleTogglePuzzleStep = (stepId: string) => {
    if (!mission.puzzleSequence || puzzleResult === 'correct') return;
    setPuzzleResult('idle');
    setPuzzleOrder((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  const handleCheckPuzzle = () => {
    if (!mission.puzzleSequence) return;
    const { correctOrder, successEn, successMl } = mission.puzzleSequence;
    const ok =
      puzzleOrder.length === correctOrder.length &&
      puzzleOrder.every((id, idx) => id === correctOrder[idx]);
    if (ok) {
      setPuzzleResult('correct');
      onSpeak(isMl ? successMl : successEn, language, 'happy', true);
      onComplete(mission);
    } else {
      setPuzzleResult('wrong');
      const retryLine = isMl
        ? 'ഒരു ചെറിയ മാറ്റം വേണം! Hint നോക്കി വീണ്ടും ക്രമീകരിച്ചു നോക്കൂ.'
        : 'Almost there! Check the hint and try arranging the steps again.';
      onSpeak(retryLine, language, 'smile', false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#fffaf3] border border-amber-200 shadow-2xl overflow-hidden text-[#4b2e1b]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-100 to-orange-100 border-b border-amber-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#6e452b] text-white text-[10px] font-extrabold uppercase">
                {mission.category}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-300/70 text-[#4b2e1b] text-[10px] font-extrabold">
                +{mission.xpReward} XP
              </span>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{isMl ? 'പൂർത്തിയാക്കി' : 'Completed'}</span>
                </span>
              )}
            </div>
            <h3 className="text-base font-extrabold truncate mt-1">
              {isMl ? mission.titleMl : mission.titleEn}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mission"
            className="p-2 rounded-full hover:bg-white/70 text-[#6e452b] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Scenario / Prompt */}
          <div className="rounded-2xl bg-white border border-[#edd4bc] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#9a5b25]">
                {isMl ? mission.npcOrObjectMl : mission.npcOrObjectEn}
              </span>
              <button
                type="button"
                onClick={() =>
                  onSpeak(isMl ? mission.promptMl : mission.promptEn, language, 'reading', false)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-[11px] font-extrabold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isMl ? 'കേൾക്കൂ' : 'Listen'}</span>
              </button>
            </div>
            <p className="text-sm font-bold leading-relaxed">
              {isMl ? mission.promptMl : mission.promptEn}
            </p>
          </div>

          {/* Decision / Quiz / Adventure Options */}
          {mission.options && (
            <div className="space-y-2">
              {mission.options.map((opt) => {
                const picked = selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChooseOption(opt.id)}
                    className={`w-full text-left rounded-2xl p-3.5 border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      picked
                        ? opt.isCorrect
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs'
                          : 'bg-rose-50 border-rose-300 text-rose-950'
                        : 'bg-white hover:bg-amber-50/70 border-[#e6ccb3] text-[#4b2e1b]'
                    }`}
                  >
                    {isMl ? opt.labelMl : opt.labelEn}
                  </button>
                );
              })}

              {selectedOption && (
                <div
                  className={`rounded-2xl p-3.5 border text-xs font-bold leading-relaxed ${
                    selectedOption.isCorrect
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-amber-50 border-amber-300 text-[#6e452b]'
                  }`}
                >
                  {isMl ? selectedOption.explanationMl : selectedOption.explanationEn}
                </div>
              )}
            </div>
          )}

          {/* Logic & Observation Sequence Puzzle */}
          {mission.puzzleSequence && (
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold text-[#6e452b]">
                {isMl
                  ? mission.puzzleSequence.instructionMl
                  : mission.puzzleSequence.instructionEn}
              </p>
              <div className="space-y-2">
                {mission.puzzleSequence.steps.map((step) => {
                  const orderIdx = puzzleOrder.indexOf(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleTogglePuzzleStep(step.id)}
                      className={`w-full text-left rounded-2xl px-3.5 py-2.5 border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        orderIdx >= 0
                          ? 'bg-amber-100 border-amber-400 text-[#4b2e1b]'
                          : 'bg-white border-[#e6ccb3] hover:bg-amber-50/60'
                      }`}
                    >
                      <span>{isMl ? step.labelMl : step.labelEn}</span>
                      <span className="w-6 h-6 rounded-full bg-white border border-amber-300 text-[11px] font-black flex items-center justify-center shrink-0">
                        {orderIdx >= 0 ? orderIdx + 1 : '·'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPuzzleOrder([]);
                    setPuzzleResult('idle');
                  }}
                  className="px-3 py-2 rounded-xl bg-white border border-[#e6ccb3] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isMl ? 'മാറ്റൂ' : 'Reset'}</span>
                </button>
                <button
                  type="button"
                  disabled={puzzleOrder.length < mission.puzzleSequence.correctOrder.length}
                  onClick={handleCheckPuzzle}
                  className="flex-1 py-2 px-4 rounded-xl bg-[#6e452b] hover:bg-[#57351f] text-white text-xs font-extrabold cursor-pointer disabled:opacity-45"
                >
                  {isMl ? 'ഉത്തരം പരിശോധിക്കൂ' : 'Verify Sequence'}
                </button>
              </div>

              {puzzleResult === 'correct' && (
                <div className="rounded-2xl p-3 bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900">
                  {isMl ? mission.puzzleSequence.successMl : mission.puzzleSequence.successEn}
                </div>
              )}
              {puzzleResult === 'wrong' && (
                <div className="rounded-2xl p-3 bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                  {isMl
                    ? 'ക്രമം ശരിയല്ല — Hint നോക്കി വീണ്ടും ശ്രമിക്കൂ!'
                    : 'Not quite in order — check the hint and try again!'}
                </div>
              )}
            </div>
          )}

          {/* Contextual Hint & VIBEY AI Companion */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#edd4bc]">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{isMl ? 'സഹായം (Hint)' : 'Quick Hint'}</span>
            </button>

            <button
              type="button"
              onClick={() => onAskAiHint(mission)}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#fde047] to-[#f59e0b] text-[#4b2e1b] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isMl ? 'വൈബി AI-യോട് ചോദിക്കൂ' : 'Ask VIBEY AI'}</span>
            </button>
          </div>

          {showHint && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs font-bold text-[#6e452b]">
              💡 {isMl ? mission.hintMl : mission.hintEn}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
