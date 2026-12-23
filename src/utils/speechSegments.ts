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
const LATIN_RUN_REGEX =
  /([A-Za-z][A-Za-z0-9'’\-]*(?:[\s,.:;!&/()\[\]"'’–—\-]+[A-Za-z0-9][A-Za-z0-9'’\-]*)*[.!?]?)/g;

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
 * Normalizes Vibey's name ("വൈബി" in Malayalam context, "Vye-bee" in English context)
 * and formats chapter:verse colons for natural spoken delivery without breaking mixed EN/ML phrases.
 */
export function normalizeMalayalamForTts(text: string): string {
  const hasMl = MALAYALAM_DETECT_REGEX.test(text);
  if (hasMl) {
    return text
      .replace(/(?<![A-Za-z'’]\s*)(?:vibey|vibeey|vye-?bee)(?!\s*['’]?[A-Za-z])/gi, 'വൈബി')
      .replace(/വിബി/g, 'വൈബി')
      .replace(/\b(?:vibey|vibeey)\b/gi, 'Vye-bee')
      .replace(/(\d+)\s*:\s*(\d+)/g, '$1 അധ്യായം $2');
  }
  return text
    .replace(/വിബി/g, 'Vye-bee')
    .replace(/\b(?:vibey|vibeey)\b/gi, 'Vye-bee')
    .replace(/(\d+)\s*:\s*(\d+)/g, '$1 verse $2');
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
 * Splits Arabic duas (`ar` -> ZariyahNeural) cleanly from spoken English/Malayalam so the unified
 * multilingual Vibey voice (`AvaMultilingualNeural`) speaks both English and Malayalam seamlessly
 * with identical cute modulation and zero mid-sentence breaks.
 */
export function splitSpeechSegments(rawText: string, baseLang: Language): SpeechSegment[] {
  const clean = cleanTextForSpeech(rawText);
  if (!clean) return [];

  const parts = clean.split(ARABIC_RUN_REGEX);
  const segments: SpeechSegment[] = [];

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;

    if (ARABIC_DETECT_REGEX.test(part)) {
      const normalizedAr = normalizeArabicForTts(part);
      if (!normalizedAr) continue;
      const pieces = splitLongText(normalizedAr, 240, 280, segments.length === 0);
      for (const piece of pieces) {
        segments.push({ text: piece, lang: 'ar' });
      }
      continue;
    }

    const cleanedNonAr = part
      .replace(/^[-–—:;,.\s()\[\]"']+|[-–—:;\s()\[\]"']+$/g, '')
      .trim();
    if (!cleanedNonAr || !/[A-Za-z0-9\u0D00-\u0D7F]/.test(cleanedNonAr)) continue;

    const partHasMl = MALAYALAM_DETECT_REGEX.test(cleanedNonAr);
    const partHasEn = /[A-Za-z]/.test(cleanedNonAr);
    const partLang: Language = partHasMl
      ? 'ml'
      : partHasEn
        ? 'en'
        : baseLang;

    const prepared = normalizeMalayalamForTts(cleanedNonAr);
    const pieces = splitLongText(prepared, 210, 260, segments.length === 0);
    for (const piece of pieces) {
      segments.push({ text: piece, lang: partLang });
    }
  }

  return segments;
}

/**
 * Splits mixed English/Malayalam text by script for single-language fallback engines (Google Translate / OS SpeechSynthesis).
 */
export function splitScriptRunsForFallback(text: string, baseLang: Language): SpeechSegment[] {
  const clean = cleanTextForSpeech(text);
  if (!clean) return [];
  const parts = clean.split(ARABIC_RUN_REGEX);
  const rawSegments: SpeechSegment[] = [];

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    if (ARABIC_DETECT_REGEX.test(part)) {
      const normalizedAr = normalizeArabicForTts(part);
      if (normalizedAr) rawSegments.push({ text: normalizedAr, lang: 'ar' });
      continue;
    }
    const prepared = normalizeMalayalamForTts(part);
    for (const rawSub of prepared.split(LATIN_RUN_REGEX)) {
      const sub = rawSub
        .replace(/^[-–—:;,.\s()\[\]"']+|[-–—:;\s()\[\]"']+$/g, '')
        .trim();
      if (!sub || !/[A-Za-z0-9\u0D00-\u0D7F]/.test(sub)) continue;
      const subHasMl = MALAYALAM_DETECT_REGEX.test(sub);
      const subHasEn = /[A-Za-z]/.test(sub);
      const chunkLang: Language = subHasMl ? 'ml' : subHasEn ? 'en' : baseLang;
      rawSegments.push({ text: sub, lang: chunkLang });
    }
  }

  const merged: SpeechSegment[] = [];
  for (const seg of rawSegments) {
    const prev = merged[merged.length - 1];
    if (prev && prev.lang === seg.lang) {
      prev.text = `${prev.text} ${seg.text}`.replace(/\s+/g, ' ').trim();
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}
