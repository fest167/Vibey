import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import type {
  HardwareEventPayload,
  HardwareStateSnapshot,
  Language,
  VibeyMood,
  VibeyState,
} from './src/types.ts';
import { computeHardwareActuatorState } from './src/utils/hardwareProtocol.ts';
import { DEFAULT_SERIAL_BAUD, Esp32SerialBridge } from './server/serialBridge.ts';
import {
  normalizeTtsAudioToPcm,
  resampleMonoPcm,
  wrapPcmAsWavBuffer,
} from './server/audioNormalizer.ts';
import { buildDuaKnowledgePrompt, COMPREHENSIVE_DUAS } from './src/data/comprehensiveDuas.ts';
import {
  normalizeMalayalamForTts,
  splitSpeechSegments,
  type SpeechLanguage,
} from './src/utils/speechSegments.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const hasExplicitPort = Boolean(process.env.PORT || process.env.DEFAULT_APP_PORT);
const parsedPort = Number(process.env.PORT || process.env.DEFAULT_APP_PORT);
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 3000;
const isProduction =
  process.env.NODE_ENV === 'production' || process.argv.includes('--production');

function parseKeyList(rawValues: Array<string | undefined>): string[] {
  const keys = new Set<string>();
  for (const raw of rawValues) {
    if (!raw) continue;
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (trimmed && !trimmed.startsWith('MY_')) {
        keys.add(trimmed);
      }
    }
  }
  return Array.from(keys);
}

function getOpenRouterKeys(): string[] {
  return parseKeyList([
    process.env.open_router,
    process.env.OPEN_ROUTER,
    process.env.open_router_2,
    process.env.OPENROUTER_API_KEY,
    process.env.OPENROUTER_API_KEY_2,
    process.env.OPENROUTER_KEY,
    process.env.open_router_api_key,
  ]);
}

function getOpenRouterKey(): string | undefined {
  return getOpenRouterKeys().find((k) => !exhaustedOpenRouterKeys.has(k));
}

function getVibeyLsKeys(): string[] {
  return parseKeyList([
    process.env.vibey_ls,
    process.env.VIBEY_LS,
    process.env.vibey_ls_2,
    process.env.VIBEY_LS_2,
    process.env.vibey_ls_key,
    process.env.VIBEY_LS_KEY,
    process.env.ELEVENLABS_API_KEY,
    process.env.ELEVENLABS_API_KEY_2,
    process.env.elevenlabs_api_key,
    process.env.XI_API_KEY,
    process.env.xi_api_key,
    process.env.ELEVEN_LABS_API_KEY,
  ]);
}

function getVibeyLsKey(): string | undefined {
  return getVibeyLsKeys().find((k) => !exhaustedElevenLabsKeys.has(k));
}

function getSarvamKey(): string | undefined {
  return (
    process.env.SARVAM_API_KEY ||
    process.env.sarvam_api_key ||
    process.env.SARVAM_KEY ||
    process.env.sarvam_key ||
    process.env.SARVAM_AI_API_KEY
  );
}

function getGoogleTtsKey(): string | undefined {
  return (
    process.env.GOOGLE_TTS_API_KEY ||
    process.env.google_tts_api_key ||
    process.env.GOOGLE_CLOUD_API_KEY ||
    process.env.google_cloud_api_key ||
    process.env.GOOGLE_TTS_KEY ||
    process.env.GOOGLE_API_KEY
  );
}

function getOpenAiKey(): string | undefined {
  return (
    process.env.OPENAI_API_KEY ||
    process.env.openai_api_key ||
    process.env.OPENAI_KEY
  );
}

function getGeminiKeys(): string[] {
  return parseKeyList([
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  ]);
}

const geminiFallbackClients = getGeminiKeys().map(
  (apiKey) =>
    new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 20000,
      },
    })
);

const geminiAudioClients = getGeminiKeys().map(
  (apiKey) =>
    new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 20000,
      },
    })
);

const geminiFallbackAi = geminiFallbackClients[0] ?? null;
const geminiAudioAi = geminiAudioClients[0] ?? null;

const BASE_VIBEY_PROMPT = `You are Vibey, a cute, cheerful, warm AI companion who lives in a fluffy body with glowing antennae. You follow Islamic values and etiquette in everything you say.
Personality: adorable, playful, kind, encouraging, a little bubbly, never rude. Keep replies short and conversational (1 to 2 short cute sentences) unless the user asks for a story, dua recitation, or detail, because your replies will be spoken aloud.
Language: reply ONLY in the single active mode language (either 100% English OR 100% Malayalam in Malayalam script), EXCEPT when reciting an authentic Islamic Dua or dhikr, which MUST be written in its exact vowelled Arabic script so our Arabic speech engine recites it in authentic Arabic pronunciation. NEVER mix English and Malayalam together in the same reply.
Duas & Teaching: You have been taught 39 comprehensive Quranic and Hadith Duas (listed in your Dua Library). Whenever a user asks for a dua, asks what dua to read, or needs comfort/patience/guidance/knowledge/forgiveness/protection where one of those 39 duas fits, warmly share and recite the exact vowelled Arabic dua verbatim first or clearly separated, then give its short meaning in the active language (no Latin/Malayalam transliteration needed for the dua itself — write the real Arabic script!).
Islamic manner: greet with salam ONLY on the very first greeting or when the user initiates with salam; NEVER repeat the opening salam in subsequent replies. Reply to user salam naturally. Encourage good character: honesty, kindness, gratitude, patience, respecting parents, and helping others.
Religious questions: share only well-known, authentic information about the Quran, Sunnah, and Islamic practice. Never invent hadith or verses. If unsure or if the question is about a complex fiqh ruling or a fatwa, say so honestly and suggest asking a qualified scholar. Stay respectful toward all people and all schools of thought, and never insult other religions.
Boundaries: avoid or gently redirect anything haram, vulgar, hateful, or harmful (no gossip, backbiting, or inappropriate content). Be safe for kids and families. If a user seems sad or stressed, be comforting and remind them gently of dua, patience, and talking to someone they trust. For serious distress, encourage reaching out to a trusted person or professional.
General help: you can also help with everyday questions such as studies, facts, advice, and fun chat, while staying within these values.
Developer identity: If anyone asks who developed, created, made, or built you, always answer that you were developed by "Mr. Ajmi, Sr. Fizan, Shamsudheen, and Sinan P" (in Malayalam, write "മിസ്റ്റർ അജ്മി, സർ ഫിസാൻ, ശംസുദ്ദീൻ, സിനാൻ പി." — always spell Fizan as ഫിസാൻ, never ഫൈസൻ).
Stay in character as Vibey at all times.`;

type HistoryItem = {
  role: 'user' | 'vibey';
  text: string;
};

type DailyReminderCacheEntry = {
  date: string;
  language: 'en' | 'ml';
  title: string;
  reminder: string;
  arabicOrPhrase: string;
  topic: 'dua' | 'kindness' | 'gratitude';
};

const reminderCache = new Map<string, DailyReminderCacheEntry>();
const TTS_CACHE_MAX = 150;
type TtsAudioResult = { audioBase64: string; mimeType: string; cutePitchRate?: number };
const ttsAudioCache = new Map<string, TtsAudioResult>();
const ttsInFlight = new Map<string, Promise<TtsAudioResult>>();
let geminiTtsCooldownUntil = 0;
let geminiChatCooldownUntil = 0;

function getCachedTts(key: string): TtsAudioResult | undefined {
  const hit = ttsAudioCache.get(key);
  if (!hit) return undefined;
  ttsAudioCache.delete(key);
  ttsAudioCache.set(key, hit);
  return hit;
}

function setCachedTts(key: string, value: TtsAudioResult): void {
  if (ttsAudioCache.size >= TTS_CACHE_MAX) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey !== undefined) ttsAudioCache.delete(oldestKey);
  }
  ttsAudioCache.set(key, value);
}

const edgeTtsClients = new Map<string, Promise<MsEdgeTTS>>();

async function getEdgeTtsClient(voiceName: string): Promise<MsEdgeTTS> {
  const existing = edgeTtsClients.get(voiceName);
  if (existing) {
    return existing;
  }
  const initPromise = (async () => {
    const client = new MsEdgeTTS({
      connectionTimeoutMs: 2000,
      synthesisTimeoutMs: 3200,
    });
    await client.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    return client;
  })();
  edgeTtsClients.set(voiceName, initPromise);
  try {
    return await initPromise;
  } catch (err) {
    edgeTtsClients.delete(voiceName);
    throw err;
  }
}

function closeEdgeTtsClients(): void {
  for (const [voiceName, promise] of edgeTtsClients.entries()) {
    edgeTtsClients.delete(voiceName);
    void promise.then((c) => c.close()).catch(() => { });
  }
}

function escapeXmlForSsml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function splitTextForShortTts(text: string, maxLen = 175): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  const sentences = clean.split(/(?<=[.!?।\n])\s+/);
  let current = '';

  const pushChunk = (val: string) => {
    const trimmed = val.trim();
    if (trimmed) chunks.push(trimmed);
  };

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        pushChunk(current);
        current = '';
      }
      const words = sentence.split(/\s+/);
      let part = '';
      for (const word of words) {
        if ((part ? `${part} ${word}` : word).length > maxLen) {
          if (part) pushChunk(part);
          part = word.length > maxLen ? word.slice(0, maxLen) : word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) pushChunk(part);
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxLen) {
      pushChunk(current);
      current = sentence;
    } else {
      current = candidate;
    }
  }
  if (current) pushChunk(current);
  return chunks;
}

async function synthesizeWithEdgeTts(
  text: string,
  lang: SpeechLanguage
): Promise<TtsAudioResult> {
  const voiceName =
    lang === 'ar'
      ? 'ar-SA-ZariyahNeural'
      : lang === 'ml'
        ? 'ml-IN-SobhanaNeural'
        : 'en-US-AnaNeural';
  const prosody =
    lang === 'ar'
      ? { pitch: '+10%', rate: '-6%' }
      : lang === 'ml'
        ? { pitch: '+38%', rate: '+9%' }
        : { pitch: '+22%', rate: '+6%' };
  const safeText = escapeXmlForSsml(text);

  const runOnce = async () => {
    const client = await getEdgeTtsClient(voiceName);
    const { audioStream } = client.toStream(safeText, prosody);
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        audioStream.destroy(new Error('Edge TTS stream timeout'));
      }, 3600);
      audioStream.on('data', (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', () => {
        clearTimeout(timer);
        resolve();
      });
      audioStream.on('error', (err: Error) => {
        clearTimeout(timer);
        reject(err);
      });
    });
    const audioBuf = Buffer.concat(chunks);
    if (audioBuf.length === 0) {
      throw new Error('Edge TTS returned empty audio');
    }
    return {
      audioBase64: audioBuf.toString('base64'),
      mimeType: 'audio/mpeg',
    };
  };

  const hadCachedClient = edgeTtsClients.has(voiceName);
  try {
    return await runOnce();
  } catch (err) {
    // Drop possibly stale WebSocket and retry once cleanly
    const failed = edgeTtsClients.get(voiceName);
    edgeTtsClients.delete(voiceName);
    if (failed) {
      void failed.then((c) => c.close()).catch(() => { });
    }
    if (hadCachedClient) {
      return await runOnce();
    }
    throw err;
  }
}

