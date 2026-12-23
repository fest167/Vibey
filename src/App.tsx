import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Droplets,
  Gamepad2,
  Heart,
  Home,
  Lock,
  LogOut,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppPage,
  AuthUserSession,
  ChatMessage,
  CustomDewItem,
  DailyReminder,
  DailyValueTask,
  DewPdfItem,
  Language,
  SiteConfig,
  TreasuryCategory,
  TreasuryItem,
  UserGameProgress,
  UserValueChecks,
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
import type { ComprehensiveDua } from './data/comprehensiveDuas';
import { MobileInterface } from './components/MobileInterface';
import { LaptopInterface } from './components/LaptopInterface';
import { VibeyUniversePage } from './universe/VibeyUniversePage';
import { DewLibraryPage } from './components/DewLibraryPage';
import { ValueCheckPage, computeTodayKey, computeValuePoints } from './components/ValueCheckPage';
import { SettingsModal } from './components/SettingsModal';
import { TreasuryDrawer } from './components/TreasuryDrawer';
import { AuthScreen, type SyncedUserPayload } from './components/AuthScreen';
import { getLocalPresetAnswer } from './utils/localPresetAnswers';
import { buildVibeyTreasuryItems } from './data/vibeyKnowledge';
import { DEFAULT_SITE_CONFIG, mergeSiteConfig } from './data/siteConfig';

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
const SITE_CONFIG_STORAGE_KEY = 'vibey_site_config_v1';
const AUTH_SESSION_STORAGE_KEY = 'vibey_auth_session_v1';
const USER_BUNDLE_PREFIX = 'vibey_user_bundle_v1_';

function defaultValueChecks(): UserValueChecks {
  return {
    [computeTodayKey()]: [],
  };
}

function defaultGameProgress(): UserGameProgress {
  return {
    date: computeTodayKey(),
    completedScenes: [],
    points: 0,
  };
}

function detectInputLanguageClient(text: string, fallback: Language = 'en'): Language {
  if (
    /\b(in\s+english|speak\s+(?:in\s+)?english|reply\s+in\s+english|tell\s+(?:me\s+)?in\s+english)\b|ഇംഗ്ലീഷിൽ\s*(?:പറയൂ|പറയാമോ|പറ|എഴുതൂ)/i.test(
      text
    )
  ) {
    return 'en';
  }
  if (
    /\b(in\s+malayalam|speak\s+(?:in\s+)?malayalam|reply\s+in\s+malayalam|malayalathil)\b|മലയാളത്തിൽ\s*(?:പറയൂ|പറയാമോ|പറ|എഴുതൂ)/i.test(
      text
    )
  ) {
    return 'ml';
  }
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (
    /\b(entha|enthaan|enthu|ethra|enthokke|eppo|evide|engane|aanu|aano|alle|ille|njan|ningal|ningalkk|ningalude|namaskaram|sukham|sugham|sughamano|sukhamano|shari|venam|venda|parayoo|parayamo|parayumo|paranjutharamo|padippikkamo|chothikkan|katha|oru|nalla|innathe|urakkam|prarthana|malayalam|malayalathil|vaibi|chetta|chechi|ikka|umon|mol|nanni|arivu)\b/i.test(
      text
    )
  ) {
    return 'ml';
  }
  if (/[a-zA-Z]{2,}/.test(text)) return 'en';
  return fallback;
}

function normalizeUserStorageKey(username?: string): string {
  const clean = (username || 'guest')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);
  return `${USER_BUNDLE_PREFIX}${clean || 'guest'}`;
}

interface StoredUserBundle {
  messages: ChatMessage[];
  valueChecks: UserValueChecks;
  gameProgress: UserGameProgress;
}

