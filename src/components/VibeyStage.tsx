import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Sparkles, Volume2 } from 'lucide-react';
import type { Language, VibeyMood, VibeyState } from '../types';
import { BUST_MOODS, UI_COPY, VIBEY_SPRITES } from '../constants';
import { Vibey3D } from './Vibey3D';

interface VibeyStageProps {
  vibeyState: VibeyState;
  mood: VibeyMood;
  language: Language;
  bubbleText: string | null;
  liveTranscript: string;
  micLevel?: number;
  talkPulse: number;
  isMuted: boolean;
  missingMlVoiceNote: boolean;
  canBookmark?: boolean;
  isBookmarked?: boolean;
  onPokeVibey: () => void;
  onReplaySpeech: () => void;
  onToggleBookmark?: () => void;
  onPlayCuteVoice?: () => void;
  compact?: boolean;
  avatarStyle?: '3d' | 'illustrated';
  heroBadge?: string | null;
  brandName?: string;
}

export function VibeyStage({
  vibeyState,
  mood,
  language,
  bubbleText,
  liveTranscript,
  micLevel = 0,
  talkPulse,
  isMuted,
  missingMlVoiceNote,
  canBookmark = false,
  isBookmarked = false,
  onPokeVibey,
  onReplaySpeech,
  onToggleBookmark,
  onPlayCuteVoice,
  compact = false,
  avatarStyle = '3d',
  heroBadge,
  brandName,
}: VibeyStageProps) {
  const [webglFailed, setWebglFailed] = useState(false);
  const use3D = avatarStyle === '3d' && !webglFailed;
  const copy = UI_COPY[language];

  const activeMood: VibeyMood = (() => {
    if (vibeyState === 'sleepy') return 'sleeping';
    if (vibeyState === 'listening') return 'listening';
    if (vibeyState === 'happy') return 'happy';
    if (vibeyState === 'thinking') return mood === 'reading' ? 'reading' : 'standing';
    if (vibeyState === 'poked' || vibeyState === 'talking') {
      return mood === 'sleeping' ? 'main' : mood;
    }
    return mood === 'sleeping' ? 'main' : mood;
  })();

  const spriteUrl = VIBEY_SPRITES[activeMood] || VIBEY_SPRITES.main;
  const isBust = BUST_MOODS.has(activeMood);

  const isListening = vibeyState === 'listening';
  const isThinking = vibeyState === 'thinking';
  const isHappy = vibeyState === 'happy';
  const isSleepy = vibeyState === 'sleepy';
  const isTalking = vibeyState === 'talking';

  // Framer Motion spring variant animations for exact 3D Blender-rendered feel
  const characterVariants = {
    idle: {
      y: [0, -10, 0],
      rotate: [0, 1, -1, 0],
      scale: [1, 1.02, 1],
      transition: {
        duration: 3.8,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      },
    },
    listening: {
      y: [0, -6, 0],
      scale: [1, 1.05, 1],
      rotate: [0, -3, 3, 0],
      transition: {
        duration: 1.6,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      },
    },
    talking: {
      y: [0, -10, 2, -7, 1, 0],
      scale: [1, 1.05, 0.97, 1.04, 0.98, 1],
      rotate: [0, 2.5, -2, 1.5, -1, 0],
      transition: {
        duration: 0.45,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      },
    },
    happy: {
      y: [0, -26, 0, -14, 0],
      scale: [1, 1.12, 0.94, 1.08, 1],
      rotate: [0, -6, 6, -3, 0],
      transition: {
        duration: 0.85,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      },
    },
    poked: {
      scale: [1, 1.15, 0.92, 1.06, 1],
      rotate: [0, -8, 8, -4, 0],
      transition: { duration: 0.4 },
    },
    sleepy: {
      y: [0, 6, 0],
      rotate: [0, 4, 0],
      scale: [1, 0.97, 1],
      transition: {
        duration: 4.5,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      },
    },
  };

  const currentVariant = isSleepy
    ? 'sleepy'
    : isListening
      ? 'listening'
      : isTalking || talkPulse > 0
        ? 'talking'
        : isHappy
          ? 'happy'
          : 'idle';

  return (
    <div className="relative flex flex-col items-center justify-center w-full select-none">
      {heroBadge && (
        <div
          className="mb-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] xl:text-[11px] font-extrabold border shadow-xs"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--vibey-surface-bg) 88%, transparent)',
            borderColor: 'var(--vibey-border)',
            color: 'var(--vibey-text-secondary)',
          }}
        >
          <span>{heroBadge}</span>
        </div>
      )}
      {/* Floating Speech / Transcript / Thinking Bubble */}
      <div
        className={`relative z-20 w-full flex justify-center transition-all duration-200 ${compact ? 'min-h-[44px] sm:min-h-[58px] mb-1 sm:mb-1.5 px-2 sm:px-3' : 'min-h-[48px] xl:min-h-[60px] mb-1 xl:mb-2 px-3 xl:px-5'
          }`}
      >
        {isListening ? (
          <div className="max-w-md w-fit rounded-3xl bg-white/92 backdrop-blur-md px-5 py-3 shadow-[0_10px_30px_rgba(92,58,36,0.09)] border border-amber-200/80 text-center flex items-center gap-3">
            <span className="flex items-center gap-1 h-5 shrink-0" aria-hidden="true">
              {[0.55, 0.85, 1, 0.8, 0.5].map((weight, idx) => {
                const heightPct = Math.min(100, Math.max(24, Math.round(24 + micLevel * 240 * weight)));
                return (
                  <span
                    key={idx}
                    style={{ height: `${heightPct}%` }}
                    className="w-1 rounded-full bg-amber-500 transition-all duration-75"
                  />
                );
              })}
            </span>
            <p className="text-sm md:text-base font-semibold text-[#5c3a24] leading-snug">
              {liveTranscript
                ? `"${liveTranscript}"`
                : micLevel > 0.03
                  ? copy.micHearing
                  : copy.micListening}
            </p>
          </div>
        ) : isThinking ? (
          <div className="rounded-3xl bg-white/95 px-6 py-3.5 shadow-[0_10px_28px_rgba(92,58,36,0.08)] border border-amber-100 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 anim-think-dot-1" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 anim-think-dot-2" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 anim-think-dot-3" />
          </div>
        ) : bubbleText ? (
          <div className="relative max-w-lg w-fit rounded-3xl bg-white/95 backdrop-blur-md px-4 xl:px-5 py-2.5 xl:py-3 shadow-[0_12px_34px_rgba(92,58,36,0.1)] border border-[#f2d6be] text-center">
            <p
              className={`text-[#4b2e1b] font-semibold leading-snug ${compact ? 'text-[14px] max-h-24 overflow-y-auto vibey-scroll' : 'text-[14px] xl:text-[16px] max-h-[84px] xl:max-h-[112px] overflow-y-auto vibey-scroll'
                }`}
            >
              {bubbleText}
            </p>
            {missingMlVoiceNote && (
              <p className="mt-1.5 text-[11px] text-[#855c42] font-medium">{copy.noMlVoiceNote}</p>
            )}
            {!isSleepy && (
              <div className="mt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onReplaySpeech}
                  aria-label={copy.replay}
                  title={isMuted ? copy.unmuteToListen : copy.replay}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9a5b25] hover:text-[#6e3d14] px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{copy.replay}</span>
                </button>
                {onPlayCuteVoice && (
                  <button
                    type="button"
                    onClick={onPlayCuteVoice}
                    aria-label={language === 'ml' ? 'മധുരശബ്ദം കേൾക്കൂ' : 'Play cute voice'}
                    title={language === 'ml' ? 'vibeyയുടെ മധുരശബ്ദം കേൾക്കൂ!' : "Hear Vibey's cute voice!"}
                    className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-100 to-yellow-100 hover:from-amber-200 hover:to-yellow-200 text-[#85451a] border border-amber-200/90 shadow-sm transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                    <span>{language === 'ml' ? 'മധുരശബ്ദം' : 'Cute Voice'}</span>
                  </button>
                )}
                {canBookmark && onToggleBookmark && (
                  <button
                    type="button"
                    onClick={onToggleBookmark}
                    aria-label={isBookmarked ? copy.savedBookmark : copy.saveBookmark}
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer ${isBookmarked
                        ? 'bg-amber-200/80 text-[#6e3d14]'
                        : 'bg-[#fdf1e6] text-[#855c42] hover:bg-amber-100'
                      }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-600 text-amber-700' : ''}`} />
                    <span>{isBookmarked ? copy.savedBookmark : copy.saveBookmark}</span>
                  </button>
                )}
              </div>
            )}
            {/* Bubble tail */}
            <div
              aria-hidden="true"
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-r border-b border-[#f2d6be] rotate-45"
            />
          </div>
        ) : null}
      </div>

      {/* 3D Blender-rendered Character Stage & Framer Motion Animation */}
      <div className="relative flex items-center justify-center">
        {/* Warm ambient aura behind Vibey */}
        <div
          aria-hidden="true"
          className={`absolute rounded-full blur-3xl transition-all duration-500 pointer-events-none ${compact
              ? 'w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64'
              : 'w-60 h-60 xl:w-88 xl:h-88'
            } ${isListening
              ? 'bg-amber-300/55 scale-110'
              : isHappy
                ? 'bg-yellow-300/60 scale-115'
                : isSleepy
                  ? 'bg-amber-200/25 scale-95'
                  : 'bg-amber-200/45 scale-100'
            }`}
        />

        {/* Happy sparkles */}
        {isHappy && (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-20">
            <svg
              className="absolute -top-2 left-4 w-7 h-7 text-amber-400 anim-sparkle"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
            <svg
              className="absolute top-6 right-2 w-6 h-6 text-yellow-300 anim-sparkle"
              style={{ animationDelay: '0.35s' }}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
            <svg
              className="absolute bottom-14 -left-3 w-5 h-5 text-amber-300 anim-sparkle"
              style={{ animationDelay: '0.65s' }}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
          </div>
        )}

        {/* Sleepy ZZZ */}
        {isSleepy && (
          <div aria-hidden="true" className="absolute -top-4 right-4 z-20 pointer-events-none font-extrabold text-[#9a6b48]">
            <span className="absolute right-0 top-4 text-lg anim-zzz-1">z</span>
            <span className="absolute right-4 top-0 text-2xl anim-zzz-2">z</span>
            <span className="absolute right-1 -top-4 text-3xl text-amber-500 anim-zzz-3">Z</span>
          </div>
        )}

        {/* Interactive Real-Time 3D Vibey (with 2D sprite fallback if WebGL is unavailable) */}
        {use3D ? (
          <div
            className={`relative z-10 ${compact
                ? 'h-[clamp(140px,28dvh,270px)] w-[clamp(140px,28dvh,270px)] md:h-[clamp(190px,33dvh,315px)] md:w-[clamp(190px,33dvh,315px)] max-w-[82vw]'
                : 'h-[clamp(150px,30dvh,285px)] w-[clamp(150px,30dvh,285px)] max-w-full'
              }`}
          >
            <Vibey3D
              vibeyState={vibeyState}
              mood={activeMood}
              micLevel={micLevel}
              talkPulse={talkPulse}
              isMuted={isMuted}
              ariaLabel={isSleepy ? copy.tapToWake : copy.tapVibey}
              onPoke={onPokeVibey}
              onWebGLUnavailable={() => setWebglFailed(true)}
            />
          </div>
        ) : (
          <motion.button
            type="button"
            onClick={onPokeVibey}
            aria-label={isSleepy ? copy.tapToWake : copy.tapVibey}
            variants={characterVariants}
            animate={currentVariant}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            className="relative group focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/70 rounded-full cursor-pointer"
          >
            {!isSleepy && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 z-10 flex justify-between px-[18%] ${activeMood === 'main' ? 'top-[2%]' : 'top-[-2%]'
                  }`}
              >
                <motion.span
                  animate={{
                    opacity:
                      isTalking || talkPulse > 0
                        ? [0.4, 1, 0.55, 1, 0.4]
                        : isListening
                          ? [0.8, 1, 0.8]
                          : [0.45, 0.85, 0.45],
                    scale:
                      isTalking || talkPulse > 0
                        ? [1, 1.35, 1.08, 1.4, 1]
                        : isListening
                          ? [1, 1.25, 1]
                          : [1, 1.1, 1],
                  }}
                  transition={{
                    duration: isTalking || talkPulse > 0 ? 0.36 : 1.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className={`block rounded-full bg-yellow-300/90 blur-md ${compact ? 'w-9 h-9' : 'w-12 h-12'
                    }`}
                />
                <motion.span
                  animate={{
                    opacity:
                      isTalking || talkPulse > 0
                        ? [0.4, 1, 0.55, 1, 0.4]
                        : isListening
                          ? [0.8, 1, 0.8]
                          : [0.45, 0.85, 0.45],
                    scale:
                      isTalking || talkPulse > 0
                        ? [1, 1.35, 1.08, 1.4, 1]
                        : isListening
                          ? [1, 1.25, 1]
                          : [1, 1.1, 1],
                  }}
                  transition={{
                    duration: isTalking || talkPulse > 0 ? 0.36 : 1.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: isTalking ? 0.12 : 0.3,
                  }}
                  className={`block rounded-full bg-yellow-300/90 blur-md ${compact ? 'w-9 h-9' : 'w-12 h-12'
                    }`}
                />
              </div>
            )}

            <div className="relative">
              <motion.img
                src={spriteUrl}
                alt={brandName || copy.brandName}
                draggable={false}
                referrerPolicy="no-referrer"
                animate={
                  isTalking || talkPulse > 0
                    ? {
                      scaleY: [1, 1.045, 0.975, 1.035, 1],
                      scaleX: [1, 0.98, 1.02, 0.985, 1],
                    }
                    : { scaleY: 1, scaleX: 1 }
                }
                transition={{
                  duration: 0.25,
                  repeat: isTalking ? Infinity : 0,
                  ease: 'easeInOut',
                }}
                className={`${isBust ? 'vibey-bust-mask' : ''} object-contain drop-shadow-[0_22px_32px_rgba(110,66,35,0.22)] ${compact
                    ? 'h-[clamp(135px,29dvh,280px)] md:h-[clamp(210px,34dvh,340px)] w-auto max-w-[80vw] sm:max-w-[310px]'
                    : 'h-[clamp(200px,36dvh,360px)] w-auto max-w-[350px]'
                  }`}
              />
            </div>
          </motion.button>
        )}

        {/* Soft floor contact shadow (2D fallback only; WebGL Vibey3D renders its own floor shadow) */}
        {!use3D && (
          <div
            aria-hidden="true"
            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#7c4e2d]/18 blur-md pointer-events-none transition-transform duration-300 ${compact ? 'w-36 h-4' : 'w-48 h-5'
              } ${isHappy ? 'scale-75 opacity-60' : 'scale-100 opacity-100'}`}
          />
        )}
      </div>

      {/* Wake-up caption when sleepy */}
      {isSleepy && (
        <button
          type="button"
          onClick={onPokeVibey}
          className="mt-4 px-4 py-1.5 rounded-full bg-white/80 hover:bg-white text-xs font-bold text-[#7a5035] shadow-sm border border-[#eed5bf] transition-colors cursor-pointer"
        >
          {copy.tapToWake}
        </button>
      )}
    </div>
  );
}
