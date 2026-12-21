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
  /([A-Za-z][A-Za-z0-9'’\-]*(?:[\s,.:;!&/\-]+[A-Za-z0-9][A-Za-z0-9'’\-]*)*)/g;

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
 * Formats chapter:verse colons (e.g. "2:255") so Malayalam TTS speaks "അധ്യായം" instead of "colon".
 */
export function normalizeMalayalamForTts(text: string): string {
  return text
    .replace(/vibey|vibeey|വിബി/gi, 'വൈബി')
    .replace(/(\d+)\s*:\s*(\d+)/g, '$1 അധ്യായം $2');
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
 * Splits a mixed reply containing conversational English/Malayalam AND Arabic duas
 * into ordered speech segments tagged with `'ar'` for authentic Arabic recitation
 * and `baseLang` (`'en' | 'ml'`) for explanations.
 */
export function splitSpeechSegments(rawText: string, baseLang: Language): SpeechSegment[] {
  const clean = cleanTextForSpeech(rawText);
  if (!clean) return [];

  const textHasMalayalam = MALAYALAM_DETECT_REGEX.test(clean);
  const parts = clean.split(ARABIC_RUN_REGEX);
  const segments: SpeechSegment[] = [];

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;

    if (ARABIC_DETECT_REGEX.test(part)) {
      const normalizedAr = normalizeArabicForTts(part);
      if (!normalizedAr) continue;
      // Keep Arabic Duas together in longer uninterrupted phrases for crisp recitation flow
      const pieces = splitLongText(normalizedAr, 340, 380, segments.length === 0);
      for (const piece of pieces) {
        segments.push({ text: piece, lang: 'ar' });
      }
      continue;
    }

    // Convert Vibey -> വൈബി only when "Vibey" sits adjacent to Malayalam words,
    // so English sentences containing "Vibey" stay cleanly spoken by Vibey's English voice.
    const prepared = textHasMalayalam
      ? part
          .replace(/([\u0D00-\u0D7F][^\S\r\n]*)(?:vibey|vibeey)/gi, '$1വൈബി')
          .replace(/(?:vibey|vibeey)([^\S\r\n]*[\u0D00-\u0D7F])/gi, 'വൈബി$1')
          .replace(/വിബി/g, 'വൈബി')
      : part;
    const scriptChunks = prepared.split(LATIN_RUN_REGEX);

    for (const rawSub of scriptChunks) {
      const sub = rawSub
        .replace(/^[-–—:;,.\s()\[\]"']+|[-–—:;\s()\[\]"']+$/g, '')
        .trim();
      if (!sub || !/[A-Za-z0-9\u0D00-\u0D7F]/.test(sub)) continue;

      const subHasMl = MALAYALAM_DETECT_REGEX.test(sub);
      const subHasEn = /[A-Za-z]/.test(sub);

      let chunkLang: Language;
      if (subHasMl) {
        chunkLang = 'ml';
      } else if (subHasEn) {
        chunkLang = 'en';
      } else {
        chunkLang = textHasMalayalam ? 'ml' : baseLang;
      }

      const finalChunkText = chunkLang === 'ml' ? normalizeMalayalamForTts(sub) : sub;
      const pieces = splitLongText(finalChunkText, 110, 190, segments.length === 0);
      for (const piece of pieces) {
        segments.push({ text: piece, lang: chunkLang });
      }
    }
  }

  return segments;
}