function loadLocalUserBundle(username?: string): StoredUserBundle {
  try {
    const raw = localStorage.getItem(normalizeUserStorageKey(username));
    if (!raw) {
      return {
        messages: [],
        valueChecks: defaultValueChecks(),
        gameProgress: defaultGameProgress(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredUserBundle>;
    const msgs = Array.isArray(parsed.messages)
      ? parsed.messages
          .filter(
            (m): m is ChatMessage =>
              Boolean(m) &&
              typeof m === 'object' &&
              typeof (m as ChatMessage).id === 'string' &&
              ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'vibey') &&
              typeof (m as ChatMessage).text === 'string' &&
              ((m as ChatMessage).language === 'en' || (m as ChatMessage).language === 'ml')
          )
          .slice(-200)
      : [];

    const today = computeTodayKey();
    const rawVc = parsed.valueChecks;
    const valueChecks: UserValueChecks =
      rawVc && typeof rawVc === 'object' && !Array.isArray(rawVc)
        ? Object.fromEntries(
            Object.entries(rawVc).filter(([, v]) => Array.isArray(v))
          )
        : defaultValueChecks();

    const rawGp = parsed.gameProgress;
    const gameProgress: UserGameProgress =
      rawGp && typeof rawGp === 'object'
        ? {
            date: typeof rawGp.date === 'string' ? rawGp.date : today,
            completedScenes: Array.isArray(rawGp.completedScenes)
              ? rawGp.completedScenes
              : [],
            points: typeof rawGp.points === 'number' ? rawGp.points : 0,
            xp: typeof rawGp.xp === 'number' ? rawGp.xp : undefined,
            level: typeof rawGp.level === 'number' ? rawGp.level : undefined,
            unlockedWorlds: Array.isArray(rawGp.unlockedWorlds) ? rawGp.unlockedWorlds : undefined,
            completedMissions: Array.isArray(rawGp.completedMissions)
              ? rawGp.completedMissions
              : undefined,
            badges: Array.isArray(rawGp.badges) ? rawGp.badges : undefined,
            dailyMissionDate:
              typeof rawGp.dailyMissionDate === 'string' ? rawGp.dailyMissionDate : undefined,
            dailyMissionDone:
              typeof rawGp.dailyMissionDone === 'boolean' ? rawGp.dailyMissionDone : undefined,
          }
        : defaultGameProgress();

    return { messages: msgs, valueChecks, gameProgress };
  } catch {
    return {
      messages: [],
      valueChecks: defaultValueChecks(),
      gameProgress: defaultGameProgress(),
    };
  }
}

function applySiteDesignTokens(config: SiteConfig, lang: Language): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { colors, fontStyle, cardRadius } = config.design;
  root.style.setProperty('--vibey-bg-start', colors.bgStart);
  root.style.setProperty('--vibey-bg-mid', colors.bgMid);
  root.style.setProperty('--vibey-bg-end', colors.bgEnd);
  root.style.setProperty('--vibey-header-bg', colors.headerBg);
  root.style.setProperty('--vibey-surface-bg', colors.surfaceBg);
  root.style.setProperty('--vibey-border', colors.borderColor);
  root.style.setProperty('--vibey-text-primary', colors.textPrimary);
  root.style.setProperty('--vibey-text-secondary', colors.textSecondary);
  root.style.setProperty('--vibey-accent', colors.accentPrimary);
  root.style.setProperty('--vibey-accent-text', colors.accentText);

  const fontMap: Record<SiteConfig['design']['fontStyle'], string> = {
    nunito: '"Nunito", "Noto Sans Malayalam", system-ui, sans-serif',
    modern: '"Plus Jakarta Sans", "Noto Sans Malayalam", system-ui, sans-serif',
    classic: '"Amiri", "Noto Sans Malayalam", Georgia, serif',
  };
  root.style.setProperty('--font-sans', fontMap[fontStyle] || fontMap.nunito);

  const radiusMap: Record<SiteConfig['design']['cardRadius'], string> = {
    soft: '1.5rem',
    pill: '2rem',
    crisp: '0.875rem',
  };
  root.style.setProperty('--vibey-radius', radiusMap[cardRadius] || radiusMap.soft);

  const t = config.texts[lang];
  if (t.brandName) {
    document.title = t.subtitle ? `${t.brandName} — ${t.subtitle}` : t.brandName;
  }
}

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
  const [activePage, setActivePage] = useState<AppPage>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/universe' ? 'game' : 'home'
  );
  const [isMuted, setIsMuted] = useState(false);

  const selectPage = useCallback((nextPage: AppPage) => {
    setActivePage(nextPage);
    if (typeof window !== 'undefined') {
      const targetPath = nextPage === 'game' ? '/universe' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setActivePage(window.location.pathname === '/universe' ? 'game' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  const [authSession, setAuthSession] = useState<AuthUserSession | null>(() => {
    try {
      const saved = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as AuthUserSession;
    } catch {
      // Ignore storage error
    }
    return null;
  });

  const initialBundle = loadLocalUserBundle(authSession?.username);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    authSession?.role === 'client' ? initialBundle.messages : []
  );
  const [valueChecks, setValueChecks] = useState<UserValueChecks>(
    () => initialBundle.valueChecks
  );
  const [gameProgress, setGameProgress] = useState<UserGameProgress>(
    () => initialBundle.gameProgress
  );
  const [dewPdfItems, setDewPdfItems] = useState<DewPdfItem[]>([]);
  const [inputValue, setInputValue] = useState('');

  const [dailyReminder, setDailyReminder] = useState<DailyReminder | null>(null);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);

  const [treasuryOpen, setTreasuryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [persistentStoreConfigured, setPersistentStoreConfigured] = useState(true);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    try {
      const saved = localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
      if (saved) return mergeSiteConfig(JSON.parse(saved));
    } catch {
      // Ignore storage error
    }
    return DEFAULT_SITE_CONFIG;
  });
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
    window.addEventListener('click', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      const onVoicesChanged = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
      return () => {
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('click', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      };
    }
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('click', onFirstGesture);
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
    },
    [isMuted, resetSleepTimer]
  );

  const sendMessage = useCallback(
    async (overrideText?: string, overrideLang?: Language) => {
      const raw = (overrideText ?? inputValue).trim();
      if (!raw) return;

      unlockAudioPlayback();
      resetSleepTimer();
      speechCleanupRef.current?.();
      cancelSpeech();

      if (!overrideText) {
        setInputValue('');
      }

      const effectiveLang: Language =
        overrideLang || detectInputLanguageClient(raw, languageRef.current);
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
      const chatTimeoutId = window.setTimeout(() => chatController.abort(), 16000);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: chatController.signal,
          body: JSON.stringify({
            message: raw,
            language: overrideLang ? effectiveLang : 'auto',
            fallbackLanguage: languageRef.current,
            history: messages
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
        const replyLang: Language =
          data.detectedLanguage === 'ml'
            ? 'ml'
            : data.detectedLanguage === 'en'
              ? 'en'
              : effectiveLang;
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
    [inputValue, messages, resetSleepTimer, speakAndAnimate]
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
              language: 'auto',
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

    if (isAudioRecordingSupported()) {
      await startMediaRecorderCapture();
      return;
    }

    if (isSpeechRecognitionSupported()) {
      startSpeechRecognitionFallback();
    }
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
        setBubbleText(siteConfig.texts[nextLang].welcomeGreeting);
        setActiveSpeechLang(nextLang);
      }
    },
    [vibeyState, resetSleepTimer, siteConfig]
  );

  const handleClearChat = useCallback(() => {
    speechCleanupRef.current?.();
    cancelSpeech();
    setMessages([]);
    setActiveMessageId(null);
    setMissingMlVoiceNote(false);
    setVibeyState('idle');
    setMood('main');
    setBubbleText(siteConfig.texts[language].welcomeGreeting);
    setActiveSpeechLang(language);
  }, [language, siteConfig]);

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
    unlockAudioPlayback();
    resetSleepTimer();
    const lines = CUTE_VOICE_LINES[language];
    const picked = lines[cuteVoiceIndexRef.current % lines.length];
    cuteVoiceIndexRef.current += 1;

    playSoftChime('giggle', isMuted);
    setBubbleText(picked.text);
    setActiveMessageId(null);
    speakAndAnimate(picked.text, language, picked.mood, true);
  }, [language, isMuted, resetSleepTimer, speakAndAnimate]);

  // Apply design tokens whenever siteConfig or language changes
  useEffect(() => {
    applySiteDesignTokens(siteConfig, language);
  }, [siteConfig, language]);

  // Load and subscribe in real time to Admin-published design & text edits
  useEffect(() => {
    let active = true;
    const applyIncomingConfig = (rawCfg: unknown, persistent?: boolean) => {
      if (!active || !rawCfg) return;
      const merged = mergeSiteConfig(rawCfg);
      setSiteConfig((prev) => {
        if (prev.updatedAt > 0 && merged.updatedAt < prev.updatedAt) {
          return prev;
        }
        if (prev.updatedAt === merged.updatedAt && prev.updatedAt !== 0) {
          return prev;
        }
        try {
          localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage error
        }
        setBubbleText((curr) =>
          curr === prev.texts[languageRef.current].welcomeGreeting ||
          curr === UI_COPY.en.welcomeGreeting ||
          curr === UI_COPY.ml.welcomeGreeting
            ? merged.texts[languageRef.current].welcomeGreeting
            : curr
        );
        return merged;
      });
      if (typeof persistent === 'boolean') {
        setPersistentStoreConfigured(persistent);
      }
    };

    fetch('/api/site-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { config?: unknown; persistentStoreConfigured?: boolean } | null) => {
        if (data?.config) {
          applyIncomingConfig(data.config, data.persistentStoreConfigured);
        }
      })
      .catch(() => {});

    let sse: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        sse = new EventSource('/api/site-config/stream');
        sse.addEventListener('site_config', (ev: MessageEvent) => {
          try {
            const parsed = JSON.parse(String(ev.data)) as {
              config?: unknown;
              persistentStoreConfigured?: boolean;
            };
            if (parsed.config) {
              applyIncomingConfig(parsed.config, parsed.persistentStoreConfigured);
            }
          } catch {
            // Ignore malformed SSE payload
          }
        });
      } catch {
        // Fallback polling below handles sync cleanly
      }
    }

    const pollTimer = window.setInterval(() => {
      fetch(`/api/site-config?since=${siteConfig.updatedAt}`)
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            data: {
              changed?: boolean;
              config?: unknown;
              persistentStoreConfigured?: boolean;
            } | null
          ) => {
            if (data?.changed && data.config) {
              applyIncomingConfig(data.config, data.persistentStoreConfigured);
            }
          }
        )
        .catch(() => {});
    }, 2500);

    return () => {
      active = false;
      sse?.close();
      window.clearInterval(pollTimer);
    };
  }, [siteConfig.updatedAt]);

  // Fetch public Dew Library Heart PDF notes
  const loadDewPdfLibrary = useCallback(() => {
    fetch('/api/dew-library')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { pdfItems?: DewPdfItem[] } | null) => {
        if (Array.isArray(data?.pdfItems)) {
          setDewPdfItems(data.pdfItems);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadDewPdfLibrary();
  }, [loadDewPdfLibrary]);

  // Save per-username bundle locally + debounce sync to server when signed in as unique user
  useEffect(() => {
    if (!authSession || authSession.role !== 'client') return;
    const bundle: StoredUserBundle = {
      messages: messages.slice(-200),
      valueChecks,
      gameProgress,
    };
    try {
      localStorage.setItem(
        normalizeUserStorageKey(authSession.username),
        JSON.stringify(bundle)
      );
    } catch {
      // Ignore storage quota errors
    }

    if (!authSession.username || !authSession.pin) return;
    const timer = window.setTimeout(() => {
      fetch('/api/user-data/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: authSession.username,
          pin: authSession.pin,
          messages: bundle.messages,
          valueChecks: bundle.valueChecks,
          gameProgress: bundle.gameProgress,
        }),
      }).catch(() => {});
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [messages, valueChecks, gameProgress, authSession]);

  const handleToggleValueTask = useCallback((taskId: string) => {
    const today = computeTodayKey();
    setValueChecks((prev) => {
      const baseIds = Array.isArray(prev[today]) ? prev[today] : [];
      const exists = baseIds.includes(taskId);
      const nextIds = exists
        ? baseIds.filter((id) => id !== taskId)
        : [...baseIds, taskId];
      return {
        ...prev,
        [today]: nextIds,
      };
    });
  }, []);

  const handleUpdateGameProgress = useCallback((next: UserGameProgress) => {
    setGameProgress(next);
  }, []);

  const handleAuthenticated = useCallback(
    (session: AuthUserSession, syncedData?: SyncedUserPayload) => {
      if (session.role === 'client') {
        const local = loadLocalUserBundle(session.username);
        const serverMsgs = Array.isArray(syncedData?.messages) ? syncedData.messages : [];
        const mergedMsgs =
          serverMsgs.length >= local.messages.length ? serverMsgs : local.messages;

        const serverVc = syncedData?.valueChecks;
        const mergedVc: UserValueChecks =
          serverVc && typeof serverVc === 'object' && Object.keys(serverVc).length > 0
            ? { ...local.valueChecks, ...serverVc }
            : local.valueChecks;

        const serverGp = syncedData?.gameProgress;
        const mergedGp: UserGameProgress =
          serverGp &&
          (serverGp.points > local.gameProgress.points ||
            serverGp.completedScenes.length > local.gameProgress.completedScenes.length)
            ? serverGp
            : local.gameProgress;

        setMessages(mergedMsgs);
        setValueChecks(mergedVc);
        setGameProgress(mergedGp);
      } else {
        setMessages([]);
        setValueChecks(defaultValueChecks());
        setGameProgress(defaultGameProgress());
      }
      if (typeof window !== 'undefined' && window.location.pathname === '/universe') {
        setActivePage('game');
      } else {
        setActivePage('home');
      }
      setAuthSession(session);
      try {
        sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage error
      }
    },
    []
  );

  const handleSignOut = useCallback(() => {
    speechCleanupRef.current?.();
    cancelSpeech();
    setTreasuryOpen(false);
    setSettingsOpen(false);
    setAuthSession(null);
    try {
      sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleSaveSiteConfig = useCallback(
    async (nextConfig: SiteConfig, creds: { adminId: string; password: string }) => {
      const res = await fetch('/api/site-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: creds.adminId,
          password: creds.password,
          config: nextConfig,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        config?: unknown;
        persistentStoreConfigured?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to save site configuration.');
      }
      const saved = mergeSiteConfig(data.config ?? nextConfig);
      setSiteConfig(saved);
      const persistent =
        typeof data.persistentStoreConfigured === 'boolean'
          ? data.persistentStoreConfigured
          : persistentStoreConfigured;
      setPersistentStoreConfigured(persistent);
      try {
        localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // Ignore storage error
      }
      if (messages.length === 0) {
        setBubbleText(saved.texts[language].welcomeGreeting);
      }
      return { config: saved, persistentStoreConfigured: persistent };
    },
    [language, messages.length, persistentStoreConfigured]
  );

  const handleResetSiteConfig = useCallback(
    async (creds: { adminId: string; password: string }) => {
      const res = await fetch('/api/site-config/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: creds.adminId,
          password: creds.password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        config?: unknown;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to reset site configuration.');
      }
      const resetCfg = mergeSiteConfig(data.config ?? DEFAULT_SITE_CONFIG);
      setSiteConfig(resetCfg);
      try {
        localStorage.removeItem(SITE_CONFIG_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
      if (messages.length === 0) {
        setBubbleText(resetCfg.texts[language].welcomeGreeting);
      }
      return resetCfg;
    },
    [language, messages.length]
  );

  const isAdmin = authSession?.role === 'admin';
  const adminCredentials =
    isAdmin && authSession?.adminId && authSession?.adminPassword
      ? { adminId: authSession.adminId, password: authSession.adminPassword }
      : null;

  const handleAddValueTask = useCallback(
    async (task: Omit<DailyValueTask, 'id'>) => {
      if (!adminCredentials) throw new Error('Admin login required.');
      const newTask: DailyValueTask = {
        ...task,
        id: `val_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      const nextConfig: SiteConfig = {
        ...siteConfig,
        valueTasks: [...siteConfig.valueTasks, newTask],
      };
      await handleSaveSiteConfig(nextConfig, adminCredentials);
    },
    [adminCredentials, handleSaveSiteConfig, siteConfig]
  );

  const handleDeleteValueTask = useCallback(
    async (taskId: string) => {
      if (!adminCredentials) throw new Error('Admin login required.');
      const nextConfig: SiteConfig = {
        ...siteConfig,
        valueTasks: siteConfig.valueTasks.filter((t) => t.id !== taskId),
      };
      await handleSaveSiteConfig(nextConfig, adminCredentials);
    },
    [adminCredentials, handleSaveSiteConfig, siteConfig]
  );

  const handleAddDewItem = useCallback(
    async (item: Omit<CustomDewItem, 'id' | 'createdAt'>) => {
      if (!adminCredentials) throw new Error('Admin login required.');
      const newItem: CustomDewItem = {
        ...item,
        id: `dew_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      const nextConfig: SiteConfig = {
        ...siteConfig,
        customDewItems: [newItem, ...siteConfig.customDewItems],
      };
      await handleSaveSiteConfig(nextConfig, adminCredentials);
    },
    [adminCredentials, handleSaveSiteConfig, siteConfig]
  );

  const handleDeleteDewItem = useCallback(
    async (cardId: string) => {
      if (!adminCredentials) throw new Error('Admin login required.');
      if (cardId.startsWith('heart_')) {
        const pdfId = cardId.slice('heart_'.length);
        const res = await fetch('/api/heart/pdfs/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            adminId: adminCredentials.adminId,
            password: adminCredentials.password,
            id: pdfId,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Failed to delete Heart item.');
        }
        loadDewPdfLibrary();
        return;
      }

      const isCustom = siteConfig.customDewItems.some((c) => c.id === cardId);
      const nextConfig: SiteConfig = isCustom
        ? {
            ...siteConfig,
            customDewItems: siteConfig.customDewItems.filter((c) => c.id !== cardId),
          }
        : {
            ...siteConfig,
            dewHiddenIds: Array.from(new Set([...siteConfig.dewHiddenIds, cardId])),
          };
      await handleSaveSiteConfig(nextConfig, adminCredentials);
    },
    [adminCredentials, handleSaveSiteConfig, loadDewPdfLibrary, siteConfig]
  );

  const visibleMessages = useMemo(() => messages, [messages]);

  const visibleTreasuryCount = useMemo(
    () => treasuryItems.filter((item) => item.language === language).length,
    [treasuryItems, language]
  );

  const todayValuePoints = useMemo(() => {
    const today = computeTodayKey();
    const activeIds = Array.isArray(valueChecks[today]) ? valueChecks[today] : [];
    return computeValuePoints(activeIds, siteConfig.valueTasks);
  }, [valueChecks, siteConfig.valueTasks]);

  if (!authSession) {
    return (
      <AuthScreen
        language={language}
        onChangeLanguage={handleChangeLanguage}
        siteConfig={siteConfig}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const sharedProps = {
    language,
    onChangeLanguage: handleChangeLanguage,
    activePage,
    onSelectPage: selectPage,
    valuePoints: todayValuePoints,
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
    onOpenTreasury: () => {
      if (isAdmin) setTreasuryOpen(true);
    },
    siteConfig,
    onOpenSettings: () => {
      if (isAdmin) setSettingsOpen(true);
    },
    isAdmin,
    userName: authSession.name,
    driveSyncStatus: isAdmin
      ? null
      : language === 'ml'
        ? 'ഫോണിൽ സേവ്'
        : 'Saved on Device',
    onSignOut: handleSignOut,
  };

  return (
    <div
      className="vibey-bg h-[100dvh] w-full overflow-hidden flex flex-col"
      style={{ color: 'var(--vibey-text-primary)' }}
    >
      {activePage === 'home' ? (
        <div className="flex-1 min-h-0 overflow-hidden">
          <MobileInterface {...sharedProps} />
          <LaptopInterface {...sharedProps} />
        </div>
      ) : activePage === 'game' ? (
        <div className="flex-1 min-h-0 overflow-hidden">
          <VibeyUniversePage
            language={language}
            userName={authSession.username || authSession.name}
            isMuted={isMuted}
            gameProgress={gameProgress}
            onUpdateProgress={handleUpdateGameProgress}
            onToggleMute={handleToggleMute}
            onSpeakText={(text, lang, targetMood = 'main', happy = false) =>
              speakAndAnimate(text, lang, targetMood, happy)
            }
            onExitUniverse={() => selectPage('home')}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col gap-2.5 overflow-hidden">
          {/* Persistent Sub-Page Header */}
          <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-1">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-white/90 border border-[#ecd2b7] p-0.5 flex items-center justify-center shadow-xs">
                <img
                  src="/assets/vibey/happy.png"
                  alt={siteConfig.texts[language].brandName}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-lg sm:text-xl font-extrabold tracking-tight">
                {siteConfig.texts[language].brandName}
              </span>
            </div>

            <nav
              aria-label="Vibey Pages"
              className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3] gap-1 overflow-x-auto max-w-full"
            >
              <button
                type="button"
                onClick={() => selectPage('home')}
                className="px-3 py-1.5 text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 text-[#7c553b] hover:text-[#4b2e1b] whitespace-nowrap cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => selectPage('game')}
                className="px-3 py-1.5 text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer text-[#7c553b] hover:text-[#4b2e1b]"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-amber-600" />
                <span>Universe</span>
              </button>
              <button
                type="button"
                onClick={() => selectPage('dew')}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activePage === 'dew'
                    ? 'bg-white text-[#4b2e1b] shadow-sm'
                    : 'text-[#7c553b] hover:text-[#4b2e1b]'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                <span>Dew Library</span>
              </button>
              <button
                type="button"
                onClick={() => selectPage('values')}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activePage === 'values'
                    ? 'bg-white text-[#4b2e1b] shadow-sm'
                    : 'text-[#7c553b] hover:text-[#4b2e1b]'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-emerald-600" />
                <span>Value Check</span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black tabular-nums">
                  {todayValuePoints}
                </span>
              </button>
            </nav>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                role="group"
                aria-label="Language"
                className="flex items-center p-0.5 rounded-full bg-[#f1decb] border border-[#e6ccb3]"
              >
                <button
                  type="button"
                  onClick={() => handleChangeLanguage('en')}
                  className={`px-2 py-1 text-[11px] font-extrabold rounded-full cursor-pointer transition-all ${
                    language === 'en' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeLanguage('ml')}
                  className={`px-2 py-1 text-[11px] font-extrabold rounded-full cursor-pointer transition-all ${
                    language === 'ml' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
                  }`}
                >
                  മലയാളം
                </button>
              </div>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="p-2 rounded-full bg-white/85 border border-[#e6ccb3] text-[#613f29] cursor-pointer"
                    title="Admin Studio"
                  >
                    <Settings className="w-4 h-4 text-amber-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTreasuryOpen(true)}
                    className="px-2.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                    title="Admin Heart"
                  >
                    <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-400" />
                    <Lock className="w-3 h-3 text-rose-400" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label="Toggle voice"
                className="p-2 rounded-full bg-white/80 border border-[#e6ccb3] text-[#6e452b] cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-600" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <span className="hidden sm:inline px-2.5 py-1 rounded-full bg-white/75 border border-[#e6ccb3] text-[11px] font-extrabold text-[#6e452b]">
                @{authSession.username || authSession.name}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="p-2 rounded-full bg-white/80 border border-[#e6ccb3] text-[#6e452b] hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          <main className="flex-1 min-h-0 overflow-hidden">
            {activePage === 'dew' && (
              <DewLibraryPage
                language={language}
                pdfItems={dewPdfItems}
                customItems={siteConfig.customDewItems}
                hiddenIds={siteConfig.dewHiddenIds}
                isAdmin={isAdmin}
                onAddDewItem={handleAddDewItem}
                onDeleteDewItem={handleDeleteDewItem}
                onListen={(text, lang, m) => speakAndAnimate(text, lang, m || 'reading', false)}
                onAskVibey={(prompt) => {
                  if (typeof window !== 'undefined' && window.location.pathname === '/universe') {
        setActivePage('game');
      } else {
        setActivePage('home');
      }
                  void sendMessage(prompt);
                }}
              />
            )}
            {activePage === 'values' && (
              <ValueCheckPage
                language={language}
                userName={authSession.username || authSession.name}
                tasks={siteConfig.valueTasks}
                valueChecks={valueChecks}
                isAdmin={isAdmin}
                onToggleItem={handleToggleValueTask}
                onAddTask={handleAddValueTask}
                onDeleteTask={handleDeleteValueTask}
                onSpeakReview={(text, lang, targetMood = 'main', happy = false) =>
                  speakAndAnimate(text, lang, targetMood, happy)
                }
              />
            )}
          </main>
        </div>
      )}
      {siteConfig.design.showFooterCredit && siteConfig.texts[language].footerCredit && (
        <span
          className="fixed bottom-1 right-5 z-30 text-[11px] font-medium pointer-events-none select-none opacity-80 hidden lg:inline"
          style={{ color: 'var(--vibey-text-secondary)' }}
        >
          {siteConfig.texts[language].footerCredit}
        </span>
      )}
      {isAdmin && (
        <>
          <TreasuryDrawer
            open={treasuryOpen}
            onClose={() => {
              setTreasuryOpen(false);
              loadDewPdfLibrary();
            }}
            items={treasuryItems}
            language={language}
            customTitle={siteConfig.texts[language].treasuryTitle}
            customSubtitle={siteConfig.texts[language].treasurySubtitle}
            adminCredentials={adminCredentials}
            onListen={handleListenTreasuryItem}
            onRemove={handleRemoveTreasuryItem}
            onChangeCategory={handleChangeTreasuryCategory}
            onReciteDua={handleReciteComprehensiveDua}
            onBookmarkDua={handleToggleBookmarkDua}
            onAskAboutPdf={(pdf) => {
              setTreasuryOpen(false);
              void sendMessage(
                language === 'ml'
                  ? `"${pdf.title}" എന്ന ഡോക്യുമെന്റിന്റെ പ്രധാന ആശയം ചുരുക്കി പറയൂ.`
                  : `Please summarize the main points from "${pdf.title}".`
              );
            }}
          />
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            language={language}
            siteConfig={siteConfig}
            persistentStoreConfigured={persistentStoreConfigured}
            adminCredentials={adminCredentials}
            onSaveSiteConfig={handleSaveSiteConfig}
            onResetSiteConfig={handleResetSiteConfig}
            onPreviewConfig={(draft) => applySiteDesignTokens(draft, language)}
          />
        </>
      )}
    </div>
  );
}
