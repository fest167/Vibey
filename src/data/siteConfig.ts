import { SUGGESTION_CHIPS, UI_COPY } from '../constants.ts';
import { DEFAULT_VALUE_TASKS } from './valueTasks.ts';
import type {
  CustomDewCategory,
  CustomDewItem,
  DailyValueTask,
  Language,
  SiteAvatarStyle,
  SiteCardRadius,
  SiteConfig,
  SiteFontStyle,
  SiteLocalizedTexts,
  SiteSuggestionChip,
  SiteThemeColors,
  SiteThemePreset,
} from '../types.ts';

export const SITE_THEME_PRESETS: Record<
  Exclude<SiteThemePreset, 'custom'>,
  { name: string; description: string; colors: SiteThemeColors }
> = {
  warm_amber: {
    name: 'Warm Amber',
    description: 'Cozy cream & golden honey glow',
    colors: {
      bgStart: '#fff9f2',
      bgMid: '#ffe9d5',
      bgEnd: '#f5d8be',
      headerBg: '#ffffff',
      surfaceBg: '#ffffff',
      borderColor: '#edd4bc',
      textPrimary: '#4b2e1b',
      textSecondary: '#7c553b',
      accentPrimary: '#f59e0b',
      accentText: '#4b2e1b',
    },
  },
  emerald_noor: {
    name: 'Emerald Noor',
    description: 'Serene Islamic emerald & warm ivory',
    colors: {
      bgStart: '#f4fbf7',
      bgMid: '#e2f4ea',
      bgEnd: '#cbe8d8',
      headerBg: '#ffffff',
      surfaceBg: '#ffffff',
      borderColor: '#b7dec8',
      textPrimary: '#133c29',
      textSecondary: '#2d6a4f',
      accentPrimary: '#10b981',
      accentText: '#ffffff',
    },
  },
  madinah_sand: {
    name: 'Madinah Sand',
    description: 'Sunlit sandstone & sage olive',
    colors: {
      bgStart: '#fdfaf3',
      bgMid: '#f4ebd9',
      bgEnd: '#e6d8be',
      headerBg: '#fffdf8',
      surfaceBg: '#fffdf8',
      borderColor: '#dfd0b4',
      textPrimary: '#3f3422',
      textSecondary: '#6d5c43',
      accentPrimary: '#b48a3e',
      accentText: '#ffffff',
    },
  },
  crescent_night: {
    name: 'Crescent Night',
    description: 'Deep twilight indigo & crescent gold',
    colors: {
      bgStart: '#0f172a',
      bgMid: '#13213c',
      bgEnd: '#1a2f4b',
      headerBg: '#16243d',
      surfaceBg: '#182945',
      borderColor: '#2d456b',
      textPrimary: '#f8fafc',
      textSecondary: '#cbd5e1',
      accentPrimary: '#fbbf24',
      accentText: '#1e1b18',
    },
  },
  rose_pearl: {
    name: 'Rose Pearl',
    description: 'Soft rose cream & warm blush',
    colors: {
      bgStart: '#fff8fa',
      bgMid: '#fceaf0',
      bgEnd: '#f5d6e2',
      headerBg: '#ffffff',
      surfaceBg: '#ffffff',
      borderColor: '#efc8d6',
      textPrimary: '#4d2335',
      textSecondary: '#844b62',
      accentPrimary: '#ec4899',
      accentText: '#ffffff',
    },
  },
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  texts: {
    en: {
      brandName: 'Vibey',
      subtitle: 'VIBE IN VALUES · Islamic AI',
      heroBadge: '✨ VIBEY AI · VIBE IN VALUES',
      welcomeGreeting: UI_COPY.en.welcomeGreeting,
      typePlaceholder: UI_COPY.en.typePlaceholder,
      dailyReminderTitle: UI_COPY.en.dailyReminderTitle,
      treasuryTitle: 'Heart',
      treasurySubtitle: 'Admin knowledge Heart — PDFs, duas & bookmarks',
      emptyHistory: UI_COPY.en.emptyHistory,
      footerCredit: 'Designed by Mr AJMI, FIZZ!, SHAAMS, SINAN',
      suggestionChips: SUGGESTION_CHIPS.en.map((c) => ({ ...c })),
    },
    ml: {
      brandName: 'വൈബി',
      subtitle: 'VIBE IN VALUES · ഇസ്ലാമിക എ.ഐ.',
      heroBadge: '✨ വൈബി എ.ഐ. · VIBE IN VALUES',
      welcomeGreeting: UI_COPY.ml.welcomeGreeting,
      typePlaceholder: UI_COPY.ml.typePlaceholder,
      dailyReminderTitle: UI_COPY.ml.dailyReminderTitle,
      treasuryTitle: 'Heart',
      treasurySubtitle: 'അഡ്മിൻ നോളജ് ഹാർട്ട് — PDF-കളും ദുആകളും കഥകളും',
      emptyHistory: UI_COPY.ml.emptyHistory,
      footerCredit: 'Designed by Mr AJMI, FIZZ!, SHAAMS, SINAN',
      suggestionChips: SUGGESTION_CHIPS.ml.map((c) => ({ ...c })),
    },
  },
  design: {
    themePreset: 'warm_amber',
    colors: { ...SITE_THEME_PRESETS.warm_amber.colors },
    fontStyle: 'nunito',
    cardRadius: 'soft',
    avatarStyle: '3d',
    showHeroBadge: true,
    showDailyReminder: true,
    showFooterCredit: true,
  },
  assistant: {
    customPersonaNote: 'by PMSA WAFY COLLEGE KATTILANGADI',
  },
  valueTasks: DEFAULT_VALUE_TASKS.map((t) => ({ ...t })),
  customDewItems: [],
  dewHiddenIds: [],
  updatedAt: 0,
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function cleanHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim()) ? value.trim() : fallback;
}

