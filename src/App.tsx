import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChatMessage,
  DailyReminder,
  HardwareDeviceInfo,
  Language,
  SerialConnectionStatus,
  TreasuryCategory,
  TreasuryItem,
  VibeyMood,
  VibeyState,
} from './types';
import { CUTE_VOICE_LINES, POKE_LINES, THANK_YOU_REGEX, UI_COPY, WAKE_LINES } from './constants';
import {
  cancelSpeech,
  isAudioRecordingSupported,
  isSpeechRecognitionSupported,
  playAmbientNasheedOrBirds,
  playSoftChime,
  speakVibeyText,
  unlockAudioPlayback,
} from './utils/speech';
import {
  fetchHardwareState,
  isWirelessDeviceOnline,
  publishHardwareState,
  speakOnWirelessDevice,
  subscribeHardwareEvents,
  subscribeHardwareState,
} from './utils/hardwareBridge';
import {
  fetchSerialStatus,
  speakOnSerialDevice,
  subscribeSerialStatus,
  subscribeSerialTurns,
} from './utils/serialBridge';
import type { ComprehensiveDua } from './data/comprehensiveDuas';
import { MobileInterface } from './components/MobileInterface';
import { LaptopInterface } from './components/LaptopInterface';
import { SettingsModal } from './components/SettingsModal';
import { TreasuryDrawer } from './components/TreasuryDrawer';
import { StudyLibrary } from './components/StudyLibrary';
import { getLocalPresetAnswer } from './utils/localPresetAnswers';
import { buildVibeyTreasuryItems } from './data/vibeyKnowledge';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const TREASURY_STORAGE_KEY = 'vibey_treasury_v1';
const TREASURY_SEEDED_KEY = 'vibey_treasury_seeded_v1';

function detectBookmarkCategory(msg: ChatMessage): TreasuryCategory {
  const lower = msg.text.toLowerCase();
  if (
    /[\u0600-\u06FF]/.test(msg.text) ||
    /\b(dua|allahumma|rabbana|rabbi|bismillah|subhanallah|astaghfirullah|supplication)\b|ദുആ|പ്രാർത്ഥന/i.test(
      lower
    )
  ) {
    return 'dua';
  }
  if (
    msg.mood === 'reading' ||
    /\b(story|once upon|prophet|companion|bedtime|tale|sahabi)\b|കഥ|ഒരിക്കൽ/i.test(lower) ||
    msg.text.length > 180
  ) {
    return 'story';
  }
  return 'reminder';
}