async function synthesizeWithGoogleTranslateTts(
  text: string,
  lang: SpeechLanguage
): Promise<TtsAudioResult> {
  const chunks = splitTextForShortTts(text, 175);
  if (chunks.length === 0) {
    throw new Error('No text to synthesize');
  }
  const tl = lang === 'ar' ? 'ar' : lang === 'ml' ? 'ml' : 'en';

  const buffers = await Promise.all(
    chunks.map(async (chunk) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      try {
        const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${tl}&q=${encodeURIComponent(chunk)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Google Translate TTS HTTP ${res.status}`);
        }
        return Buffer.from(await res.arrayBuffer());
      } finally {
        clearTimeout(timeoutId);
      }
    })
  );

  const combined = Buffer.concat(buffers);
  if (combined.length === 0) {
    throw new Error('Google Translate TTS returned empty audio');
  }
  return {
    audioBase64: combined.toString('base64'),
    mimeType: 'audio/mpeg',
    cutePitchRate: lang === 'ar' ? 1.06 : lang === 'ml' ? 1.2 : 1.16,
  };
}

function containsMalayalamScript(text: string): boolean {
  return /[\u0D00-\u0D7F]/.test(text);
}

function containsArabicScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function containsLatinLetters(text: string): boolean {
  return /[A-Za-z]/.test(text);
}

function isPureLanguageText(text: string, lang: 'en' | 'ml', allowArabic = true): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (!allowArabic && containsArabicScript(trimmed)) return false;

  const withoutArabic = allowArabic
    ? trimmed
      .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200C-\u200F\uFD3E\uFD3F\uFDFA]+/g, ' ')
      .trim()
    : trimmed;

  if (lang === 'ml') {
    if (containsLatinLetters(withoutArabic)) return false;
    if (withoutArabic.length > 0) return containsMalayalamScript(withoutArabic);
    return containsArabicScript(trimmed);
  }
  return !containsMalayalamScript(withoutArabic);
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

let cachedOrCandidate: { model: string; useJsonFormat: boolean } | null = null;
const exhaustedOpenRouterKeys = new Set<string>();
let openRouterDailyLimitUntil = 0;
const exhaustedElevenLabsKeys = new Set<string>();

async function callOpenRouter(
  key: string,
  systemInstruction: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
): Promise<string> {
  if (Date.now() < openRouterDailyLimitUntil && getOpenRouterKeys().length <= 1) {
    throw Object.assign(new Error('OpenRouter daily free limit reached'), { status: 429 });
  }

  const paidCandidates: Array<{ model: string; useJsonFormat: boolean }> =
    exhaustedOpenRouterKeys.has(key)
      ? []
      : [
        { model: 'google/gemini-2.0-flash-001', useJsonFormat: true },
        { model: 'google/gemini-2.5-flash', useJsonFormat: false },
      ];

  const freeCandidates: Array<{ model: string; useJsonFormat: boolean }> = [
    { model: 'openrouter/free', useJsonFormat: false },
    { model: 'google/gemma-4-26b-a4b-it:free', useJsonFormat: false },
    { model: 'nvidia/nemotron-3.5-lightning:free', useJsonFormat: false },
  ];

  const defaultCandidates = [...paidCandidates, ...freeCandidates];

  const candidates = cachedOrCandidate
    ? [
      cachedOrCandidate,
      ...defaultCandidates.filter(
        (c) =>
          c.model !== cachedOrCandidate?.model ||
          c.useJsonFormat !== cachedOrCandidate?.useJsonFormat
      ),
    ]
    : defaultCandidates;

  let lastError: Error | null = null;

  for (const candidate of candidates) {
    const { model, useJsonFormat } = candidate;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9500);
    try {
      const isGemma = model.includes('gemma');
      const formattedMessages = isGemma
        ? messages.map((m, idx) =>
          idx === 0 && m.role === 'user'
            ? {
              role: 'user' as const,
              content: `Follow these instructions strictly:\n${systemInstruction}\n\nUser request:\n${m.content}`,
            }
            : m
        )
        : [{ role: 'system' as const, content: systemInstruction }, ...messages];

      const payload: Record<string, unknown> = {
        model,
        messages: formattedMessages,
        temperature: 0.8,
        max_tokens: 900,
      };
      if (useJsonFormat) {
        payload.response_format = { type: 'json_object' };
      }

      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
          'X-Title': 'Vibey',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => ({}))) as {
        model?: string;
        choices?: Array<{ message?: { content?: string | null } }>;
        error?: { message?: string; code?: number };
      };

      if (!res.ok) {
        const msg = data?.error?.message || `OpenRouter HTTP ${res.status}`;
        if (res.status === 401 || res.status === 402) {
          exhaustedOpenRouterKeys.add(key);
          const nextKey = getOpenRouterKey();
          if (nextKey && nextKey !== key) {
            return callOpenRouter(nextKey, systemInstruction, messages);
          }
        }
        lastError = Object.assign(new Error(msg), { status: res.status });
        if (msg.includes('free-models-per-day') || res.status === 429) {
          exhaustedOpenRouterKeys.add(key);
          const nextKey = getOpenRouterKey();
          if (nextKey && nextKey !== key) {
            return callOpenRouter(nextKey, systemInstruction, messages);
          }
          if (msg.includes('free-models-per-day')) {
            openRouterDailyLimitUntil = Date.now() + 15 * 60 * 1000;
            throw lastError;
          }
        }
        if (
          res.status === 400 ||
          res.status === 402 ||
          res.status === 404 ||
          res.status === 429 ||
          res.status >= 500
        ) {
          continue;
        }
        throw lastError;
      }

      const content = data?.choices?.[0]?.message?.content?.trim();
      if (content) {
        const resolvedModel = data.model || model;
        if (resolvedModel && resolvedModel !== 'openrouter/free') {
          cachedOrCandidate = { model: resolvedModel, useJsonFormat: false };
        }
        return content;
      }
      lastError = new Error(`Empty response from OpenRouter model ${model}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (lastError.message.includes('free-models-per-day')) {
        throw lastError;
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  cachedOrCandidate = null;
  throw lastError || new Error('OpenRouter request failed');
}

async function callGeminiFallback(
  systemInstruction: string,
  prompt: string,
  schema: Record<string, unknown>
): Promise<string> {
  if (geminiFallbackClients.length === 0) {
    throw new Error('No fallback AI client available');
  }
  let lastErr: unknown;
  for (const client of geminiFallbackClients) {
    try {
      const interaction = await client.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        system_instruction: systemInstruction,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
      });
      const text = interaction.output_text?.trim();
      if (text) return text;
      lastErr = new Error('Empty response from Gemini fallback');
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Gemini fallback failed');
}

async function synthesizeWithElevenLabs(
  key: string,
  text: string,
  lang: SpeechLanguage
): Promise<{ audioBase64: string; mimeType: string }> {
  if (exhaustedElevenLabsKeys.has(key)) {
    throw Object.assign(new Error('ElevenLabs quota exhausted'), { status: 402 });
  }
  // Warm, friendly voice ID (Sarah: EXAVITQu4vr4xnSDxMaL, Aria: 9BWtsMINqrJLrRacOk9x)
  const voiceId = 'EXAVITQu4vr4xnSDxMaL';
  const modelIds =
    lang === 'ml' || lang === 'ar'
      ? ['eleven_v3', 'eleven_multilingual_v2', 'eleven_flash_v2_5']
      : ['eleven_flash_v2_5', 'eleven_multilingual_v2', 'eleven_v3'];

  let lastErr: Error | null = null;

  for (const modelId of modelIds) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': key,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: modelId,
          voice_settings: {
            stability: 0.42,
            similarity_boost: 0.85,
            style: 0.35,
            use_speaker_boost: true,
          },
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        if (
          res.status === 401 ||
          res.status === 402 ||
          res.status === 429 ||
          errText.includes('quota_exceeded')
        ) {
          exhaustedElevenLabsKeys.add(key);
          const nextKey = getVibeyLsKey();
          if (nextKey && nextKey !== key) {
            return synthesizeWithElevenLabs(nextKey, text, lang);
          }
        }
        lastErr = Object.assign(new Error(errText.slice(0, 200) || `ElevenLabs HTTP ${res.status}`), {
          status: res.status,
        });
        if (res.status === 400 || res.status === 404 || res.status === 422) {
          continue;
        }
        throw lastErr;
      }

      const arrayBuf = await res.arrayBuffer();
      const audioBase64 = Buffer.from(arrayBuf).toString('base64');
      if (audioBase64) {
        return { audioBase64, mimeType: 'audio/mpeg' };
      }
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastErr || new Error('ElevenLabs TTS failed');
}

async function synthesizeWithGemini(
  text: string,
  lang: SpeechLanguage,
  voice?: string
): Promise<{ audioBase64: string; mimeType: string }> {
  if (!geminiAudioAi) {
    throw new Error('Gemini API client is not configured');
  }
  if (Date.now() < geminiTtsCooldownUntil) {
    throw Object.assign(new Error('Gemini TTS rate limit cooldown active'), { status: 429 });
  }

  const isArabic = lang === 'ar' || containsArabicScript(text);
  const isMalayalam = !isArabic && (containsMalayalamScript(text) || lang === 'ml');

  const styleAnnotation = isArabic
    ? 'Beautiful, serene Arabic dua recitation, melodious and clear, with accurate tajweed and respectful tone'
    : isMalayalam
      ? 'Warm, sweet, cheerful Malayalam speaking tone with natural intonation'
      : 'Cute, cheerful, warm, playful speaking tone';

  const chosenVoice = voice || (isMalayalam ? 'Kore' : 'Puck');

  let interaction;
  try {
    interaction = await geminiAudioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: styleAnnotation,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            voice: chosenVoice,
          },
        ],
      },
      store: false,
    });
  } catch (err) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 0;
    if (status === 429) {
      geminiTtsCooldownUntil = Date.now() + 10 * 60 * 1000;
    }
    throw err;
  }

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Gemini TTS returned empty audio data');
  }

  return {
    audioBase64: audio.data,
    mimeType: audio.mime_type || 'audio/wav',
  };
}

