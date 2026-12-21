import type { Language } from '../types';

export type SpeechLanguage = Language | 'ar';

export interface SpeechSegment {
  text: string;
  lang: SpeechLanguage;
}

const ARABIC_RUN_REGEX =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200C\u200D\u0640\s،؛؟۝ۖۗۘۙۚۛۜ]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]|[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF])/g;

const ARABIC_DETECT_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const MALAYALAM_DETECT_REGEX = /[\u0D00-\u0D7F]/;

export function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\uFDFA/g, '') // ﷺ ligature
    .replace(/[*_`~#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Replaces Quranic stop marks with natural TTS pauses while preserving vocalization diacritics (tashkeel)
 * so Arabic neural TTS recites with proper Arabic articulation.
 */
export function normalizeArabicForTts(arabicText: string): string {
  return arabicText
    .replace(/۝/g, '، ')
    .replace(/\u0640/g, '')
    .replace(/[\u06D6-\u06DC\u06DF-\u06ED]/g, '')
    .replace(/\s*([،؛؟])\s*/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes Vibey's name ("വൈബി" in Malayalam, "Vye-bee" in English so it is never pronounced "വിബി"/"Vibby")
 * and formats chapter:verse colons for natural spoken delivery.
 */
export function normalizeMalayalamForTts(text: string): string {
  return text
    .replace(/([\u0D00-\u0D7F][^\S\r\n]*)(?:vibey|vibeey|vye-?bee)/gi, '$1വൈബി')
    .replace(/(?:vibey|vibeey|vye-?bee)([^\S\r\n]*[\u0D00-\u0D7F])/gi, 'വൈബി$1')
    .replace(/വിബി/g, 'വൈബി')
    .replace(/\b(?:vibey|vibeey)\b/gi, 'Vye-bee')
    .replace(/(\d+)\s*:\s*(\d+)/g, (_, a: string, b: string) =>
      /[\u0D00-\u0D7F]/.test(text) ? `${a} അധ്യായം ${b}` : `${a} verse ${b}`
    );
}

function splitLongText(text: string, firstChunkMax: number, nextChunkMax: number, isFirstOverall: boolean): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const maxInitial = isFirstOverall ? firstChunkMax : nextChunkMax;
  if (normalized.length <= maxInitial) return [normalized];

  const rawSentences = normalized
    .split(/(?<=[.!?।،؛؟\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';

  const pushPiece = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    const limit = isFirstOverall && chunks.length === 0 ? firstChunkMax : nextChunkMax;
    if (trimmed.length <= limit) {
      chunks.push(trimmed);
      return;
    }
    const words = trimmed.split(/\s+/);
    let part = '';
    for (const word of words) {
      const candidate = part ? `${part} ${word}` : word;
      if (candidate.length > limit) {
        if (part) chunks.push(part);
        part = word.length > limit ? word.slice(0, limit) : word;
      } else {
        part = candidate;
      }
    }
    if (part) chunks.push(part);
  };

  if (rawSentences.length <= 1) {
    pushPiece(normalized);
    return chunks;
  }

  for (const sentence of rawSentences) {
    const limit = isFirstOverall && chunks.length === 0 ? firstChunkMax : nextChunkMax;
    const minMergeLen = isFirstOverall && chunks.length === 0 ? 16 : 30;
    if (!buffer) {
      if (sentence.length > limit) {
        pushPiece(sentence);
      } else {
        buffer = sentence;
      }
    } else if (`${buffer} ${sentence}`.length <= limit && buffer.length < minMergeLen) {
      buffer = `${buffer} ${sentence}`;
    } else {
      pushPiece(buffer);
      if (sentence.length > limit) {
        pushPiece(sentence);
        buffer = '';
      } else {
        buffer = sentence;
      }
    }
  }
  if (buffer) pushPiece(buffer);
  return chunks;
}

/**
 * Prepares the full text for continuous single-voice speech without breaking mid-sentence across languages.
 * Only splits at natural sentence endings if the response is very long (>420 chars).
 */
export function splitSpeechSegments(rawText: string, baseLang: Language): SpeechSegment[] {
  const clean = cleanTextForSpeech(rawText);
  if (!clean) return [];

  const withNormalizedArabic = ARABIC_DETECT_REGEX.test(clean)
    ? clean.replace(ARABIC_RUN_REGEX, (match) => normalizeArabicForTts(match))
    : clean;

  const prepared = normalizeMalayalamForTts(withNormalizedArabic)
    .replace(/\s+/g, ' ')
    .trim();

  if (!prepared || !/[A-Za-z0-9\u0D00-\u0D7F\u0600-\u06FF]/.test(prepared)) {
    return [];
  }

  const detectedLang: SpeechLanguage = ARABIC_DETECT_REGEX.test(prepared) &&
    !MALAYALAM_DETECT_REGEX.test(prepared) &&
    !/[A-Za-z]{2,}/.test(prepared.replace(/\bVye-bee\b/g, ''))
    ? 'ar'
    : MALAYALAM_DETECT_REGEX.test(prepared)
      ? 'ml'
      : /[A-Za-z]/.test(prepared)
        ? 'en'
        : baseLang;

  const pieces = splitLongText(prepared, 420, 480, true);
  return pieces.map((piece) => ({ text: piece, lang: detectedLang }));
}