function makeTitleFromText(text: string, category: TreasuryCategory, lang: Language): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const firstSentence = clean.split(/[.!?।\n]/)[0]?.trim() || clean;
  if (firstSentence.length <= 44) return firstSentence;
  if (firstSentence.length > 44) return `${firstSentence.slice(0, 41)}...`;
  if (category === 'dua') return lang === 'ml' ? 'പ്രിയപ്പെട്ട ദുആ' : 'Favorite Dua';
  if (category === 'story') return lang === 'ml' ? 'കഥ' : 'Bedtime Story';
  return lang === 'ml' ? 'നല്ല ഓർമ്മപ്പെടുത്തൽ' : 'Saved Reminder';
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [kidsMode, setKidsMode] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const [vibeyState, setVibeyState] = useState<VibeyState>('idle');
  const vibeyStateRef = useRef<VibeyState>('idle');
  vibeyStateRef.current = vibeyState;
  const [mood, setMood] = useState<VibeyMood>('main');
  const [bubbleText, setBubbleText] = useState<string | null>(UI_COPY.en.welcomeGreeting);
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [activeSpeechLang, setActiveSpeechLang] = useState<Language>('en');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [talkPulse, setTalkPulse] = useState(0);
  const [missingMlVoiceNote, setMissingMlVoiceNote] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');

  const [dailyReminder, setDailyReminder] = useState<DailyReminder | null>(null);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);

  const [treasuryOpen, setTreasuryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [serialStatus, setSerialStatus] = useState<SerialConnectionStatus | null>(null);
  const serialConnectedRef = useRef(false);
  serialConnectedRef.current = Boolean(serialStatus?.connected);
  const wirelessConnectedRef = useRef(false);
  const [wirelessDevice, setWirelessDevice] = useState<HardwareDeviceInfo | null>(null);
  const [renderWsOnline, setRenderWsOnline] = useState(false);
  const [wirelessNow, setWirelessNow] = useState(() => Date.now());
  const [treasuryItems, setTreasuryItems] = useState<TreasuryItem[]>(() => {
    try {
      const saved = localStorage.getItem(TREASURY_STORAGE_KEY);
      const existing = saved
        ? (JSON.parse(saved) as TreasuryItem[]).filter((item) => item.id !== 'vibey_orig_values')
        : [];
      if (localStorage.getItem(TREASURY_SEEDED_KEY) === '1') {
        return existing;
      }
      const seen = new Set(existing.map((item) => `${item.sourceId}::${item.language}`));
      const seeded = buildVibeyTreasuryItems().filter(
        (item) => !seen.has(`${item.sourceId}::${item.language}`)
      );
      localStorage.setItem(TREASURY_SEEDED_KEY, '1');
      return [...existing, ...seeded];
    } catch {
      return buildVibeyTreasuryItems();
    }
  });

  const micSupported = useMemo(
    () => isAudioRecordingSupported() || isSpeechRecognitionSupported(),
    []
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micMeterTimerRef = useRef<number | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const triedSpeechRecRef = useRef(false);
  const startingMicRef = useRef(false);
  const discardRecordingRef = useRef(false);
  const recordingStartedAtRef = useRef(0);
  const hasSpokenRef = useRef(false);
  const lastSpeechAtRef = useRef(0);

  const transcriptRef = useRef('');
  const manualStopRef = useRef(false);
  const speechCleanupRef = useRef<(() => void) | null>(null);
  const stateTimerRef = useRef<number | null>(null);
  const idleSleepTimerRef = useRef<number | null>(null);
  const pokeIndexRef = useRef(0);
  const cuteVoiceIndexRef = useRef(0);
  const languageRef = useRef<Language>(language);
  languageRef.current = language;

  // Persist Treasury
  useEffect(() => {
    try {
      localStorage.setItem(TREASURY_STORAGE_KEY, JSON.stringify(treasuryItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [treasuryItems]);

  // Preload browser speech voices and unlock Web Audio on first user gesture
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudioPlayback();
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      const onVoicesChanged = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
      return () => {
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      };
    }
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // 20-second inactivity sleepy timer
  const resetSleepTimer = useCallback(() => {
    if (idleSleepTimerRef.current !== null) {
      window.clearTimeout(idleSleepTimerRef.current);
    }
    idleSleepTimerRef.current = window.setTimeout(() => {
      const current = vibeyStateRef.current;
      if (current === 'listening' || current === 'thinking' || current === 'talking') {
        resetSleepTimer();
        return;
      }
      setVibeyState('sleepy');
      setMood('sleeping');
    }, 20000);
  }, []);

  const cleanupMicResources = useCallback(() => {
    if (micMeterTimerRef.current !== null) {
      window.clearInterval(micMeterTimerRef.current);
      micMeterTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (micAudioCtxRef.current) {
      micAudioCtxRef.current.close().catch(() => { });
      micAudioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    resetSleepTimer();
    return () => {
      if (idleSleepTimerRef.current !== null) {
        window.clearTimeout(idleSleepTimerRef.current);
      }
      speechCleanupRef.current?.();
      if (stateTimerRef.current !== null) {
        window.clearTimeout(stateTimerRef.current);
      }
      discardRecordingRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      recognitionRef.current?.abort();
      cleanupMicResources();
    };
  }, [resetSleepTimer, cleanupMicResources]);

  // Load fresh Islamic reminder for selected language (uses localStorage only as offline fallback)
  const fetchDailyReminder = useCallback(
    async (lang: Language, forceRefresh = true) => {
      const today = new Date().toISOString().slice(0, 10);
      const cacheKey = `vibey_daily_${today}_${lang}`;
      setDailyReminder((prev) => (prev?.language === lang ? prev : null));

      setReminderLoading(true);
      setReminderError(null);
      try {
        const res = await fetch(
          `/api/daily-reminder?lang=${lang}${forceRefresh ? '&refresh=1' : ''}&t=${Date.now()}`
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not load reminder');
        }
        setDailyReminder(data as DailyReminder);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(data));
        } catch {
          // ignore
        }
      } catch (err: unknown) {
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached) as DailyReminder;
            const combined = `${parsed.title} ${parsed.reminder} ${parsed.arabicOrPhrase}`;
            const hasMl = /[\u0D00-\u0D7F]/.test(combined);
            const hasLatin = /[A-Za-z]/.test(combined);
            const isValid = lang === 'ml' ? hasMl && !hasLatin : !hasMl;
            if (isValid) {
              setDailyReminder(parsed);
              return;
            }
          }
        } catch {
          // ignore
        }
        setReminderError(
          err instanceof Error ? err.message : UI_COPY[lang].offlineError
        );
      } finally {
        setReminderLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchDailyReminder(language);
  }, [language, fetchDailyReminder]);

  const speakAndAnimate = useCallback(
    (
      text: string,
      lang: Language,
      targetMood: VibeyMood,
      happyCelebrate = false,
      audioUrl?: string
    ) => {
      resetSleepTimer();
      speechCleanupRef.current?.();
      if (stateTimerRef.current !== null) {
        window.clearTimeout(stateTimerRef.current);
        stateTimerRef.current = null;
      }

      const safeMood: VibeyMood = targetMood === 'sleeping' ? 'main' : targetMood;
      setMissingMlVoiceNote(false);
      setBubbleText(text);
      setActiveSpeechLang(lang);
      setMood(safeMood);

      const isDuaOrReminder =
        safeMood === 'reading' ||
        /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text) ||
        /\b(dua|rabbana|rabbi|allahumma|bismillah|subhanallah|astaghfirullah|alhamdulillah|reminder|story|പ്രാർത്ഥന|ദുആ|കഥ|വചനം)\b/i.test(
          text
        );

      let stopAmbient: (() => void) | null = null;
      if (isDuaOrReminder && !isMuted) {
        stopAmbient = playAmbientNasheedOrBirds(isMuted);
      }

      if (isMuted) {
        if (happyCelebrate) {
          setVibeyState('happy');
          stateTimerRef.current = window.setTimeout(() => {
            setVibeyState('idle');
            setMood('main');
          }, 2600);
        } else {
          setVibeyState('idle');
        }
        return;
      }

      const startBrowserSpeech = () => {
        setVibeyState('talking');
        const speakCleanup = speakVibeyText({
          text,
          lang,
          isMuted,
          audioUrl,
          onStart: () => {
            setVibeyState('talking');
          },
          onBoundary: () => {
            setTalkPulse((p) => p + 1);
          },
          onMissingMlVoice: () => {
            setMissingMlVoiceNote(true);
          },
          onEnd: () => {
            stopAmbient?.();
            resetSleepTimer();
            if (happyCelebrate) {
              setVibeyState('happy');
              setMood('happy');
              stateTimerRef.current = window.setTimeout(() => {
                setVibeyState('idle');
                setMood('main');
              }, 2200);
            } else {
              setVibeyState('idle');
            }
          },
        });

        speechCleanupRef.current = () => {
          stopAmbient?.();
          speakCleanup();
        };
      };

      if (serialConnectedRef.current) {
        setVibeyState('talking');
        void speakOnSerialDevice(text, lang)
          .then(() => {
            stopAmbient?.();
            if (happyCelebrate) {
              setVibeyState('happy');
              stateTimerRef.current = window.setTimeout(() => {
                setVibeyState('idle');
                setMood('main');
              }, 2200);
            } else {
              setVibeyState('idle');
            }
          })
          .catch((err) => {
            console.warn('[ESP32-SPK] Falling back to browser speech:', err);
            startBrowserSpeech();
          });
        return;
      }

      if (wirelessConnectedRef.current) {
        setVibeyState('talking');
        void speakOnWirelessDevice(text, lang)
          .then(() => {
            stateTimerRef.current = window.setTimeout(() => {
              stopAmbient?.();
              if (happyCelebrate) {
                setVibeyState('happy');
                stateTimerRef.current = window.setTimeout(() => {
                  setVibeyState('idle');
                  setMood('main');
                }, 2200);
              } else {
                setVibeyState('idle');
              }
            }, 2500);
          })
          .catch((err) => {
            console.warn('[ESP32-SPK] Falling back to browser speech:', err);
            startBrowserSpeech();
          });
        return;
      }

      startBrowserSpeech();
    },
    [isMuted, resetSleepTimer]
  );

  const sendMessage = useCallback(
    async (overrideText?: string, overrideLang?: Language) => {
      const raw = (overrideText ?? inputValue).trim();
      if (!raw) return;

      resetSleepTimer();
      speechCleanupRef.current?.();
      cancelSpeech();

      if (!overrideText) {
        setInputValue('');
      }

      const effectiveLang: Language = overrideLang || language;
      const userSaysThanks = THANK_YOU_REGEX.test(raw);

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: raw,
        language: effectiveLang,
        timestamp: Date.now(),
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setActiveMessageId(null);
      setMissingMlVoiceNote(false);

      const isCuteVoicePrompt =
        /^(?:say something super cute!?|എന്തെങ്കിലും സ്നേഹത്തോടെ മധുരമായി പറയൂ!?)$/i.test(raw);

      if (isCuteVoicePrompt) {
        const lines = CUTE_VOICE_LINES[effectiveLang];
        const picked = lines[cuteVoiceIndexRef.current % lines.length];
        cuteVoiceIndexRef.current += 1;

        playSoftChime('giggle', isMuted);
        const vibeyMsg: ChatMessage = {
          id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'vibey',
          text: picked.text,
          language: effectiveLang,
          mood: picked.mood,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, vibeyMsg]);
        setActiveMessageId(vibeyMsg.id);
        speakAndAnimate(picked.text, effectiveLang, picked.mood, true);
        return;
      }

      const localAnswer = getLocalPresetAnswer(raw, effectiveLang);
      if (localAnswer) {
        const vibeyMsg: ChatMessage = {
          id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'vibey',
          text: localAnswer.text,
          language: effectiveLang,
          mood: localAnswer.mood,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, vibeyMsg]);
        setActiveMessageId(vibeyMsg.id);
        speakAndAnimate(localAnswer.text, effectiveLang, localAnswer.mood);
        return;
      }

      setVibeyState('thinking');
      setMood('standing');

      const chatController = new AbortController();
      const chatTimeoutId = window.setTimeout(() => chatController.abort(), 22000);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: chatController.signal,
          body: JSON.stringify({
            message: raw,
            language: effectiveLang,
            kidsMode,
            history: messages
              .filter((m) => m.language === effectiveLang)
              .slice(-10)
              .map((m) => ({
                role: m.role,
                text: m.text,
              })),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || UI_COPY[effectiveLang].offlineError);
        }

        const replyText = String(data.reply || '');
        const replyLang: Language = effectiveLang;
        const replyMood: VibeyMood = userSaysThanks
          ? 'happy'
          : (data.mood as VibeyMood) || 'main';

        const vibeyMsg: ChatMessage = {
          id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'vibey',
          text: replyText,
          language: replyLang,
          mood: replyMood,
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, vibeyMsg]);
        setActiveMessageId(vibeyMsg.id);
        speakAndAnimate(replyText, replyLang, replyMood, userSaysThanks || replyMood === 'happy');
      } catch (err: unknown) {
        const fallbackLine =
          err instanceof Error && err.name === 'AbortError'
            ? UI_COPY[effectiveLang].offlineError
            : err instanceof Error && err.message
              ? err.message
              : UI_COPY[effectiveLang].offlineError;
        setMood('sad');
        speakAndAnimate(fallbackLine, effectiveLang, 'sad', false);
      } finally {
        window.clearTimeout(chatTimeoutId);
      }
    },
    [inputValue, language, kidsMode, messages, resetSleepTimer, speakAndAnimate]
  );

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  const startMediaRecorderRef = useRef<(() => Promise<void>) | null>(null);

  const startSpeechRecognitionFallback = useCallback(() => {
    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) return false;

    const currentLang = languageRef.current;
    playSoftChime('listen', isMuted);

    const rec = new SpeechRecCtor();
    rec.lang = currentLang === 'ml' ? 'ml-IN' : 'en-US';
    rec.interimResults = true;
    rec.continuous = true;

    transcriptRef.current = '';
    manualStopRef.current = false;
    triedSpeechRecRef.current = true;
    let hadError = false;
    let fallingBackToRecorder = false;
    let silenceTimer: number | null = null;

    const clearSilenceTimer = () => {
      if (silenceTimer !== null) {
        window.clearTimeout(silenceTimer);
        silenceTimer = null;
      }
    };

    setLiveTranscript('');
    setVibeyState('listening');
    setMood('listening');

    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript.trim();
        if (piece) parts.push(piece);
      }
      const trimmed = parts.join(' ').trim();
      transcriptRef.current = trimmed;
      setLiveTranscript(trimmed);
      setMicLevel(0.25);

      clearSilenceTimer();
      if (trimmed) {
        silenceTimer = window.setTimeout(() => {
          manualStopRef.current = true;
          try {
            rec.stop();
          } catch {
            // ignore
          }
        }, 1800);
      }
    };

    rec.onerror = (event) => {
      clearSilenceTimer();
      recognitionRef.current = null;
      setMicLevel(0);
      if (event.error === 'aborted' && manualStopRef.current) return;
      hadError = true;

      const canFallbackToRecorder =
        isAudioRecordingSupported() &&
        event.error !== 'not-allowed' &&
        event.error !== 'permission-denied' &&
        event.error !== 'no-speech';

      if (canFallbackToRecorder && startMediaRecorderRef.current) {
        fallingBackToRecorder = true;
        void startMediaRecorderRef.current();
        return;
      }

      setVibeyState('idle');
      setMood('sad');
      setBubbleText(
        event.error === 'no-speech'
          ? UI_COPY[currentLang].micNoSpeech
          : UI_COPY[currentLang].micDeniedError
      );
    };

    rec.onend = () => {
      clearSilenceTimer();
      recognitionRef.current = null;
      setMicLevel(0);
      if (fallingBackToRecorder) return;
      const finalSpoken = transcriptRef.current.trim();
      setLiveTranscript('');
      if (finalSpoken) {
        sendMessageRef.current(finalSpoken);
      } else if (!hadError) {
        setVibeyState('idle');
        setMood('main');
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      return true;
    } catch {
      recognitionRef.current = null;
      setVibeyState('idle');
      setMood('sad');
      setBubbleText(UI_COPY[currentLang].micDeniedError);
      return false;
    }
  }, [isMuted]);

  const startMediaRecorderCapture = useCallback(async () => {
    if (startingMicRef.current) return;
    startingMicRef.current = true;
    const activeLang = languageRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      discardRecordingRef.current = false;
      manualStopRef.current = false;
      hasSpokenRef.current = false;
      recordingStartedAtRef.current = Date.now();
      lastSpeechAtRef.current = Date.now();

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        cleanupMicResources();
        mediaRecorderRef.current = null;
        if (discardRecordingRef.current) return;

        const durationMs = Date.now() - recordingStartedAtRef.current;
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const audioBlob = new Blob(chunks, { type: mime });
        const currentLang = languageRef.current;

        if (
          audioBlob.size < 900 ||
          durationMs < 280 ||
          (!manualStopRef.current && !hasSpokenRef.current && audioBlob.size < 2500)
        ) {
          setVibeyState('idle');
          setMood('main');
          setBubbleText(UI_COPY[currentLang].micNoSpeech);
          return;
        }

        setVibeyState('thinking');
        setMood('standing');
        setLiveTranscript('');

        const sttController = new AbortController();
        const sttTimeoutId = window.setTimeout(() => sttController.abort(), 18000);
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = typeof reader.result === 'string' ? reader.result : '';
              const commaIdx = result.indexOf(',');
              resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
            };
            reader.onerror = () => reject(new Error('Failed to read recorded audio'));
            reader.readAsDataURL(audioBlob);
          });

          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: sttController.signal,
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: mime,
              language: currentLang,
            }),
          });

          const data = (await res.json()) as {
            text?: string;
            detectedLanguage?: Language;
            error?: string;
          };

          if (!res.ok) {
            throw new Error(data.error || UI_COPY[currentLang].offlineError);
          }

          const transcript = (data.text || '').trim();
          if (!transcript) {
            setVibeyState('idle');
            setMood('main');
            setBubbleText(UI_COPY[currentLang].micNoSpeech);
            return;
          }

          sendMessageRef.current(transcript, data.detectedLanguage);
        } catch (err: unknown) {
          if (!triedSpeechRecRef.current && isSpeechRecognitionSupported()) {
            if (startSpeechRecognitionFallback()) return;
          }
          const msg =
            err instanceof Error && err.message
              ? err.message
              : UI_COPY[currentLang].micDeniedError;
          setVibeyState('idle');
          setMood('sad');
          setBubbleText(msg);
        } finally {
          window.clearTimeout(sttTimeoutId);
        }
      };

      // Live audio level meter + smart silence auto-stop
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => { });
          }
          micAudioCtxRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const dataArr = new Uint8Array(analyser.fftSize);

          micMeterTimerRef.current = window.setInterval(() => {
            analyser.getByteTimeDomainData(dataArr);
            let sumSq = 0;
            for (let i = 0; i < dataArr.length; i++) {
              const centered = (dataArr[i] - 128) / 128;
              sumSq += centered * centered;
            }
            const rms = Math.sqrt(sumSq / dataArr.length);
            setMicLevel(rms);

            const now = Date.now();
            if (rms > 0.007) {
              hasSpokenRef.current = true;
              lastSpeechAtRef.current = now;
            }

            const elapsed = now - recordingStartedAtRef.current;
            const sinceSpeech = now - lastSpeechAtRef.current;
            const shouldAutoStop =
              elapsed > 28000 ||
              (hasSpokenRef.current && elapsed > 900 && sinceSpeech > 1750) ||
              (!hasSpokenRef.current && elapsed > 12000);

            if (shouldAutoStop && recorder.state === 'recording') {
              recorder.stop();
            }
          }, 80);
        }
      } catch {
        // AudioContext meter optional; manual tap-to-stop still works cleanly
      }

      mediaRecorderRef.current = recorder;
      setLiveTranscript('');
      setMicLevel(0);
      setVibeyState('listening');
      setMood('listening');
      recorder.start(250);
    } catch (err: unknown) {
      cleanupMicResources();
      const errName =
        typeof err === 'object' && err !== null && 'name' in err
          ? String((err as { name?: string }).name)
          : '';
      const isPermissionBlock =
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errName === 'SecurityError';

      if (!isPermissionBlock && isSpeechRecognitionSupported()) {
        startSpeechRecognitionFallback();
      } else {
        setVibeyState('idle');
        setMood('sad');
        setBubbleText(UI_COPY[activeLang].micDeniedError);
      }
    } finally {
      startingMicRef.current = false;
    }
  }, [cleanupMicResources, startSpeechRecognitionFallback]);

  startMediaRecorderRef.current = startMediaRecorderCapture;

  // Tap to talk / tap again to stop (prefers MediaRecorder + /api/transcribe for Malayalam; SpeechRecognition for English with automatic fallback)
  const handleToggleMic = useCallback(async () => {
    resetSleepTimer();

    if (vibeyState === 'listening') {
      manualStopRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        return;
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        return;
      }
      cleanupMicResources();
      setVibeyState('idle');
      setMood('main');
      return;
    }

    if (startingMicRef.current || vibeyState === 'thinking') return;

    speechCleanupRef.current?.();
    cancelSpeech();
    triedSpeechRecRef.current = false;

    if (isSpeechRecognitionSupported()) {
      if (startSpeechRecognitionFallback()) return;
    }

    await startMediaRecorderCapture();
  }, [
    vibeyState,
    resetSleepTimer,
    cleanupMicResources,
    startSpeechRecognitionFallback,
    startMediaRecorderCapture,
  ]);

  // Poke or wake Vibey
  const handlePokeVibey = useCallback(() => {
    resetSleepTimer();
    if (vibeyState === 'thinking' || vibeyState === 'listening') return;

    if (vibeyState === 'sleepy') {
      playSoftChime('wake', isMuted);
      const wakeLine = WAKE_LINES[language];
      setActiveMessageId(null);
      speakAndAnimate(wakeLine, language, 'happy', true);
      return;
    }

    const lines = POKE_LINES[language];
    const picked = lines[pokeIndexRef.current % lines.length];
    pokeIndexRef.current += 1;

    speechCleanupRef.current?.();
    cancelSpeech();
    if (stateTimerRef.current !== null) {
      window.clearTimeout(stateTimerRef.current);
    }

    playSoftChime('giggle', isMuted);
    setActiveMessageId(null);
    setMissingMlVoiceNote(false);
    setVibeyState('poked');
    setMood(picked.mood);
    setBubbleText(picked.text);
    setActiveSpeechLang(language);

    if (!isMuted) {
      stateTimerRef.current = window.setTimeout(() => {
        speakAndAnimate(picked.text, language, picked.mood, false, picked.audioUrl);
      }, 360);
    } else {
      stateTimerRef.current = window.setTimeout(() => {
        setVibeyState('idle');
        setMood('main');
      }, 2200);
    }
  }, [vibeyState, language, isMuted, resetSleepTimer, speakAndAnimate]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (nextMuted) {
        speechCleanupRef.current?.();
        cancelSpeech();
        setVibeyState((s) => (s === 'talking' ? 'idle' : s));
      }
      return nextMuted;
    });
  }, []);

  const handleChangeLanguage = useCallback(
    (nextLang: Language) => {
      setLanguage(nextLang);
      setReminderError(null);
      resetSleepTimer();
      speechCleanupRef.current?.();
      cancelSpeech();
      if (vibeyState !== 'listening' && vibeyState !== 'thinking') {
        setVibeyState('idle');
        setMood('main');
        setActiveMessageId(null);
        setMissingMlVoiceNote(false);
        setBubbleText(UI_COPY[nextLang].welcomeGreeting);
        setActiveSpeechLang(nextLang);
      }
    },
    [vibeyState, resetSleepTimer]
  );

  const handleClearChat = useCallback(() => {
    speechCleanupRef.current?.();
    cancelSpeech();
    setMessages((prev) => prev.filter((m) => m.language !== language));
    setActiveMessageId(null);
    setMissingMlVoiceNote(false);
    setVibeyState('idle');
    setMood('main');
    setBubbleText(UI_COPY[language].welcomeGreeting);
    setActiveSpeechLang(language);
  }, [language]);

  // Treasury bookmarking helpers
  const isMessageBookmarked = useCallback(
    (msgId: string) => treasuryItems.some((item) => item.sourceId === msgId),
    [treasuryItems]
  );

  const toggleMessageBookmark = useCallback((msg: ChatMessage) => {
    setTreasuryItems((prev) => {
      const exists = prev.some((item) => item.sourceId === msg.id);
      if (exists) {
        return prev.filter((item) => item.sourceId !== msg.id);
      }
      const category = detectBookmarkCategory(msg);
      const newItem: TreasuryItem = {
        id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sourceId: msg.id,
        category,
        title: makeTitleFromText(msg.text, category, msg.language),
        content: msg.text,
        language: msg.language,
        savedAt: Date.now(),
      };
      return [newItem, ...prev];
    });
  }, []);

  const reminderSourceId = dailyReminder
    ? `reminder_${dailyReminder.date}_${dailyReminder.language}_${dailyReminder.title}`
    : '';

  const isReminderBookmarked = Boolean(
    reminderSourceId && treasuryItems.some((item) => item.sourceId === reminderSourceId)
  );

  const toggleReminderBookmark = useCallback(() => {
    if (!dailyReminder) return;
    const srcId = `reminder_${dailyReminder.date}_${dailyReminder.language}_${dailyReminder.title}`;
    setTreasuryItems((prev) => {
      const exists = prev.some((item) => item.sourceId === srcId);
      if (exists) {
        return prev.filter((item) => item.sourceId !== srcId);
      }
      const category: TreasuryCategory =
        dailyReminder.topic === 'dua' ? 'dua' : 'reminder';
      const newItem: TreasuryItem = {
        id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sourceId: srcId,
        category,
        title: dailyReminder.title,
        content: dailyReminder.reminder,
        arabicOrPhrase: dailyReminder.arabicOrPhrase,
        language: dailyReminder.language,
        savedAt: Date.now(),
      };
      return [newItem, ...prev];
    });
  }, [dailyReminder]);

  const handleRemoveTreasuryItem = useCallback((id: string) => {
    setTreasuryItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleChangeTreasuryCategory = useCallback((id: string, category: TreasuryCategory) => {
    setTreasuryItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, category } : item))
    );
  }, []);

  const handleListenTreasuryItem = useCallback(
    (item: TreasuryItem) => {
      const fullText = item.arabicOrPhrase ? `${item.arabicOrPhrase}. ${item.content}` : item.content;
      const targetMood: VibeyMood = item.category === 'story' ? 'reading' : 'smile';
      speakAndAnimate(fullText, item.language, targetMood, false, item.audioUrl);
    },
    [speakAndAnimate]
  );

  const handleReciteComprehensiveDua = useCallback(
    (dua: ComprehensiveDua, includeMeaning: boolean) => {
      const meaning = language === 'ml' ? dua.meaningMl : dua.meaningEn;
      const speakPayload = includeMeaning ? `${dua.arabic}. ${meaning}` : dua.arabic;
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setTreasuryOpen(false);
      }
      speakAndAnimate(speakPayload, language, 'reading', false);
      if (!includeMeaning) {
        setBubbleText(`${dua.arabic}\n${meaning}`);
      }
    },
    [language, speakAndAnimate]
  );

  const handleToggleBookmarkDua = useCallback(
    (dua: ComprehensiveDua) => {
      setTreasuryItems((prev) => {
        const exists = prev.some((item) => item.sourceId === dua.id && item.language === language);
        if (exists) {
          return prev.filter((item) => !(item.sourceId === dua.id && item.language === language));
        }
        const newItem: TreasuryItem = {
          id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sourceId: dua.id,
          category: 'dua',
          title: language === 'ml' ? dua.titleMl : dua.titleEn,
          content: language === 'ml' ? dua.meaningMl : dua.meaningEn,
          arabicOrPhrase: dua.arabic,
          language,
          savedAt: Date.now(),
        };
        return [newItem, ...prev];
      });
    },
    [language]
  );

  const handlePlayCuteVoice = useCallback(() => {
    resetSleepTimer();
    const lines = CUTE_VOICE_LINES[language];
    const picked = lines[cuteVoiceIndexRef.current % lines.length];
    cuteVoiceIndexRef.current += 1;

    playSoftChime('giggle', isMuted);
    setBubbleText(picked.text);
    setActiveMessageId(null);
    speakAndAnimate(picked.text, language, picked.mood, true);
  }, [language, isMuted, resetSleepTimer, speakAndAnimate]);

  const hardwareHandlersRef = useRef({
    poke: handlePokeVibey,
    toggleMic: handleToggleMic,
    playCuteVoice: handlePlayCuteVoice,
    changeLanguage: handleChangeLanguage,
  });
  hardwareHandlersRef.current = {
    poke: handlePokeVibey,
    toggleMic: handleToggleMic,
    playCuteVoice: handlePlayCuteVoice,
    changeLanguage: handleChangeLanguage,
  };

  useEffect(() => {
    void fetchSerialStatus().then(setSerialStatus).catch(() => {});
    const unsubStatus = subscribeSerialStatus(setSerialStatus);
    const unsubTurns = subscribeSerialTurns((turn) => {
      const userMsg: ChatMessage = {
        id: `esp-user-${turn.timestamp}`,
        role: 'user',
        text: turn.transcript,
        language: turn.detectedLanguage,
        timestamp: turn.timestamp,
      };
      const vibeyMsg: ChatMessage = {
        id: `esp-vibey-${turn.timestamp}`,
        role: 'vibey',
        text: turn.reply,
        language: turn.detectedLanguage,
        mood: (turn.mood as VibeyMood) || 'main',
        timestamp: turn.timestamp + 1,
      };
      setMessages((prev) => [...prev, userMsg, vibeyMsg]);
      setActiveMessageId(vibeyMsg.id);
      setBubbleText(turn.reply);
      setMood((turn.mood as VibeyMood) || 'main');
      setVibeyState('idle');
    });
    return () => {
      unsubStatus();
      unsubTurns();
    };
  }, []);

  useEffect(() => {
    void fetchHardwareState()
      .then((snap) => setWirelessDevice(snap.device))
      .catch(() => {});
    const unsub = subscribeHardwareState((snap) => {
      setWirelessDevice(snap.device);
      setWirelessNow(Date.now());
    });
    const timer = window.setInterval(() => setWirelessNow(Date.now()), 5000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const checkRenderHealth = async () => {
      try {
        const isLocalHost =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        const defaultUrl = isLocalHost
          ? 'http://localhost:3001'
          : 'https://vibey-clbg.onrender.com';
        const saved = localStorage.getItem('vibey_ws_server_url');
        const base =
          !saved ||
          (isLocalHost && saved === 'https://vibey-clbg.onrender.com') ||
          (!isLocalHost && saved === 'http://localhost:3001')
            ? defaultUrl
            : saved;
        const httpUrl = base
          .trim()
          .replace(/\/+$/, '')
          .replace(/^wss:\/\//i, 'https://')
          .replace(/^ws:\/\//i, 'http://')
          .replace(/\/ws\/audio$/i, '');
        const res = await fetch(`${httpUrl}/health`);
        if (!res.ok) {
          setRenderWsOnline(false);
          return;
        }
        const data = (await res.json()) as { ok?: boolean; clients?: number };
        setRenderWsOnline(Boolean(data.ok) && Number(data.clients ?? 0) > 0);
      } catch {
        setRenderWsOnline(false);
      }
    };

    void checkRenderHealth();
    const healthTimer = window.setInterval(() => void checkRenderHealth(), 12000);
    return () => window.clearInterval(healthTimer);
  }, []);

  useEffect(() => {
    return subscribeHardwareEvents((ev) => {
      switch (ev.type) {
        case 'poke':
        case 'wake':
          hardwareHandlersRef.current.poke();
          break;
        case 'mic_toggle':
          void hardwareHandlersRef.current.toggleMic();
          break;
        case 'play_cute_voice':
          hardwareHandlersRef.current.playCuteVoice();
          break;
        case 'set_language':
          if (ev.language) hardwareHandlersRef.current.changeLanguage(ev.language);
          break;
        case 'set_kids_mode':
          if (typeof ev.kidsMode === 'boolean') setKidsMode(ev.kidsMode);
          break;
        case 'set_mute':
          if (typeof ev.isMuted === 'boolean') setIsMuted(ev.isMuted);
          break;
        default:
          break;
      }
    });
  }, []);

  useEffect(() => {
    void publishHardwareState({
      vibeyState,
      mood,
      language,
      kidsMode,
      isMuted,
      micLevel: Number(micLevel.toFixed(2)),
      talkPulse,
      bubbleText,
      approachingPrayer: null,
    });
  }, [
    vibeyState,
    mood,
    language,
    kidsMode,
    isMuted,
    talkPulse,
    bubbleText,
    micLevel,
  ]);

  const visibleMessages = useMemo(
    () => messages.filter((m) => m.language === language),
    [messages, language]
  );

  const visibleTreasuryCount = useMemo(
    () => treasuryItems.filter((item) => item.language === language).length,
    [treasuryItems, language]
  );

  const wirelessConnected =
    renderWsOnline ||
    (Boolean(wirelessDevice?.lastSeenAt) &&
      wirelessNow - (wirelessDevice?.lastSeenAt ?? 0) < 60000 &&
      isWirelessDeviceOnline(wirelessDevice));
  wirelessConnectedRef.current = wirelessConnected;
  const anyHardwareConnected = Boolean(serialStatus?.connected) || wirelessConnected;
  const activeHardwareLabel = serialStatus?.connected
    ? serialStatus.port
    : wirelessConnected
      ? wirelessDevice?.deviceId || 'Wi-Fi'
      : null;

  const sharedProps = {
    language,
    onChangeLanguage: handleChangeLanguage,
    isMuted,
    onToggleMute: handleToggleMute,
    vibeyState,
    mood,
    bubbleText,
    activeMessageId,
    liveTranscript,
    micLevel,
    talkPulse,
    missingMlVoiceNote,
    micSupported,
    messages: visibleMessages,
    inputValue,
    onInputChange: setInputValue,
    onSendMessage: sendMessage,
    onToggleMic: handleToggleMic,
    onPokeVibey: handlePokeVibey,
    onPlayCuteVoice: handlePlayCuteVoice,
    onReplayCurrent: () => {
      if (bubbleText) speakAndAnimate(bubbleText, activeSpeechLang, mood, false);
    },
    onReplayMessage: (msg: ChatMessage) => {
      setActiveMessageId(msg.id);
      speakAndAnimate(msg.text, msg.language, msg.mood || 'main', false, msg.audioUrl);
    },
    onClearChat: handleClearChat,
    dailyReminder,
    reminderLoading,
    reminderError,
    onRefreshReminder: () => fetchDailyReminder(language, true),
    onListenReminder: (text: string, lang: Language) => {
      speakAndAnimate(text, lang, 'reading', false);
    },
    isMessageBookmarked,
    onToggleMessageBookmark: toggleMessageBookmark,
    isReminderBookmarked,
    onToggleReminderBookmark: toggleReminderBookmark,
    treasuryCount: visibleTreasuryCount,
    onOpenTreasury: () => setTreasuryOpen(true),
    hardwareConnected: anyHardwareConnected,
    hardwarePort: activeHardwareLabel,
    onOpenSettings: () => setSettingsOpen(true),
  };

  return (
    <div className="vibey-bg min-h-[100dvh] w-full text-[#4b2e1b]">
      <MobileInterface {...sharedProps} />
      <LaptopInterface {...sharedProps} />
      <StudyLibrary language={language} onSpeak={(text, lang) => speakAndAnimate(text, lang, 'reading', false)} />
      <span className="fixed bottom-1 right-5 z-30 text-[11px] font-medium text-[#7b583f]/80 pointer-events-none select-none">
        Developed by Mr. Ajmi, Sr. Fizan, Shamsudheen, Sinan P
      </span>
      <TreasuryDrawer
        open={treasuryOpen}
        onClose={() => setTreasuryOpen(false)}
        items={treasuryItems}
        language={language}
        onListen={handleListenTreasuryItem}
        onRemove={handleRemoveTreasuryItem}
        onChangeCategory={handleChangeTreasuryCategory}
        onReciteDua={handleReciteComprehensiveDua}
        onBookmarkDua={handleToggleBookmarkDua}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        serialStatus={serialStatus}
        onSerialStatusChange={setSerialStatus}
        wirelessDevice={wirelessDevice}
        wirelessConnected={wirelessConnected}
        onRefreshWireless={() =>
          void fetchHardwareState()
            .then((snap) => setWirelessDevice(snap.device))
            .catch(() => {})
        }
      />
    </div>
  );
}