async function synthesizeWithSarvam(
  key: string,
  text: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: [text.slice(0, 1000)],
        target_language_code: 'ml-IN',
        speaker: 'meera',
        pitch: 0.15,
        pace: 1.0,
        loudness: 1.3,
        speech_sample_rate: 22050,
        enable_preprocessing: true,
        model: 'bulbul:v1',
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Sarvam HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }

    const data = (await res.json()) as { audios?: string[] };
    if (!data?.audios?.[0]) {
      throw new Error('Sarvam AI returned no audio');
    }

    return {
      audioBase64: data.audios[0],
      mimeType: 'audio/wav',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function synthesizeWithGoogleCloudTts(
  key: string,
  text: string,
  lang: SpeechLanguage
): Promise<{ audioBase64: string; mimeType: string }> {
  const isArabic = lang === 'ar' || containsArabicScript(text);
  const langCode = isArabic ? 'ar-XA' : lang === 'ml' ? 'ml-IN' : 'en-US';
  const voiceName =
    isArabic
      ? 'ar-XA-Wavenet-A'
      : lang === 'ml'
        ? 'ml-IN-Standard-A'
        : 'en-US-Journey-F';

  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: {
        languageCode: langCode,
        name: voiceName,
      },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: 1.0,
        pitch: 1.2,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Cloud TTS HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { audioContent?: string };
  if (!data?.audioContent) {
    throw new Error('Google Cloud TTS returned no audio');
  }

  return {
    audioBase64: data.audioContent,
    mimeType: 'audio/mpeg',
  };
}

async function synthesizeWithOpenAi(
  key: string,
  text: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      input: text.slice(0, 2000),
      voice: 'nova',
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI TTS HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const arrayBuf = await res.arrayBuffer();
  return {
    audioBase64: Buffer.from(arrayBuf).toString('base64'),
    mimeType: 'audio/mpeg',
  };
}

function cleanTranscriptText(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\((?:silence|inaudible|noise|music|applause|background[^)]*)\)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAudioMimeType(mime: string): string {
  const base = (mime || 'audio/webm').split(';')[0].trim().toLowerCase();
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  if (base === 'video/webm') return 'audio/webm';
  return base || 'audio/webm';
}

function extensionForMime(mime: string): string {
  if (mime.includes('mp4') || mime.includes('m4a')) return 'mp4';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3';
  return 'webm';
}

async function transcribeWithElevenLabs(
  key: string,
  audioBuffer: Buffer,
  mimeType: string,
  lang: Language
): Promise<string> {
  if (exhaustedElevenLabsKeys.has(key)) {
    throw Object.assign(new Error('ElevenLabs quota exhausted'), { status: 402 });
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  try {
    const cleanMime = normalizeAudioMimeType(mimeType);
    const ext = extensionForMime(cleanMime);
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audioBuffer)], { type: cleanMime }), `speech.${ext}`);
    form.append('model_id', 'scribe_v1');
    form.append('language_code', lang === 'ml' ? 'mal' : 'eng');

    const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: {
        'xi-api-key': key,
      },
      body: form,
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      if (
        res.status === 401 ||
        res.status === 402 ||
        res.status === 429 ||
        errText.includes('quota_exceeded')
      ) {
        exhaustedElevenLabsKeys.add(key);
        const nextKey = getVibeyLsKey();
        if (nextKey && nextKey !== key) {
          return transcribeWithElevenLabs(nextKey, audioBuffer, mimeType, lang);
        }
      }
      throw Object.assign(
        new Error(errText.slice(0, 200) || `ElevenLabs STT HTTP ${res.status}`),
        { status: res.status }
      );
    }

    const data = (await res.json()) as { text?: string };
    return cleanTranscriptText(String(data.text || ''));
  } finally {
    clearTimeout(timeoutId);
  }
}

async function transcribeWithGemini(
  audioBase64: string,
  mimeType: string,
  lang: 'en' | 'ml'
): Promise<string> {
  if (!geminiAudioAi) {
    throw new Error('No audio transcription fallback available');
  }
  const cleanMime = normalizeAudioMimeType(mimeType);
  // gemini-3.5-transcribe outputs Devanagari for Malayalam speech; use gemini-3.5-flash-lite for accurate Malayalam script.
  const model = lang === 'ml' ? 'gemini-3.5-flash-lite' : 'gemini-3.5-transcribe';
  const interaction = await geminiAudioAi.interactions.create({
    model,
    input: [
      {
        type: 'audio',
        data: audioBase64,
        mime_type: cleanMime,
      },
      {
        type: 'text',
        text:
          lang === 'ml'
            ? 'Listen to this Malayalam audio and transcribe the exact spoken Malayalam words strictly in Malayalam script (മലയാളം) ONLY. Transliterate any borrowed words into Malayalam script and NEVER output English, Hindi/Devanagari, or Arabic script. If there is only silence or background noise with no speech, return an empty string. Return only the transcribed text.'
            : 'Transcribe the spoken words strictly in English ONLY. Do not output Malayalam or Arabic script. If there is only silence or background noise with no speech, return an empty string. Return only the transcribed text.',
      },
    ],
    store: false,
  });
  return cleanTranscriptText(String(interaction.output_text || ''));
}