function cleanText(value: unknown, fallback: string, maxLen = 400): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function cleanChips(raw: unknown, fallback: SiteSuggestionChip[]): SiteSuggestionChip[] {
  if (!Array.isArray(raw)) return fallback.map((c) => ({ ...c }));
  const cleaned = raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 60) : '';
      const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim().slice(0, 240) : '';
      if (!label || !prompt) return null;
      return { label, prompt };
    })
    .filter((item): item is SiteSuggestionChip => item !== null)
    .slice(0, 8);
  return cleaned.length > 0 ? cleaned : fallback.map((c) => ({ ...c }));
}

function mergeLocalizedTexts(
  raw: unknown,
  fallback: SiteLocalizedTexts
): SiteLocalizedTexts {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    brandName: cleanText(src.brandName, fallback.brandName, 50),
    subtitle: cleanText(src.subtitle, fallback.subtitle, 100),
    heroBadge: cleanText(src.heroBadge, fallback.heroBadge, 80),
    welcomeGreeting: cleanText(src.welcomeGreeting, fallback.welcomeGreeting, 260),
    typePlaceholder: cleanText(src.typePlaceholder, fallback.typePlaceholder, 120),
    dailyReminderTitle: cleanText(src.dailyReminderTitle, fallback.dailyReminderTitle, 80),
    treasuryTitle: cleanText(src.treasuryTitle, fallback.treasuryTitle, 60),
    treasurySubtitle: cleanText(src.treasurySubtitle, fallback.treasurySubtitle, 140),
    emptyHistory: cleanText(src.emptyHistory, fallback.emptyHistory, 220),
    footerCredit: typeof src.footerCredit === 'string' ? src.footerCredit.trim().slice(0, 140) : fallback.footerCredit,
    suggestionChips: cleanChips(src.suggestionChips, fallback.suggestionChips),
  };
}

