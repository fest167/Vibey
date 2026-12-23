export type Language = 'en' | 'ml';

export type VibeyMood =
  | 'main'
  | 'standing'
  | 'listening'
  | 'happy'
  | 'surprised'
  | 'wink'
  | 'sad'
  | 'smile'
  | 'reading'
  | 'cozy'
  | 'sleeping';

export type VibeyState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'talking'
  | 'happy'
  | 'poked'
  | 'sleepy';

export interface ChatMessage {
  id: string;
  role: 'user' | 'vibey';
  text: string;
  language: Language;
  mood?: VibeyMood;
  audioUrl?: string;
  timestamp: number;
}

export interface DailyReminder {
  date: string;
  language: Language;
  title: string;
  reminder: string;
  arabicOrPhrase: string;
  topic: 'dua' | 'kindness' | 'gratitude';
}

export type TreasuryCategory = 'dua' | 'story' | 'reminder';

export interface TreasuryItem {
  id: string;
  sourceId: string;
  category: TreasuryCategory;
  title: string;
  content: string;
  arabicOrPhrase?: string;
  language: Language;
  audioUrl?: string;
  savedAt: number;
}

export type SiteThemePreset =
  | 'warm_amber'
  | 'emerald_noor'
  | 'madinah_sand'
  | 'crescent_night'
  | 'rose_pearl'
  | 'custom';

export type SiteFontStyle = 'nunito' | 'modern' | 'classic';
export type SiteCardRadius = 'soft' | 'pill' | 'crisp';
export type SiteAvatarStyle = '3d' | 'illustrated';

export interface SiteThemeColors {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  headerBg: string;
  surfaceBg: string;
  borderColor: string;
  textPrimary: string;
  textSecondary: string;
  accentPrimary: string;
  accentText: string;
}

export interface SiteDesignConfig {
  themePreset: SiteThemePreset;
  colors: SiteThemeColors;
  fontStyle: SiteFontStyle;
  cardRadius: SiteCardRadius;
  avatarStyle: SiteAvatarStyle;
  showHeroBadge: boolean;
  showDailyReminder: boolean;
  showFooterCredit: boolean;
}

export type AppPage = 'home' | 'game' | 'dew' | 'values';

export type WorldId =
  | 'digital'
  | 'humanity'
  | 'lifestyle'
  | 'knowledge'
  | 'relationship';

export interface UserGameProgress {
  date: string;
  completedScenes: string[];
  points: number;
  xp?: number;
  level?: number;
  unlockedWorlds?: WorldId[];
  completedMissions?: string[];
  badges?: string[];
  dailyMissionDate?: string;
  dailyMissionDone?: boolean;
}

export type UserValueChecks = Record<string, string[]>;

export interface DewPdfItem {
  id: string;
  title: string;
  language: string;
  summary: string;
  content: string;
}

export interface AuthUserSession {
  role: 'client' | 'admin';
  name: string;
  username?: string;
  pin?: string;
  adminId?: string;
  adminPassword?: string;
}

export interface SiteSuggestionChip {
  label: string;
  prompt: string;
}

export interface SiteLocalizedTexts {
  brandName: string;
  subtitle: string;
  heroBadge: string;
  welcomeGreeting: string;
  typePlaceholder: string;
  dailyReminderTitle: string;
  treasuryTitle: string;
  treasurySubtitle: string;
  emptyHistory: string;
  footerCredit: string;
  suggestionChips: SiteSuggestionChip[];
}

export interface SiteAssistantConfig {
  customPersonaNote: string;
}

export interface HeartPdfDocument {
  id: string;
  title: string;
  fileName: string;
  language: string;
  summary: string;
  extractedText: string;
  enabled: boolean;
  pageCount?: number;
  uploadedAt: number;
}

export interface DailyValueTask {
  id: string;
  points: number;
  titleEn: string;
  titleMl: string;
  descEn: string;
  descMl: string;
}

export type CustomDewCategory = 'dua' | 'zikr' | 'story' | 'heart';

export interface CustomDewItem {
  id: string;
  category: CustomDewCategory;
  badge?: string;
  titleEn: string;
  titleMl: string;
  arabic?: string;
  transliteration?: string;
  bodyEn: string;
  bodyMl: string;
  reference?: string;
  createdAt: number;
}

export interface SiteConfig {
  texts: Record<Language, SiteLocalizedTexts>;
  design: SiteDesignConfig;
  assistant: SiteAssistantConfig;
  valueTasks: DailyValueTask[];
  customDewItems: CustomDewItem[];
  dewHiddenIds: string[];
  updatedAt: number;
}