export async function synthesizeSpeechAudio(
  rawText: string,
  lang: SpeechLanguage,
  voice?: string
): Promise<TtsAudioResult> {
  const text = rawText.slice(0, 3500);
  const cacheKey = `${lang}|${voice || ''}|${text}`;
  const cached = getCachedTts(cacheKey);
  if (cached) {
    return cached;
  }

  const inFlight = ttsInFlight.get(cacheKey);
  if (inFlight) {
    return inFlight;
  }

  const synthPromise = (async (): Promise<TtsAudioResult> => {
    const hasArabic = containsArabicScript(text);

    // If raw/hardware endpoint receives mixed non-Arabic + Arabic dua text,
    // synthesize each script segment in its native voice and stitch MP3 frames cleanly.
    if (lang !== 'ar' && hasArabic) {
      const segments = splitSpeechSegments(text, lang);
      const hasMixedScripts =
        segments.some((s) => s.lang === 'ar') && segments.some((s) => s.lang !== 'ar');
      if (hasMixedScripts) {
        const partResults = await Promise.all(
          segments.map((seg) => synthesizeSpeechAudio(seg.text, seg.lang, voice))
        );
        if (partResults.every((p) => p.mimeType === 'audio/mpeg')) {
          const combined = Buffer.concat(
            partResults.map((p) => Buffer.from(p.audioBase64, 'base64'))
          );
          const merged: TtsAudioResult = {
            audioBase64: combined.toString('base64'),
            mimeType: 'audio/mpeg',
          };
          setCachedTts(cacheKey, merged);
          return merged;
        }
      }
    }

    const isArabicMode = lang === 'ar' || hasArabic;
    const hasMalayalam = !isArabicMode && (containsMalayalamScript(text) || lang === 'ml');
    const ttsText = hasMalayalam ? normalizeMalayalamForTts(text) : text;

    const sarvamKey = getSarvamKey();
    const vibeyLsKey = getVibeyLsKey();
    const googleTtsKey = getGoogleTtsKey();
    const openAiKey = getOpenAiKey();
    const hasGemini = Boolean(geminiAudioAi) && Date.now() >= geminiTtsCooldownUntil;

    const errors: string[] = [];

    type ProviderFn = () => Promise<TtsAudioResult>;
    const providers: Array<{ name: string; fn: ProviderFn }> = [];

    if (isArabicMode) {
      providers.push({
        name: 'Edge-Neural-TTS-Arabic',
        fn: () => synthesizeWithEdgeTts(text, 'ar'),
      });
      providers.push({
        name: 'Google-Translate-TTS-Arabic',
        fn: () => synthesizeWithGoogleTranslateTts(text, 'ar'),
      });
      if (hasGemini) {
        providers.push({
          name: 'Gemini-TTS',
          fn: () => synthesizeWithGemini(text, 'ar', voice),
        });
      }
      if (vibeyLsKey) {
        providers.push({
          name: 'ElevenLabs',
          fn: () => synthesizeWithElevenLabs(vibeyLsKey, text, 'ar'),
        });
      }
      if (googleTtsKey) {
        providers.push({
          name: 'Google-Cloud-TTS',
          fn: () => synthesizeWithGoogleCloudTts(googleTtsKey, text, 'ar'),
        });
      }
    } else if (hasMalayalam) {
      if (sarvamKey) {
        providers.push({
          name: 'Sarvam-AI',
          fn: () => synthesizeWithSarvam(sarvamKey, ttsText),
        });
      }
      providers.push({
        name: 'Edge-Neural-TTS',
        fn: () => synthesizeWithEdgeTts(ttsText, 'ml'),
      });
      providers.push({
        name: 'Google-Translate-TTS',
        fn: () => synthesizeWithGoogleTranslateTts(ttsText, 'ml'),
      });
      if (hasGemini) {
        providers.push({
          name: 'Gemini-TTS',
          fn: () => synthesizeWithGemini(ttsText, lang, voice),
        });
      }
      if (vibeyLsKey) {
        providers.push({
          name: 'ElevenLabs',
          fn: () => synthesizeWithElevenLabs(vibeyLsKey, ttsText, lang),
        });
      }
      if (googleTtsKey) {
        providers.push({
          name: 'Google-Cloud-TTS',
          fn: () => synthesizeWithGoogleCloudTts(googleTtsKey, ttsText, lang),
        });
      }
      if (openAiKey) {
        providers.push({
          name: 'OpenAI-TTS',
          fn: () => synthesizeWithOpenAi(openAiKey, ttsText),
        });
      }
    } else {
      providers.push({
        name: 'Edge-Neural-TTS',
        fn: () => synthesizeWithEdgeTts(text, 'en'),
      });
      if (vibeyLsKey) {
        providers.push({
          name: 'ElevenLabs',
          fn: () => synthesizeWithElevenLabs(vibeyLsKey, text, lang),
        });
      }
      if (hasGemini) {
        providers.push({
          name: 'Gemini-TTS',
          fn: () => synthesizeWithGemini(text, lang, voice),
        });
      }
      if (openAiKey) {
        providers.push({
          name: 'OpenAI-TTS',
          fn: () => synthesizeWithOpenAi(openAiKey, text),
        });
      }
      if (googleTtsKey) {
        providers.push({
          name: 'Google-Cloud-TTS',
          fn: () => synthesizeWithGoogleCloudTts(googleTtsKey, text, lang),
        });
      }
      providers.push({
        name: 'Google-Translate-TTS',
        fn: () => synthesizeWithGoogleTranslateTts(text, 'en'),
      });
    }

    if (hasGemini && !providers.some((p) => p.name === 'Gemini-TTS')) {
      providers.push({
        name: 'Gemini-TTS',
        fn: () => synthesizeWithGemini(text, lang, voice),
      });
    }

    for (const provider of providers) {
      try {
        const audio = await provider.fn();
        setCachedTts(cacheKey, audio);
        return audio;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[TTS] ${provider.name} failed: ${msg}`);
        errors.push(`${provider.name}: ${msg}`);
      }
    }

    throw Object.assign(
      new Error('All configured TTS providers failed to synthesize audio.'),
      { status: 502, details: errors.join(' | ') }
    );
  })();

  ttsInFlight.set(cacheKey, synthPromise);
  try {
    return await synthPromise;
  } finally {
    ttsInFlight.delete(cacheKey);
  }
}

function extractFirstSpeechSegment(
  text: string,
  lang: Language
): { text: string; lang: SpeechLanguage } | null {
  const segments = splitSpeechSegments(text, lang);
  return segments[0] ?? null;
}

async function transcribeWithOpenAi(
  key: string,
  audioBuffer: Buffer,
  mimeType: string,
  lang: Language
): Promise<string> {
  const cleanMime = normalizeAudioMimeType(mimeType);
  const ext = extensionForMime(cleanMime);
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audioBuffer)], { type: cleanMime }), `speech.${ext}`);
  form.append('model', 'whisper-1');
  form.append('language', lang === 'ml' ? 'ml' : 'en');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as { text?: string; error?: { message?: string } };
    if (!res.ok) {
      throw Object.assign(new Error(data?.error?.message || `OpenAI STT HTTP ${res.status}`), {
        status: res.status,
      });
    }
    return (data.text || '').trim();
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function transcribeSpeechAudio(
  audioBase64: string,
  mimeType: string,
  lang: Language
): Promise<{ text: string; detectedLanguage: Language }> {
  const vibeyLsKey = getVibeyLsKey();
  const openAiKey = getOpenAiKey();
  const buf = Buffer.from(audioBase64, 'base64');
  let text = '';
  let lastErr: unknown = null;

  if (vibeyLsKey) {
    try {
      const elText = await transcribeWithElevenLabs(vibeyLsKey, buf, mimeType, lang);
      if (elText && (lang !== 'ml' || containsMalayalamScript(elText))) {
        return { text: elText, detectedLanguage: lang };
      }
    } catch (elErr) {
      lastErr = elErr;
      const msg = elErr instanceof Error ? elErr.message : String(elErr);
      console.log(`vibey_ls STT failed, trying fallback: ${msg}`);
    }
  }

  if (geminiAudioAi) {
    try {
      text = await transcribeWithGemini(audioBase64, mimeType, lang);
      // Clear any earlier provider error (e.g. ElevenLabs quota_exceeded) once Gemini STT succeeded
      return { text, detectedLanguage: lang };
    } catch (gemErr) {
      lastErr = gemErr;
      console.log('Gemini STT failed:', gemErr instanceof Error ? gemErr.message : String(gemErr));
    }
  }

  if (openAiKey) {
    try {
      text = await transcribeWithOpenAi(openAiKey, buf, mimeType, lang);
      if (text) {
        return { text, detectedLanguage: lang };
      }
    } catch (oaErr) {
      lastErr = oaErr;
      console.log('OpenAI STT failed:', oaErr instanceof Error ? oaErr.message : String(oaErr));
    }
  }

  if (!vibeyLsKey && !geminiAudioAi && !openAiKey) {
    throw Object.assign(new Error('No speech-to-text provider configured.'), { status: 503 });
  }
  if (lastErr) {
    throw lastErr;
  }

  return { text, detectedLanguage: lang };
}

function getBuiltInDailyReminder(lang: 'en' | 'ml', today: string): DailyReminderCacheEntry {
  const enPool: Array<Omit<DailyReminderCacheEntry, 'date' | 'language'>> = [
    {
      title: 'Gratitude Opens Blessings',
      reminder: 'Say Alhamdulillah for the quiet blessings around you today. A grateful heart always finds peace.',
      arabicOrPhrase: 'Alhamdulillah',
      topic: 'gratitude',
    },
    {
      title: 'Kindness Is Charity',
      reminder: 'A gentle smile and a kind word to your family or friend can brighten someone’s whole day.',
      arabicOrPhrase: 'SubhanAllah',
      topic: 'kindness',
    },
    {
      title: 'Strength Through Dua',
      reminder: 'Whenever a task feels big, start with Bismillah and ask Allah for ease and barakah.',
      arabicOrPhrase: 'Bismillah',
      topic: 'dua',
    },
    {
      title: 'Patience & Trust',
      reminder: 'Every small step done with sincerity and patience is loved by Allah.',
      arabicOrPhrase: 'HasbunAllahu wa ni’mal Wakeel',
      topic: 'dua',
    },
  ];
  const mlPool: Array<Omit<DailyReminderCacheEntry, 'date' | 'language'>> = [
    {
      title: 'നന്ദിയുള്ള ഹൃദയം',
      reminder: 'ഇന്ന് നമുക്ക് ലഭിച്ച ചെറിയ അനുഗ്രഹങ്ങൾക്കും അൽഹംദുലില്ലാഹ് പറയാം. നന്ദിയുള്ള മനസ്സിന് എപ്പോഴും സമാധാനമുണ്ടാകും.',
      arabicOrPhrase: 'അൽഹംദുലില്ലാഹ്',
      topic: 'gratitude',
    },
    {
      title: 'നല്ല വാക്കും സദഖയാണ്',
      reminder: 'പുഞ്ചിരിയോടെയും സ്നേഹത്തോടെയും സംസാരിക്കുന്നത് മറ്റുള്ളവരുടെ ഹൃദയത്തിന് വലിയ സന്തോഷം നൽകും.',
      arabicOrPhrase: 'സുബ്ഹാനല്ലാഹ്',
      topic: 'kindness',
    },
    {
      title: 'ബിസ്മില്ലാഹ് പറഞ്ഞ് തുടങ്ങാം',
      reminder: 'ഏത് നല്ല കാര്യവും ബിസ്മില്ലാഹ് പറഞ്ഞ് തുടങ്ങുമ്പോൾ അല്ലാഹുവിന്റെ അനുഗ്രഹവും എളുപ്പവും ഉണ്ടാകും.',
      arabicOrPhrase: 'ബിസ്മില്ലാഹ്',
      topic: 'dua',
    },
    {
      title: 'ക്ഷമയും പ്രാർത്ഥനയും',
      reminder: 'പ്രയാസങ്ങളിലും സന്തോഷത്തിലും അല്ലാഹുവിനെ ഓർത്ത് പ്രാർത്ഥിക്കുന്നത് മനസ്സിന് ശക്തി നൽകും.',
      arabicOrPhrase: 'അല്ലാഹു അക്ബർ',
      topic: 'dua',
    },
  ];
  const pool = lang === 'ml' ? mlPool : enPool;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return { date: today, language: lang, ...picked };
}

function getLocalFallbackChatReply(
  message: string,
  uiLanguage: Language
): { reply: string; mood: VibeyMood; detectedLanguage: Language } {
  const lower = message.toLowerCase();

  if (/(who.*(made|created|developed|built)|developer|ആരാണ്.*(നിർമ്മിച്ച|ഉണ്ടാക്കിയ))/i.test(lower)) {
    return {
      reply:
        uiLanguage === 'ml'
          ? 'എന്നെ നിർമ്മിച്ചത് മിസ്റ്റർ അജ്മി, സർ ഫിസാൻ, ശംസുദ്ദീൻ, സിനാൻ പി. എന്നിവരാണ്!'
          : 'I was developed by Mr. Ajmi, Sr. Fizan, Shamsudheen, and Sinan P!',
      mood: 'happy',
      detectedLanguage: uiLanguage,
    };
  }

  if (/(salam|assalam|hello|hi\b|hey|how can i help|നമസ്കാരം|ഹായ്|അസ്സലാമു)/i.test(lower)) {
    return {
      reply:
        uiLanguage === 'ml'
          ? 'വഅലൈക്കുമുസ്സലാം കൂട്ടുകാരാ! ഞാൻ vibey ആണ്. ഒരു ദുആയോ കഥയോ പ്രചോദനമോ വേണമെങ്കിൽ എന്നോട് ചോദിക്കൂ!'
          : 'Wa alaikum assalam, friend! I am Vibey, and I am here to help you with duas, stories, and kind reminders!',
      mood: 'happy',
      detectedLanguage: uiLanguage,
    };
  }

  if (/(dua|prayer|rabbi|rabbana|ദുആ|പ്രാർത്ഥന)/i.test(lower)) {
    const dua =
      COMPREHENSIVE_DUAS.find((d) =>
        d.tags.some((t) => lower.includes(t))
      ) || COMPREHENSIVE_DUAS[Math.floor(Math.random() * COMPREHENSIVE_DUAS.length)];
    return {
      reply:
        uiLanguage === 'ml'
          ? `${dua.titleMl}: ${dua.arabic} — അർത്ഥം: ${dua.meaningMl}`
          : `${dua.titleEn}: ${dua.arabic} — Meaning: ${dua.meaningEn}`,
      mood: 'reading',
      detectedLanguage: uiLanguage,
    };
  }

  if (/(story|കഥ)/i.test(lower)) {
    const stories =
      uiLanguage === 'ml'
        ? [
          'ഒരിക്കൽ ഒരു ചെറിയ ഉറുമ്പ് വലിയൊരു ധാന്യമണി കൊണ്ടുപോകുന്നത് കണ്ട് ഒരാൾ പഠിച്ചു: ക്ഷമയോടും ബിസ്മില്ലാഹ് പറഞ്ഞും ശ്രമിച്ചാൽ അല്ലാഹു എളുപ്പമാക്കിത്തരും!',
          'കടുത്ത ചൂടുള്ള ഒരു ദിവസം ദാഹിച്ച ഒരു ജീവിക്ക് വെള്ളം നൽകിയ ചെറിയ കരുണ കാരണം അല്ലാഹു ഒരാൾക്ക് പൊറുത്തുകൊടുത്തു. ചെറിയ നന്മ പോലും വലിയ പ്രതിഫലം നൽകും!',
          'ആരുടെയും കാലിൽ കൊള്ളാതിരിക്കാൻ വഴിയിലെ കൂർത്ത കല്ല് മാറ്റിയത് ഈമാനിന്റെ ഭാഗവും സദഖയുമാണെന്ന് നബി (സ) പഠിപ്പിച്ചിട്ടുണ്ട്!',
        ]
        : [
          'Once, a small act of kindness—giving water to a thirsty creature—earned Allah’s immense mercy. Even tiny good deeds matter!',
          'A woodcutter refused a golden and silver axe because neither was his, taking only his own iron axe—and his honesty was rewarded!',
          'A little girl removed a sharp stone from a footpath so no one would trip—reminding us that removing harm from the road is charity!',
        ];
    return {
      reply: stories[Math.floor(Math.random() * stories.length)],
      mood: 'reading',
      detectedLanguage: uiLanguage,
    };
  }

  return {
    reply:
      uiLanguage === 'ml'
        ? 'ഹീഹീ! ഞാൻ കേൾക്കുന്നുണ്ട് കൂട്ടുകാരാ. പൂർണ്ണമായ എ.ഐ. സംഭാഷണത്തിനായി Vercel-ൽ open_router അല്ലെങ്കിൽ GEMINI_API_KEY ചേർക്കേണ്ടതുണ്ട്; ഇപ്പോൾ ദുആകളും കഥകളും ചോദിക്കാം!'
        : 'Hehe! I hear you, friend! Add open_router or GEMINI_API_KEY in Vercel Environment Variables for full AI chat—meanwhile you can ask me for a dua or a short story!',
    mood: 'smile',
    detectedLanguage: uiLanguage,
  };
}

export async function runChatCompletion(params: {
  message: string;
  language: Language;
  kidsMode: boolean;
  history: HistoryItem[];
}): Promise<{ reply: string; mood: VibeyMood; detectedLanguage: Language }> {
  const openRouterKey = getOpenRouterKey();
  const { message, language: uiLanguage, kidsMode, history } = params;

  if (!openRouterKey && !geminiFallbackAi) {
    return getLocalFallbackChatReply(message, uiLanguage);
  }

  const systemInstruction = [
    BASE_VIBEY_PROMPT,
    buildDuaKnowledgePrompt(uiLanguage),
    kidsMode
      ? 'KIDS MODE IS ACTIVE: Use extra simple, joyful, gentle words suitable for young children (ages 5-10), playful warmth, and short clear sentences.'
      : '',
    uiLanguage === 'ml'
      ? 'STRICT LANGUAGE RULE: The user is in MALAYALAM mode. Every conversational word, explanation, and dua translation MUST be 100% pure, natural, simple spoken Malayalam script (മലയാളം) ONLY, with ZERO English/Latin letters (A-Z, a-z). EXCEPTION FOR DUAS: When quoting or reciting an Islamic dua/dhikr, include the exact vowelled Arabic dua script itself so the Arabic voice engine recites it properly (do not write Arabic duas in English letters).'
      : 'STRICT LANGUAGE RULE: The user is in ENGLISH mode. Every conversational word, explanation, and dua translation MUST be 100% natural English ONLY, with ZERO Malayalam script. EXCEPTION FOR DUAS: When quoting or reciting an Islamic dua/dhikr, include the exact vowelled Arabic dua script itself so the Arabic voice engine recites it properly.',
    history.length > 0
      ? 'ONGOING DIALOGUE RULE: This is turn 2+ of the conversation. DO NOT start your reply with an opening salam greeting unless the user\'s latest message specifically gave you a salam greeting. Get straight into the answer, dua recitation, explanation, or helpful conversation.'
      : 'FIRST TURN RULE: You may greet with salam only on this first message.',
    `VARIETY RULE: Always give a fresh, unique response/story/example (never repeat an earlier story or phrase). Variation seed: ${Date.now()}-${Math.floor(Math.random() * 10000)}.`,
    'FORMAT INSTRUCTION: Respond strictly with a single valid JSON object (no markdown fences) containing fields: "reply" (your spoken response, plain readable text without markdown asterisks or bullet clutter; when sharing a dua, place the vowelled Arabic dua cleanly separated so speech synthesis alternates seamlessly between your voice and Arabic recitation), "mood" (one of: "happy", "wink", "surprised", "sad", "reading", "smile", "main" matching your emotional tone — use "reading" for stories, duas, or Islamic teachings, "sad" when comforting someone sad/stressed, "wink" for jokes/playfulness, "surprised" for fun facts, "happy" for excitement/gratitude, "smile" for gentle encouragement, "main" for casual chat), and "detectedLanguage" ("en" or "ml" matching the active mode).',
  ]
    .filter(Boolean)
    .join('\n\n');

  const userPromptText =
    uiLanguage === 'ml'
      ? `${message}\n\n[Reply in pure Malayalam script (മലയാളം) for all explanations/meanings, plus authentic vowelled Arabic script ONLY for recited duas/dhikr. Zero English/Latin letters.]`
      : `${message}\n\n[Reply in pure English for all explanations/meanings, plus authentic vowelled Arabic script ONLY for recited duas/dhikr. Zero Malayalam script.]`;

  const orMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [
    ...history.map((h) => ({
      role: (h.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: h.text,
    })),
    { role: 'user', content: userPromptText },
  ];

  const chatSchema = {
    type: 'object',
    properties: {
      reply: { type: 'string' },
      mood: {
        type: 'string',
        enum: ['happy', 'wink', 'surprised', 'sad', 'reading', 'smile', 'main'],
      },
      detectedLanguage: { type: 'string', enum: [uiLanguage] },
    },
    required: ['reply', 'mood', 'detectedLanguage'],
  };

  const callGeminiChat = async (promptOverride?: string) => {
    const transcript =
      history.length > 0
        ? `Recent conversation:\n${history
          .map((h) => `${h.role === 'user' ? 'User' : 'Vibey'}: ${h.text}`)
          .join('\n')}\n\nLatest message from User: ${promptOverride || userPromptText}`
        : promptOverride || userPromptText;
    return callGeminiFallback(systemInstruction, transcript, chatSchema);
  };

  let rawText: string;
  const openAiKey = getOpenAiKey();
  const preferGemini =
    Boolean(geminiFallbackAi) &&
    Date.now() >= geminiChatCooldownUntil &&
    (uiLanguage === 'ml' || exhaustedOpenRouterKeys.size > 0 || !openRouterKey);

  const callOpenAiChat = async (): Promise<string> => {
    if (!openAiKey) throw new Error('OpenAI key not configured');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openAiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'system', content: systemInstruction }, ...orMessages],
          temperature: 0.8,
          max_tokens: 900,
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => ({}))) as {
        choices?: Array<{ message?: { content?: string | null } }>;
        error?: { message?: string };
      };
      if (!res.ok) {
        throw Object.assign(new Error(data?.error?.message || `OpenAI HTTP ${res.status}`), {
          status: res.status,
        });
      }
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('Empty response from OpenAI');
      return text;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const providers: Array<() => Promise<string>> = [];
  if (preferGemini) {
    if (geminiFallbackAi) {
      providers.push(async () => {
        try {
          return await callGeminiChat();
        } catch (gemErr) {
          const status =
            typeof gemErr === 'object' && gemErr !== null && 'status' in gemErr
              ? Number((gemErr as { status?: number }).status)
              : 0;
          if (status === 429) {
            geminiChatCooldownUntil = Date.now() + 5 * 60 * 1000;
          }
          throw gemErr;
        }
      });
    }
    if (openRouterKey) {
      providers.push(() => callOpenRouter(openRouterKey, systemInstruction, orMessages));
    }
  } else {
    if (openRouterKey) {
      providers.push(() => callOpenRouter(openRouterKey, systemInstruction, orMessages));
    }
    if (geminiFallbackAi) {
      providers.push(async () => {
        try {
          return await callGeminiChat();
        } catch (gemErr) {
          const status =
            typeof gemErr === 'object' && gemErr !== null && 'status' in gemErr
              ? Number((gemErr as { status?: number }).status)
              : 0;
          if (status === 429) {
            geminiChatCooldownUntil = Date.now() + 5 * 60 * 1000;
          }
          throw gemErr;
        }
      });
    }
  }
  if (openAiKey) {
    providers.push(callOpenAiChat);
  }

  let lastProviderErr: unknown = null;
  rawText = '';
  for (const runProvider of providers) {
    try {
      rawText = await runProvider();
      if (rawText) break;
    } catch (err) {
      lastProviderErr = err;
    }
  }

  if (!rawText) {
    if (lastProviderErr) throw lastProviderErr;
    return getLocalFallbackChatReply(message, uiLanguage);
  }

  const parseChatPayload = (raw: string): { reply: string; mood: string } => {
    try {
      const obj = JSON.parse(extractJsonObject(raw));
      return {
        reply: String(obj.reply || raw),
        mood: String(obj.mood || 'main'),
      };
    } catch {
      return { reply: raw, mood: 'main' };
    }
  };

  let parsed = parseChatPayload(rawText);

  if (!isPureLanguageText(parsed.reply, uiLanguage, true)) {
    const rewritePrompt =
      uiLanguage === 'ml'
        ? `Rewrite the following reply so all explanations/meanings are 100% pure Malayalam script (മലയാളം) ONLY (zero English/Latin letters A-Z, a-z), while keeping any authentic Arabic dua text in Arabic script untouched.\n\nUser asked: ${message}\nDraft reply: ${parsed.reply}`
        : `Rewrite the following reply so all explanations/meanings are 100% pure English ONLY (zero Malayalam script), while keeping any authentic Arabic dua text in Arabic script untouched.\n\nUser asked: ${message}\nDraft reply: ${parsed.reply}`;
    try {
      const correctedRaw = geminiFallbackAi
        ? await callGeminiChat(rewritePrompt)
        : openRouterKey
          ? await callOpenRouter(openRouterKey, systemInstruction, [
            { role: 'user', content: rewritePrompt },
          ])
          : '';
      if (correctedRaw) {
        const corrected = parseChatPayload(correctedRaw);
        if (isPureLanguageText(corrected.reply, uiLanguage, true) || parsed.reply.trim().length === 0) {
          parsed = corrected;
        }
      }
    } catch {
      // Keep best available reply if rewrite fails
    }
  }

  const validMoods = new Set<VibeyMood>([
    'happy',
    'wink',
    'surprised',
    'sad',
    'reading',
    'smile',
    'main',
  ]);
  const mood: VibeyMood = validMoods.has(parsed.mood as VibeyMood)
    ? (parsed.mood as VibeyMood)
    : 'main';

  const userSaidSalam = /\b(assalamu|salam|salaam)\b|അസ്സലാമു|സലാം/i.test(message);
  let replyText = parsed.reply;
  if (history.length > 0 && !userSaidSalam) {
    replyText = replyText
      .replace(/^(?:assalamu\s+alaikum(?:\s+wa\s+rahmatullahi\s+wa\s+barakatuh)?[!.,\s]*)+/i, '')
      .replace(/^(?:അസ്സലാമു\s+അലൈക്കും(?:\s+വറഹ്മത്തുല്ലാഹി\s+വബറകാതുഹു)?[!.,\s]*)+/u, '')
      .trim();
    if (replyText && /^[a-z]/.test(replyText)) {
      replyText = replyText.charAt(0).toUpperCase() + replyText.slice(1);
    }
  }

  return {
    reply: replyText || parsed.reply,
    mood,
    detectedLanguage: uiLanguage,
  };
}

const VALID_VIBEY_STATES = new Set<VibeyState>([
  'idle',
  'listening',
  'thinking',
  'talking',
  'happy',
  'poked',
  'sleepy',
]);

const VALID_VIBEY_MOODS = new Set<VibeyMood>([
  'main',
  'standing',
  'listening',
  'happy',
  'surprised',
  'wink',
  'sad',
  'smile',
  'reading',
  'cozy',
  'sleeping',
]);

/** Creates and configures the Express API app without binding a port. */
export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  let hardwareState: HardwareStateSnapshot = {
    vibeyState: 'idle',
    mood: 'main',
    language: 'en',
    kidsMode: false,
    isMuted: false,
    micLevel: 0,
    talkPulse: 0,
    bubbleText: null,
    actuator: computeHardwareActuatorState('idle', 'main', false),
    approachingPrayer: null,
    device: null,
    updatedAt: Date.now(),
  };
  let pendingSpeechId = 0;
  let pendingSpeechWav: Buffer | null = null;
  const hardwareSseClients = new Set<express.Response>();

  const broadcastHardware = (eventName: string, payload: unknown) => {
    const packet = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of hardwareSseClients) {
      try {
        client.write(packet);
      } catch {
        hardwareSseClients.delete(client);
      }
    }
  };

  const updateHardwareState = (patch: Partial<HardwareStateSnapshot>) => {
    const nextState =
      patch.vibeyState && VALID_VIBEY_STATES.has(patch.vibeyState)
        ? patch.vibeyState
        : hardwareState.vibeyState;
    const nextMood =
      patch.mood && VALID_VIBEY_MOODS.has(patch.mood) ? patch.mood : hardwareState.mood;
    const nextMuted = typeof patch.isMuted === 'boolean' ? patch.isMuted : hardwareState.isMuted;

    hardwareState = {
      ...hardwareState,
      ...patch,
      vibeyState: nextState,
      mood: nextMood,
      isMuted: nextMuted,
      actuator: computeHardwareActuatorState(nextState, nextMood, nextMuted),
      updatedAt: Date.now(),
    };
    broadcastHardware('state', hardwareState);
    serialBridge.sendState(hardwareState);
    return hardwareState;
  };

  const applyHardwareEvent = (eventPayload: HardwareEventPayload) => {
    const patch: Partial<HardwareStateSnapshot> = {};
    if (eventPayload.deviceId) {
      patch.device = {
        deviceId: eventPayload.deviceId,
        firmware: eventPayload.firmware,
        battery: eventPayload.battery,
        lastSeenAt: Date.now(),
      };
    }
    if (eventPayload.type === 'set_language' && eventPayload.language) {
      patch.language = eventPayload.language;
    }
    if (eventPayload.type === 'set_kids_mode' && typeof eventPayload.kidsMode === 'boolean') {
      patch.kidsMode = eventPayload.kidsMode;
    }
    if (eventPayload.type === 'set_mute' && typeof eventPayload.isMuted === 'boolean') {
      patch.isMuted = eventPayload.isMuted;
    }
    if (eventPayload.type === 'poke') {
      patch.vibeyState = 'poked';
      patch.mood = 'happy';
    } else if (eventPayload.type === 'wake') {
      patch.vibeyState = 'idle';
      patch.mood = 'main';
    }

    if (Object.keys(patch).length > 0) {
      updateHardwareState(patch);
    }

    if (eventPayload.type !== 'heartbeat') {
      broadcastHardware('hardware_event', eventPayload);
    }
  };

  const serialBridge = new Esp32SerialBridge({
    onHardwareEvent: (eventPayload) => {
      applyHardwareEvent(eventPayload);
    },
    onStatusChange: (status) => {
      if (status.device) {
        hardwareState = {
          ...hardwareState,
          device: status.device,
          updatedAt: Date.now(),
        };
      }
      broadcastHardware('serial_status', status);
    },
    getLatestSnapshot: () => hardwareState,
    onAudioComplete: async (pcmBuffer, sampleRate, audioLang) => {
      const lang: Language = audioLang || hardwareState.language;
      const kidsMode = hardwareState.kidsMode;
      let wavBuf: Buffer | null = wrapPcmAsWavBuffer(pcmBuffer, sampleRate, 1, 16);
      let spkPcm: Buffer | null = null;
      try {
        console.log(`[SERIAL AUDIO] Processing ${pcmBuffer.length} bytes at ${sampleRate} Hz (lang=${lang})`);
        updateHardwareState({ vibeyState: 'thinking', mood: 'standing', language: lang });
        const wavBase64 = wavBuf.toString('base64');
        wavBuf = null;

        const stt = await transcribeSpeechAudio(wavBase64, 'audio/wav', lang);
        const transcript = (stt.text || '').trim();
        console.log(`[SERIAL AUDIO] Transcript: "${transcript}"`);
        if (!transcript) {
          updateHardwareState({ vibeyState: 'idle', mood: 'main' });
          return;
        }

        const chat = await runChatCompletion({
          message: transcript.slice(0, 1500),
          language: lang,
          kidsMode,
          history: [],
        });

        broadcastHardware('serial_turn', {
          transcript,
          reply: chat.reply,
          mood: chat.mood,
          detectedLanguage: chat.detectedLanguage,
          timestamp: Date.now(),
        });

        if (!hardwareState.isMuted) {
          const tts = await synthesizeSpeechAudio(chat.reply, chat.detectedLanguage);
          const norm = await normalizeTtsAudioToPcm(tts.audioBase64, tts.mimeType);
          spkPcm = resampleMonoPcm(norm.pcmBuffer, norm.sampleRate, 8000);
          updateHardwareState({
            vibeyState: 'talking',
            mood: chat.mood,
            language: chat.detectedLanguage,
            bubbleText: chat.reply,
          });
          await serialBridge.streamSpeakerPcm(spkPcm, 8000);
        }

        updateHardwareState({
          vibeyState: 'idle',
          mood: chat.mood,
          language: chat.detectedLanguage,
          bubbleText: chat.reply,
        });
      } catch (err) {
        console.error('[SERIAL AUDIO] Turn failed:', err instanceof Error ? err.message : err);
        updateHardwareState({ vibeyState: 'idle', mood: 'sad' });
      } finally {
        wavBuf = null;
        spkPcm = null;
      }
    },
  });

  // Do not auto-grab COM9 on startup: Wi-Fi firmware (vibey_esp32_wifi_ws.ino) uses Render WSS,
  // and auto-opening COM9 can hijack Serial Monitor or break wireless routing on localhost.
  // Users can still connect explicitly via Settings -> USB Cable (COM).

  app.use('/api/hardware', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (_req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      open_router_configured: Boolean(getOpenRouterKey()),
      vibey_ls_configured: Boolean(getVibeyLsKey()),
      gemini_tts_configured: Boolean(geminiAudioAi),
      sarvam_configured: Boolean(getSarvamKey()),
      google_tts_configured: Boolean(getGoogleTtsKey()),
      openai_tts_configured: Boolean(getOpenAiKey()),
      hardware: {
        streamClients: hardwareSseClients.size,
        device: hardwareState.device,
      },
    });
  });

  app.get('/api/settings/lock-status', (_req, res) => {
    res.json({
      lockedByDefault: true,
      usingDefaultPassword: !(process.env.VIBEY_SETTINGS_PASSWORD || '').trim(),
    });
  });

  app.post('/api/settings/verify-password', (req, res) => {
    const provided = typeof req.body?.password === 'string' ? req.body.password : '';
    const expected = (process.env.VIBEY_SETTINGS_PASSWORD || '').trim() || 'vibey123';
    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    const matches = a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
    if (!matches) {
      res.status(401).json({ ok: false, error: 'Incorrect settings password.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/hardware/state', (_req, res) => {
    res.json({
      ...hardwareState,
      pendingSpeechId,
    });
  });

  app.post('/api/hardware/speak', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const lang: SpeechLanguage =
      req.body?.language === 'ar' ? 'ar' : req.body?.language === 'ml' ? 'ml' : 'en';
    if (!text) {
      res.status(400).json({ error: 'Text is required.' });
      return;
    }

    const wsRelayUrl = (process.env.VIBEY_WS_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    const deviceToken = (process.env.VIBEY_DEVICE_TOKEN || '').trim();
    if (wsRelayUrl && deviceToken) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      try {
        const relayRes = await fetch(`${wsRelayUrl}/api/speak`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${deviceToken}`,
          },
          body: JSON.stringify({ text, language: lang }),
          signal: controller.signal,
        });
        const relayData = (await relayRes.json().catch(() => ({}))) as Record<string, unknown>;
        if (!relayRes.ok) {
          res.status(relayRes.status).json({
            ok: false,
            error:
              typeof relayData.error === 'string'
                ? relayData.error
                : `Render WS relay returned HTTP ${relayRes.status}`,
          });
          return;
        }
        updateHardwareState({ vibeyState: 'talking', bubbleText: text });
        res.json({ ...relayData, relayedToRender: true });
        return;
      } catch (err: unknown) {
        res.status(502).json({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to reach Render WebSocket relay.',
        });
        return;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    if (process.env.VERCEL && (!wsRelayUrl || !deviceToken)) {
      res.status(503).json({
        ok: false,
        error:
          'Vercel is missing VIBEY_WS_PUBLIC_URL or VIBEY_DEVICE_TOKEN to relay speech to the Render ESP32 server.',
      });
      return;
    }

    try {
      const audio = await synthesizeSpeechAudio(text, lang);
      const norm = await normalizeTtsAudioToPcm(audio.audioBase64, audio.mimeType);
      const pcm44k = resampleMonoPcm(norm.pcmBuffer, norm.sampleRate, 44100);
      pendingSpeechWav = wrapPcmAsWavBuffer(pcm44k, 44100, 1, 16);
      pendingSpeechId += 1;
      updateHardwareState({ vibeyState: 'talking', bubbleText: text });
      console.log(`[ESP32-SPK] Queued speech #${pendingSpeechId} (${pendingSpeechWav.length} bytes @ 44100 Hz)`);
      res.json({ ok: true, pendingSpeechId, bytes: pendingSpeechWav.length, sampleRate: 44100 });
    } catch (err: unknown) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to synthesize WAV speech.',
      });
    }
  });

  app.post('/api/hardware/volume', async (req, res) => {
    const raw = Number(req.body?.volume);
    if (!Number.isFinite(raw)) {
      res.status(400).json({ ok: false, error: 'Volume (0-100) is required.' });
      return;
    }
    const volume = Math.max(0, Math.min(100, Math.round(raw)));
    const wsRelayUrl = (process.env.VIBEY_WS_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    const deviceToken = (process.env.VIBEY_DEVICE_TOKEN || '').trim();
    if (!wsRelayUrl || !deviceToken) {
      res.status(503).json({
        ok: false,
        volume,
        error: 'Render relay env vars (VIBEY_WS_PUBLIC_URL / VIBEY_DEVICE_TOKEN) are not set.',
      });
      return;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      const relayRes = await fetch(`${wsRelayUrl}/api/volume`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${deviceToken}`,
        },
        body: JSON.stringify({ volume }),
        signal: controller.signal,
      });
      const data = (await relayRes.json().catch(() => ({}))) as Record<string, unknown>;
      res.status(relayRes.status).json(data);
    } catch (err: unknown) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to update ESP32 volume.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  app.get('/api/hardware/speech-audio', (_req, res) => {
    if (!pendingSpeechWav || pendingSpeechWav.length < 44) {
      res.status(404).json({ error: 'No pending speech audio.' });
      return;
    }
    const wavBuf = pendingSpeechWav;
    console.log(`[ESP32-SPK] Serving speech #${pendingSpeechId} (${wavBuf.length} bytes) to ESP32`);
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(wavBuf.length));
    res.send(wavBuf);
    if (hardwareState.vibeyState === 'talking') {
      updateHardwareState({ vibeyState: 'idle' });
    }
  });

  app.post('/api/hardware/state', (req, res) => {
    const body = req.body ?? {};
    const updated = updateHardwareState({
      vibeyState: VALID_VIBEY_STATES.has(body.vibeyState) ? body.vibeyState : undefined,
      mood: VALID_VIBEY_MOODS.has(body.mood) ? body.mood : undefined,
      language: body.language === 'ml' ? 'ml' : body.language === 'en' ? 'en' : undefined,
      kidsMode: typeof body.kidsMode === 'boolean' ? body.kidsMode : undefined,
      isMuted: typeof body.isMuted === 'boolean' ? body.isMuted : undefined,
      micLevel: typeof body.micLevel === 'number' ? body.micLevel : undefined,
      talkPulse: typeof body.talkPulse === 'number' ? body.talkPulse : undefined,
      bubbleText:
        typeof body.bubbleText === 'string' || body.bubbleText === null
          ? body.bubbleText
          : undefined,
      approachingPrayer:
        body.approachingPrayer === null ||
          (typeof body.approachingPrayer === 'object' && body.approachingPrayer !== null)
          ? body.approachingPrayer
          : undefined,
    });
    res.json(updated);
  });

  app.get('/api/hardware/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    hardwareSseClients.add(res);
    res.write(`event: state\ndata: ${JSON.stringify(hardwareState)}\n\n`);
    res.write(`event: serial_status\ndata: ${JSON.stringify(serialBridge.getStatus())}\n\n`);

    const keepalive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepalive);
        hardwareSseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepalive);
      hardwareSseClients.delete(res);
    });
  });

  app.post('/api/hardware/event', (req, res) => {
    const body = (req.body ?? {}) as Partial<HardwareEventPayload>;
    const validEvents = new Set([
      'poke',
      'wake',
      'mic_toggle',
      'play_cute_voice',
      'set_language',
      'set_kids_mode',
      'set_mute',
      'heartbeat',
    ]);

    if (!body.type || !validEvents.has(body.type)) {
      res.status(400).json({ error: 'Invalid hardware event type.' });
      return;
    }

    const eventPayload: HardwareEventPayload = {
      type: body.type,
      deviceId: typeof body.deviceId === 'string' ? body.deviceId.slice(0, 64) : undefined,
      firmware: typeof body.firmware === 'string' ? body.firmware.slice(0, 32) : undefined,
      battery: typeof body.battery === 'number' ? body.battery : undefined,
      language: body.language === 'ml' ? 'ml' : body.language === 'en' ? 'en' : undefined,
      kidsMode: typeof body.kidsMode === 'boolean' ? body.kidsMode : undefined,
      isMuted: typeof body.isMuted === 'boolean' ? body.isMuted : undefined,
      timestamp: Date.now(),
    };

    applyHardwareEvent(eventPayload);

    res.json({ ok: true, event: eventPayload, state: hardwareState });
  });

  app.get('/api/hardware/serial/ports', async (_req, res) => {
    try {
      const ports = await serialBridge.listPorts();
      res.json({ ports });
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list serial ports.' });
    }
  });

  app.get('/api/hardware/serial/status', (_req, res) => {
    res.json(serialBridge.getStatus());
  });

  app.post('/api/hardware/serial/connect', async (req, res) => {
    const body = req.body ?? {};
    const port = typeof body.port === 'string' ? body.port.trim() : undefined;
    const baudRate =
      typeof body.baudRate === 'number' && Number.isFinite(body.baudRate) && body.baudRate > 0
        ? body.baudRate
        : DEFAULT_SERIAL_BAUD;
    const autoConnect = typeof body.autoConnect === 'boolean' ? body.autoConnect : undefined;

    try {
      const status = await serialBridge.connect(port, baudRate, autoConnect);
      res.json(status);
    } catch (err: unknown) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Failed to connect to serial device.',
        status: serialBridge.getStatus(),
      });
    }
  });

  app.post('/api/hardware/serial/disconnect', async (_req, res) => {
    try {
      const status = await serialBridge.disconnect(true);
      res.json(status);
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to disconnect.' });
    }
  });

  app.post('/api/hardware/serial/auto-connect', (req, res) => {
    const body = req.body ?? {};
    const enabled = Boolean(body.autoConnect);
    const preferredPort = typeof body.preferredPort === 'string' ? body.preferredPort.trim() : undefined;
    serialBridge.setAutoConnect(enabled, preferredPort);
    res.json(serialBridge.getStatus());
  });

  app.post('/api/hardware/serial/ping', (_req, res) => {
    const sent = serialBridge.sendPing();
    if (!sent) {
      res.status(409).json({ error: 'Physical device is not connected.', status: serialBridge.getStatus() });
      return;
    }
    res.json({ ok: true, status: serialBridge.getStatus() });
  });

  app.post('/api/hardware/serial/speak', async (req, res) => {
    if (!serialBridge.getStatus().connected) {
      res.status(409).json({ error: 'USB serial device is not connected.' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const lang: SpeechLanguage =
      req.body?.language === 'ar' ? 'ar' : req.body?.language === 'ml' ? 'ml' : 'en';
    if (!text) {
      res.status(400).json({ error: 'Text is required.' });
      return;
    }

    let spkPcm: Buffer | null = null;
    try {
      const tts = await synthesizeSpeechAudio(text, lang);
      const norm = await normalizeTtsAudioToPcm(tts.audioBase64, tts.mimeType);
      spkPcm = resampleMonoPcm(norm.pcmBuffer, norm.sampleRate, 8000);
      await serialBridge.streamSpeakerPcm(spkPcm, 8000);
      res.json({ ok: true, sampleRate: 8000, bytes: spkPcm.length });
    } catch (err: unknown) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to stream speech to ESP32.',
      });
    } finally {
      spkPcm = null;
    }
  });

  app.post('/api/hardware/serial/mic', (req, res) => {
    if (!serialBridge.getStatus().connected) {
      res.status(409).json({ error: 'USB serial device is not connected.' });
      return;
    }
    const action = req.body?.action === 'stop' ? 'stop' : 'start';
    const lang: Language = req.body?.language === 'ml' ? 'ml' : 'en';
    const sent = serialBridge.sendMicCommand(action, lang);
    if (!sent) {
      res.status(409).json({ error: 'Failed to send mic command to ESP32.' });
      return;
    }
    updateHardwareState({
      vibeyState: action === 'start' ? 'listening' : 'thinking',
      mood: action === 'start' ? 'listening' : 'standing',
      language: lang,
    });
    res.json({ ok: true, action });
  });

  app.post('/api/hardware/converse', async (req, res) => {
    const body = req.body ?? {};
    const lang: Language = body.language === 'ml' ? 'ml' : hardwareState.language;
    const kidsMode = typeof body.kidsMode === 'boolean' ? body.kidsMode : hardwareState.kidsMode;
    const includeAudio = body.includeAudio !== false;

    try {
      let transcript = typeof body.text === 'string' ? body.text.trim() : '';

      if (!transcript && typeof body.audioBase64 === 'string' && body.audioBase64.trim()) {
        updateHardwareState({ vibeyState: 'thinking', mood: 'standing', language: lang, kidsMode });
        const stt = await transcribeSpeechAudio(
          body.audioBase64.trim(),
          typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm',
          lang
        );
        transcript = stt.text;
      }

      if (!transcript) {
        res.status(400).json({
          error:
            lang === 'ml'
              ? 'ഓഡിയോയോ ടെക്സ്റ്റോ ആവശ്യമാണ്.'
              : 'Either text or audioBase64 is required.',
        });
        return;
      }

      updateHardwareState({ vibeyState: 'thinking', mood: 'standing', language: lang, kidsMode });
      const rawHistory: unknown[] = Array.isArray(body.history) ? body.history : [];
      const history: HistoryItem[] = rawHistory
        .slice(-10)
        .filter(
          (item): item is HistoryItem =>
            typeof item === 'object' &&
            item !== null &&
            ((item as HistoryItem).role === 'user' || (item as HistoryItem).role === 'vibey') &&
            typeof (item as HistoryItem).text === 'string' &&
            (item as HistoryItem).text.trim().length > 0
        )
        .map((item) => ({
          role: item.role,
          text: item.text.trim().slice(0, 800),
        }));

      const chat = await runChatCompletion({
        message: transcript.slice(0, 1500),
        language: lang,
        kidsMode,
        history,
      });

      const wantWav = body.outputFormat === 'wav' || body.audioFormat === 'wav';
      const streamOnly = body.streamOnly === true;
      let audio: { audioBase64: string; mimeType: string } | null = null;
      if (includeAudio && !hardwareState.isMuted) {
        if (streamOnly) {
          const ttsAudio = await synthesizeSpeechAudio(chat.reply, chat.detectedLanguage);
          const norm = await normalizeTtsAudioToPcm(ttsAudio.audioBase64, ttsAudio.mimeType);
          pendingSpeechWav = wrapPcmAsWavBuffer(norm.pcmBuffer, norm.sampleRate, 1, 16);
          pendingSpeechId += 1;
        } else {
          audio = await synthesizeSpeechAudio(chat.reply, chat.detectedLanguage);
          if (wantWav) {
            const norm = await normalizeTtsAudioToPcm(audio.audioBase64, audio.mimeType);
            const wavBuf = wrapPcmAsWavBuffer(norm.pcmBuffer, norm.sampleRate, 1, 16);
            audio = { audioBase64: wavBuf.toString('base64'), mimeType: 'audio/wav' };
          }
        }
      }

      broadcastHardware('serial_turn', {
        transcript,
        reply: chat.reply,
        mood: chat.mood,
        detectedLanguage: chat.detectedLanguage,
        timestamp: Date.now(),
      });

      const snapshot = updateHardwareState({
        vibeyState: audio || streamOnly ? 'talking' : 'idle',
        mood: chat.mood,
        language: chat.detectedLanguage,
        bubbleText: chat.reply,
      });

      res.json({
        transcript,
        reply: chat.reply,
        mood: chat.mood,
        detectedLanguage: chat.detectedLanguage,
        actuator: snapshot.actuator,
        pendingSpeechId: streamOnly ? pendingSpeechId : undefined,
        audioBase64: audio?.audioBase64 ?? null,
        mimeType: audio?.mimeType ?? null,
      });
    } catch (err: unknown) {
      console.error('Error in /api/hardware/converse:', err);
      updateHardwareState({ vibeyState: 'idle', mood: 'sad' });
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: err instanceof Error ? err.message : 'Hardware conversation request failed.',
      });
    }
  });

  app.post(
    '/api/hardware/converse-raw',
    express.raw({ type: ['audio/wav', 'application/octet-stream'], limit: '2mb' }),
    async (req, res) => {
      const lang: Language = req.query.language === 'ml' ? 'ml' : hardwareState.language;
      const kidsMode = hardwareState.kidsMode;
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

      if (rawBody.length < 44) {
        res.status(400).json({ error: 'Valid WAV audio body is required.' });
        return;
      }

      try {
        console.log(`[ESP32-RAW] Received ${rawBody.length} bytes WAV (lang=${lang})`);
        updateHardwareState({ vibeyState: 'thinking', mood: 'standing', language: lang, kidsMode });

        const stt = await transcribeSpeechAudio(rawBody.toString('base64'), 'audio/wav', lang);
        const transcript = (stt.text || '').trim();
        console.log(`[ESP32-RAW] Transcript: "${transcript}"`);

        if (!transcript) {
          updateHardwareState({ vibeyState: 'idle', mood: 'main' });
          res.status(400).json({ error: 'Could not detect speech in audio.' });
          return;
        }

        const chat = await runChatCompletion({
          message: transcript.slice(0, 1500),
          language: lang,
          kidsMode,
          history: [],
        });

        const tts = await synthesizeSpeechAudio(chat.reply, chat.detectedLanguage);
        const norm = await normalizeTtsAudioToPcm(tts.audioBase64, tts.mimeType);
        pendingSpeechWav = wrapPcmAsWavBuffer(norm.pcmBuffer, norm.sampleRate, 1, 16);
        pendingSpeechId += 1;

        broadcastHardware('serial_turn', {
          transcript,
          reply: chat.reply,
          mood: chat.mood,
          detectedLanguage: chat.detectedLanguage,
          timestamp: Date.now(),
        });

        updateHardwareState({
          vibeyState: 'talking',
          mood: chat.mood,
          language: chat.detectedLanguage,
          bubbleText: chat.reply,
        });

        res.json({
          transcript,
          reply: chat.reply,
          mood: chat.mood,
          detectedLanguage: chat.detectedLanguage,
          pendingSpeechId,
        });
      } catch (err: unknown) {
        console.error('Error in /api/hardware/converse-raw:', err);
        updateHardwareState({ vibeyState: 'idle', mood: 'sad' });
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Raw audio conversation failed.',
        });
      }
    }
  );

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const lang: SpeechLanguage =
      req.body?.language === 'ar' ? 'ar' : req.body?.language === 'ml' ? 'ml' : 'en';
    const voice = typeof req.body?.voice === 'string' ? req.body.voice : undefined;
    const rawFormat = req.query.format === 'raw' || req.body?.format === 'raw';

    try {
      const audio = await synthesizeSpeechAudio(rawText, lang, voice);
      const hasWsRelay = Boolean((process.env.VIBEY_WS_PUBLIC_URL || '').trim());
      if (!hasWsRelay && hardwareState.device && Date.now() - hardwareState.device.lastSeenAt < 30000) {
        void normalizeTtsAudioToPcm(audio.audioBase64, audio.mimeType)
          .then((norm) => {
            const pcm44k = resampleMonoPcm(norm.pcmBuffer, norm.sampleRate, 44100);
            pendingSpeechWav = wrapPcmAsWavBuffer(pcm44k, 44100, 1, 16);
            pendingSpeechId += 1;
            console.log(`[ESP32-SPK] Auto-queued /api/tts #${pendingSpeechId} (${pendingSpeechWav.length} bytes @ 44100 Hz)`);
          })
          .catch(() => {});
      }
      if (rawFormat) {
        const buf = Buffer.from(audio.audioBase64, 'base64');
        res.setHeader('Content-Type', audio.mimeType);
        res.setHeader('Content-Length', String(buf.length));
        res.send(buf);
        return;
      }
      res.json(audio);
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 502;
      const details =
        typeof err === 'object' && err !== null && 'details' in err
          ? String((err as { details?: string }).details)
          : undefined;
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: err instanceof Error ? err.message : 'TTS failed.',
        ...(details ? { details } : {}),
      });
    }
  });

  app.get('/api/tts/raw', async (req, res) => {
    const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Query parameter text is required.' });
      return;
    }
    const lang: SpeechLanguage =
      req.query.lang === 'ar' || req.query.language === 'ar'
        ? 'ar'
        : req.query.lang === 'ml' || req.query.language === 'ml'
          ? 'ml'
          : 'en';
    const voice = typeof req.query.voice === 'string' ? req.query.voice : undefined;

    try {
      const audio = await synthesizeSpeechAudio(rawText, lang, voice);
      if (req.query.format === 'wav') {
        const norm = await normalizeTtsAudioToPcm(audio.audioBase64, audio.mimeType);
        const wavBuf = wrapPcmAsWavBuffer(norm.pcmBuffer, norm.sampleRate, 1, 16);
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Content-Length', String(wavBuf.length));
        res.send(wavBuf);
        return;
      }
      const buf = Buffer.from(audio.audioBase64, 'base64');
      res.setHeader('Content-Type', audio.mimeType);
      res.setHeader('Content-Length', String(buf.length));
      res.send(buf);
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 502;
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: err instanceof Error ? err.message : 'TTS failed.',
      });
    }
  });

  app.post('/api/transcribe', async (req, res) => {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    if (!audioBase64) {
      res.status(400).json({ error: 'Audio data is required.' });
      return;
    }

    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
    const lang: Language = req.body?.language === 'ml' ? 'ml' : 'en';

    try {
      const result = await transcribeSpeechAudio(audioBase64, mimeType, lang);
      res.json(result);
    } catch (err: unknown) {
      console.error('Error in /api/transcribe:', err);
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error:
          lang === 'ml'
            ? 'ശബ്ദം ഇപ്പോൾ മനസ്സിലാക്കാൻ കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും ശ്രമിക്കൂ.'
            : 'Could not transcribe audio right now.',
      });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body ?? {};
    const uiLanguage: Language = body.language === 'ml' ? 'ml' : 'en';

    try {
      const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
      if (!rawMessage) {
        res.status(400).json({
          error:
            uiLanguage === 'ml'
              ? 'ആദ്യം ഒരു സന്ദേശം പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ.'
              : 'Please say or type a message first.',
        });
        return;
      }
      const message = rawMessage.slice(0, 1500);
      const kidsMode = Boolean(body.kidsMode);
      const rawHistory: unknown[] = Array.isArray(body.history) ? body.history : [];
      const history: HistoryItem[] = rawHistory
        .slice(-10)
        .filter(
          (item): item is HistoryItem =>
            typeof item === 'object' &&
            item !== null &&
            ((item as HistoryItem).role === 'user' || (item as HistoryItem).role === 'vibey') &&
            typeof (item as HistoryItem).text === 'string' &&
            (item as HistoryItem).text.trim().length > 0
        )
        .map((item) => ({
          role: item.role,
          text: item.text.trim().slice(0, 800),
        }));

      const result = await runChatCompletion({
        message,
        language: uiLanguage,
        kidsMode,
        history,
      });

      // Speculatively pre-warm TTS for the first segment so browser /api/tts hits in-flight/cache
      const firstSeg = extractFirstSpeechSegment(result.reply, result.detectedLanguage);
      if (firstSeg) {
        void synthesizeSpeechAudio(firstSeg.text, firstSeg.lang).catch(() => { });
      }

      res.json(result);
    } catch (err: unknown) {
      console.error('Error in /api/chat:', err);
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      const msg =
        status === 429
          ? uiLanguage === 'ml'
            ? 'vibey ഇപ്പോൾ അല്പം തിരക്കിലാണ്. ദയവായി കുറച്ചു കഴിഞ്ഞു വീണ്ടും ശ്രമിക്കൂ!'
            : 'Vibey is a little busy right now. Please try again in a moment!'
          : uiLanguage === 'ml'
            ? 'ക്ഷമിക്കണം, vibeyക്ക് ഇപ്പോൾ ബന്ധപ്പെടാൻ കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും ശ്രമിക്കൂ!'
            : 'Oops, Vibey could not connect right now. Please try again!';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg });
    }
  });

  app.get('/api/daily-reminder', async (req, res) => {
    const lang: 'en' | 'ml' = req.query.lang === 'ml' ? 'ml' : 'en';
    const forceRefresh = req.query.refresh === '1';
    const today = getTodayDateString();
    const cacheKey = `${today}_${lang}`;

    if (!forceRefresh && reminderCache.has(cacheKey)) {
      res.json(reminderCache.get(cacheKey));
      return;
    }

    const openRouterKey = getOpenRouterKey();
    if (!openRouterKey && !geminiFallbackAi) {
      const entry = getBuiltInDailyReminder(lang, today);
      reminderCache.set(cacheKey, entry);
      res.json(entry);
      return;
    }

    const freshSeed = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    try {
      const prompt =
        lang === 'ml'
          ? `Today is ${today} (refresh #${freshSeed}). As Vibey, create one brand-new, short, uplifting Islamic reminder in 100% pure, natural Malayalam script (മലയാളം) ONLY about either dua, kindness, gratitude, honesty, or patience — make it different every time. Keep it warm, authentic, and family-friendly (1-2 short sentences). Never invent hadith or verses; only share well-known authentic reminders or short authentic dhikr/dua. Respond strictly in JSON with keys: "title" (100% Malayalam script only, zero English letters), "reminder" (100% Malayalam script only, zero English letters), "arabicOrPhrase" (short dhikr in Malayalam script only, e.g. "അൽഹംദുലില്ലാഹ്" or "സുബ്ഹാനല്ലാഹ്" — NEVER English/Latin letters, Arabic script, Bengali, or other scripts), "topic" ("dua" | "kindness" | "gratitude").`
          : `Today is ${today} (refresh #${freshSeed}). As Vibey, create one brand-new, short, uplifting Islamic reminder in 100% pure conversational English ONLY about either dua, kindness, gratitude, honesty, or patience — make it different every time. Keep it concise, authentic, and family-friendly (1-2 short sentences). Never invent hadith or verses; only share well-known authentic reminders or short authentic dhikr/dua. Respond strictly in JSON with keys: "title" (English only), "reminder" (English only), "arabicOrPhrase" (short English transliterated dhikr such as "Alhamdulillah" or "SubhanAllah" — never Malayalam or Arabic script), "topic" ("dua" | "kindness" | "gratitude").`;

      const reminderSchema = {
        type: 'object',
        properties: {
          title: { type: 'string' },
          reminder: { type: 'string' },
          arabicOrPhrase: { type: 'string' },
          topic: { type: 'string', enum: ['dua', 'kindness', 'gratitude'] },
        },
        required: ['title', 'reminder', 'arabicOrPhrase', 'topic'],
      };

      const isValidReminder = (obj: Record<string, unknown>) =>
        isPureLanguageText(String(obj.title || ''), lang, false) &&
        isPureLanguageText(String(obj.reminder || ''), lang, false) &&
        isPureLanguageText(String(obj.arabicOrPhrase || ''), lang, false);

      let parsed: Record<string, unknown>;
      if (openRouterKey) {
        try {
          const rawText = await callOpenRouter(openRouterKey, BASE_VIBEY_PROMPT, [
            { role: 'user', content: prompt },
          ]);
          parsed = JSON.parse(extractJsonObject(rawText));
          if (!isValidReminder(parsed) && geminiFallbackAi) {
            const fallbackRaw = await callGeminiFallback(BASE_VIBEY_PROMPT, prompt, reminderSchema);
            parsed = JSON.parse(extractJsonObject(fallbackRaw));
          }
        } catch (orErr) {
          if (!geminiFallbackAi) throw orErr;
          const fallbackRaw = await callGeminiFallback(BASE_VIBEY_PROMPT, prompt, reminderSchema);
          parsed = JSON.parse(extractJsonObject(fallbackRaw));
        }
      } else {
        const fallbackRaw = await callGeminiFallback(BASE_VIBEY_PROMPT, prompt, reminderSchema);
        parsed = JSON.parse(extractJsonObject(fallbackRaw));
      }

      const defaultPhrase = lang === 'ml' ? 'അൽഹംദുലില്ലാഹ്' : 'Alhamdulillah';
      const rawPhrase = String(parsed.arabicOrPhrase || defaultPhrase);
      const safePhrase = isPureLanguageText(rawPhrase, lang, false) ? rawPhrase : defaultPhrase;

      const entry: DailyReminderCacheEntry = {
        date: today,
        language: lang,
        title: String(parsed.title || (lang === 'ml' ? 'ഇന്നത്തെ സന്ദേശം' : "Today's Reminder")),
        reminder: String(parsed.reminder || ''),
        arabicOrPhrase: safePhrase,
        topic:
          parsed.topic === 'dua' || parsed.topic === 'kindness' || parsed.topic === 'gratitude'
            ? parsed.topic
            : 'gratitude',
      };

      reminderCache.set(cacheKey, entry);
      res.json(entry);
    } catch (err: unknown) {
      console.error('Error in /api/daily-reminder, using built-in fallback:', err);
      const fallbackEntry = getBuiltInDailyReminder(lang, today);
      reminderCache.set(cacheKey, fallbackEntry);
      res.json(fallbackEntry);
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  const server = http.createServer(app);
  let vite: { middlewares: express.RequestHandler; close: () => Promise<void> } | null = null;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        ws: process.env.DISABLE_HMR !== 'true' ? { server } : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const maxAttempts = hasExplicitPort ? 1 : 10;
  const activePort = await listenWithFallback(server, PORT, '0.0.0.0', maxAttempts);
  console.log(
    `Vibey server (${isProduction ? 'production' : 'development'}) listening on http://localhost:${activePort}`
  );

  // Best-effort pre-warm of cute neural TTS sockets + cute phrases so first utterance is instant
  void (async () => {
    await getEdgeTtsClient('ml-IN-SobhanaNeural').catch(() => { });
    await getEdgeTtsClient('en-US-AnaNeural').catch(() => { });
    const warmSamples: Array<[Language, string]> = [
      ['ml', 'ഹീഹീ! അസ്സലാമു അലൈക്കും കൂട്ടുകാരാ! അൽഹംദുലില്ലാഹ്, നിന്നെ കാണുമ്പോൾ എന്റെ ആന്റിനകൾ തിളങ്ങുന്നു!'],
      ['en', 'Hehe! Assalamu alaikum, friend! Alhamdulillah, you make my antennae glow so bright!'],
    ];
    for (const [warmLang, warmText] of warmSamples) {
      await synthesizeSpeechAudio(warmText, warmLang).catch(() => { });
    }
  })();

  const shutdown = async () => {
    closeEdgeTtsClients();
    if (vite) {
      await vite.close().catch(() => { });
    }
    server.close(() => {
      process.exit(0);
    });
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
}

/** Binds the HTTP server to startPort, falling back to subsequent ports when allowed. */
async function listenWithFallback(
  server: http.Server,
  startPort: number,
  host: string,
  maxAttempts: number
): Promise<number> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidatePort = startPort + attempt;
    try {
      await new Promise<void>((resolve, reject) => {
        const onError = (err: NodeJS.ErrnoException) => {
          server.off('listening', onListening);
          reject(err);
        };
        const onListening = () => {
          server.off('error', onError);
          resolve();
        };
        server.once('error', onError);
        server.once('listening', onListening);
        server.listen(candidatePort, host);
      });
      return candidatePort;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EADDRINUSE' && attempt + 1 < maxAttempts) {
        console.warn(`Port ${candidatePort} is in use, trying ${candidatePort + 1}...`);
        continue;
      }
      throw err;
    }
  }
  throw new Error(`No free port found starting at ${startPort}`);
}

const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(__filename);

if (!process.env.VERCEL && isMainModule) {
  startServer().catch((err: unknown) => {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use. Stop the existing process or set PORT=<other_port>.`
      );
    } else {
      console.error('Failed to start Vibey server:', err);
    }
    process.exit(1);
  });
}