const VALID_PRESETS = new Set<SiteThemePreset>([
  'warm_amber',
  'emerald_noor',
  'madinah_sand',
  'crescent_night',
  'rose_pearl',
  'custom',
]);
const VALID_FONTS = new Set<SiteFontStyle>(['nunito', 'modern', 'classic']);
const VALID_RADII = new Set<SiteCardRadius>(['soft', 'pill', 'crisp']);
const VALID_AVATARS = new Set<SiteAvatarStyle>(['3d', 'illustrated']);
const VALID_DEW_CATEGORIES = new Set<CustomDewCategory>(['dua', 'zikr', 'story', 'heart']);

function cleanValueTasks(raw: unknown): DailyValueTask[] {
  if (!Array.isArray(raw)) return DEFAULT_VALUE_TASKS.map((t) => ({ ...t }));
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : '';
      const titleEn = typeof obj.titleEn === 'string' ? obj.titleEn.trim().slice(0, 120) : '';
      const titleMl = typeof obj.titleMl === 'string' ? obj.titleMl.trim().slice(0, 120) : '';
      if (!id || (!titleEn && !titleMl)) return null;
      const rawPts = Number(obj.points);
      const points = Number.isFinite(rawPts) ? Math.min(100, Math.max(1, Math.round(rawPts))) : 10;
      const descEn = typeof obj.descEn === 'string' ? obj.descEn.trim().slice(0, 240) : '';
      const descMl = typeof obj.descMl === 'string' ? obj.descMl.trim().slice(0, 240) : '';
      return {
        id,
        points,
        titleEn: titleEn || titleMl,
        titleMl: titleMl || titleEn,
        descEn: descEn || descMl,
        descMl: descMl || descEn,
      };
    })
    .filter((item): item is DailyValueTask => item !== null)
    .slice(0, 60);
}

function cleanCustomDewItems(raw: unknown): CustomDewItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): CustomDewItem | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 80) : '';
      const titleEn = typeof obj.titleEn === 'string' ? obj.titleEn.trim().slice(0, 140) : '';
      const titleMl = typeof obj.titleMl === 'string' ? obj.titleMl.trim().slice(0, 140) : '';
      const bodyEn = typeof obj.bodyEn === 'string' ? obj.bodyEn.trim().slice(0, 3000) : '';
      const bodyMl = typeof obj.bodyMl === 'string' ? obj.bodyMl.trim().slice(0, 3000) : '';
      if (!id || (!titleEn && !titleMl) || (!bodyEn && !bodyMl)) return null;
      const category: CustomDewCategory = VALID_DEW_CATEGORIES.has(obj.category as CustomDewCategory)
        ? (obj.category as CustomDewCategory)
        : 'dua';
      return {
        id,
        category,
        badge: typeof obj.badge === 'string' && obj.badge.trim() ? obj.badge.trim().slice(0, 50) : undefined,
        titleEn: titleEn || titleMl,
        titleMl: titleMl || titleEn,
        arabic: typeof obj.arabic === 'string' && obj.arabic.trim() ? obj.arabic.trim().slice(0, 1000) : undefined,
        transliteration:
          typeof obj.transliteration === 'string' && obj.transliteration.trim()
            ? obj.transliteration.trim().slice(0, 1000)
            : undefined,
        bodyEn: bodyEn || bodyMl,
        bodyMl: bodyMl || bodyEn,
        reference:
          typeof obj.reference === 'string' && obj.reference.trim()
            ? obj.reference.trim().slice(0, 140)
            : undefined,
        createdAt:
          typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
            ? obj.createdAt
            : Date.now(),
      };
    })
    .filter((item): item is CustomDewItem => item !== null)
    .slice(0, 120);
}

function cleanDewHiddenIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      seen.add(item.trim().slice(0, 100));
    }
  }
  return Array.from(seen).slice(0, 200);
}

export function mergeSiteConfig(raw: unknown): SiteConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawTexts = src.texts && typeof src.texts === 'object' ? (src.texts as Record<string, unknown>) : {};
  const rawDesign = src.design && typeof src.design === 'object' ? (src.design as Record<string, unknown>) : {};
  const rawColors =
    rawDesign.colors && typeof rawDesign.colors === 'object'
      ? (rawDesign.colors as Record<string, unknown>)
      : {};
  const rawAssistant =
    src.assistant && typeof src.assistant === 'object'
      ? (src.assistant as Record<string, unknown>)
      : {};

  const themePreset: SiteThemePreset = VALID_PRESETS.has(rawDesign.themePreset as SiteThemePreset)
    ? (rawDesign.themePreset as SiteThemePreset)
    : DEFAULT_SITE_CONFIG.design.themePreset;

  const baseColors =
    themePreset !== 'custom'
      ? SITE_THEME_PRESETS[themePreset].colors
      : DEFAULT_SITE_CONFIG.design.colors;

  const colors: SiteThemeColors = {
    bgStart: cleanHex(rawColors.bgStart, baseColors.bgStart),
    bgMid: cleanHex(rawColors.bgMid, baseColors.bgMid),
    bgEnd: cleanHex(rawColors.bgEnd, baseColors.bgEnd),
    headerBg: cleanHex(rawColors.headerBg, baseColors.headerBg),
    surfaceBg: cleanHex(rawColors.surfaceBg, baseColors.surfaceBg),
    borderColor: cleanHex(rawColors.borderColor, baseColors.borderColor),
    textPrimary: cleanHex(rawColors.textPrimary, baseColors.textPrimary),
    textSecondary: cleanHex(rawColors.textSecondary, baseColors.textSecondary),
    accentPrimary: cleanHex(rawColors.accentPrimary, baseColors.accentPrimary),
    accentText: cleanHex(rawColors.accentText, baseColors.accentText),
  };

  return {
    texts: {
      en: mergeLocalizedTexts(rawTexts.en, DEFAULT_SITE_CONFIG.texts.en),
      ml: mergeLocalizedTexts(rawTexts.ml, DEFAULT_SITE_CONFIG.texts.ml),
    } as Record<Language, SiteLocalizedTexts>,
    design: {
      themePreset,
      colors,
      fontStyle: VALID_FONTS.has(rawDesign.fontStyle as SiteFontStyle)
        ? (rawDesign.fontStyle as SiteFontStyle)
        : DEFAULT_SITE_CONFIG.design.fontStyle,
      cardRadius: VALID_RADII.has(rawDesign.cardRadius as SiteCardRadius)
        ? (rawDesign.cardRadius as SiteCardRadius)
        : DEFAULT_SITE_CONFIG.design.cardRadius,
      avatarStyle: VALID_AVATARS.has(rawDesign.avatarStyle as SiteAvatarStyle)
        ? (rawDesign.avatarStyle as SiteAvatarStyle)
        : DEFAULT_SITE_CONFIG.design.avatarStyle,
      showHeroBadge:
        typeof rawDesign.showHeroBadge === 'boolean'
          ? rawDesign.showHeroBadge
          : DEFAULT_SITE_CONFIG.design.showHeroBadge,
      showDailyReminder:
        typeof rawDesign.showDailyReminder === 'boolean'
          ? rawDesign.showDailyReminder
          : DEFAULT_SITE_CONFIG.design.showDailyReminder,
      showFooterCredit:
        typeof rawDesign.showFooterCredit === 'boolean'
          ? rawDesign.showFooterCredit
          : DEFAULT_SITE_CONFIG.design.showFooterCredit,
    },
    assistant: {
      customPersonaNote:
        typeof rawAssistant.customPersonaNote === 'string'
          ? rawAssistant.customPersonaNote.trim().slice(0, 600)
          : '',
    },
    valueTasks: cleanValueTasks(src.valueTasks),
    customDewItems: cleanCustomDewItems(src.customDewItems),
    dewHiddenIds: cleanDewHiddenIds(src.dewHiddenIds),
    updatedAt:
      typeof src.updatedAt === 'number' && Number.isFinite(src.updatedAt)
        ? src.updatedAt
        : Date.now(),
  };
}
