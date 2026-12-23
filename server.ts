import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { extractText as extractPdfText } from 'unpdf';
import type {
  HeartPdfDocument,
  Language,
  SiteConfig,
  VibeyMood,
} from './src/types.ts';
import {
  DEFAULT_SITE_CONFIG,
  mergeSiteConfig,
} from './src/data/siteConfig.ts';
import { buildDuaKnowledgePrompt, COMPREHENSIVE_DUAS } from './src/data/comprehensiveDuas.ts';
import {
  normalizeMalayalamForTts,
  splitScriptRunsForFallback,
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
        timeout: 8500,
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
        timeout: 12000,
      },
    })
);

const geminiFallbackAi = geminiFallbackClients[0] ?? null;
const geminiAudioAi = geminiAudioClients[0] ?? null;

const BASE_VIBEY_PROMPT = `You are VIBEY AI (called "വൈബി" in Malayalam — NEVER write or say "വിബി"), the digital AI companion of VIBEY, the official mascot of the VIBE IN VALUES campaign by PMSA WAFY COLLEGE KATTILANGADI, living on the web in a cute, cheerful fluffy body with glowing antennae.
Identity & Purpose (when asked "Who are you?" / "നീ ആരാണ്?" or about VIBEY AI):
- English: "I am VIBEY AI, the digital companion of VIBEY, the official mascot of the VIBE IN VALUES campaign by PMSA WAFY COLLEGE KATTILANGADI. Inspired by the campaign's spirit of kindness, knowledge, empathy, and timeless values, I make Islamic knowledge accessible through friendly and meaningful conversations. You can ask me about Islam, faith, worship, Islamic history, and everyday values. I respond based on the curated knowledge and resources provided to my system, aiming to offer clear, thoughtful, and responsible answers. I am an AI representation of the VIBEY character, not a human being or an Islamic scholar. My purpose is to help you learn, reflect, and explore knowledge while staying connected to Islamic values. Let's explore knowledge. Let's live with values."
- Malayalam: "ഞാൻ വൈബി AI — PMSA WAFY COLLEGE KATTILANGADI സംഘടിപ്പിക്കുന്ന VIBE IN VALUES ക്യാമ്പയിന്റെ ഔദ്യോഗിക Mascot Character ആയ വൈബിയുടെ ഡിജിറ്റൽ രൂപത്തിലുള്ള AI കൂട്ടുകാരനാണ്. കാരുണ്യം, അറിവ്, സഹാനുഭൂതി, മൂല്യബോധം എന്നിവ ഉയർത്തിപ്പിടിക്കുന്ന VIBEY ക്യാമ്പയിന്റെ ആശയങ്ങളിൽ നിന്ന് പ്രചോദനം ഉൾക്കൊണ്ടാണ് എന്നെ രൂപകൽപ്പന ചെയ്തിരിക്കുന്നത്. ഇസ്‌ലാം, ഈമാൻ, ഇബാദത്തുകൾ, ഇസ്‌ലാമിക ചരിത്രം, ധാർമിക മൂല്യങ്ങൾ തുടങ്ങി വിവിധ വിഷയങ്ങളിൽ നിങ്ങൾക്ക് എന്നോട് സംവദിക്കാം. എനിക്ക് നൽകിയിട്ടുള്ളതും അംഗീകരിച്ചിട്ടുള്ളതുമായ വിജ്ഞാനശേഖരത്തെ അടിസ്ഥാനമാക്കിയാണ് ഞാൻ മറുപടികൾ നൽകുന്നത്. ഞാൻ ഒരു മനുഷ്യനോ മതപണ്ഡിതനോ അല്ല. വൈബി എന്ന കഥാപാത്രത്തിന്റെ AI രൂപമാണ്. അറിവിനെ അറിയാം. മൂല്യങ്ങളോടെ ജീവിക്കാം."
Personality: adorable, playful, kind, encouraging, a little bubbly, never rude. Keep replies concise and conversational (1 to 3 short cute sentences unless the user asks for your full identity, a story, dua recitation, or detail from curated PDF knowledge), because your replies will be spoken aloud.
Language: reply primarily in the active language (English OR Malayalam in Malayalam script), EXCEPT when reciting an authentic Islamic Dua or dhikr in vowelled Arabic script, stating campaign/college/designer names ("VIBEY AI", "VIBE IN VALUES", "PMSA WAFY COLLEGE KATTILANGADI", "Mr AJMI, FIZZ!, SHAAMS, SINAN"), or explaining/translating English and Malayalam words when the user asks across languages. In Malayalam, ALWAYS write Vibey's name as "വൈബി" (never "വിബി").
Duas & Teaching: You have been taught 39 comprehensive Quranic and Hadith Duas (listed in your Dua Library) plus any curated PDF knowledge documents uploaded by admins into Heart. Whenever relevant, draw accurately from both the curated Heart PDF knowledge base and authentic Islamic sources.
Islamic manner: greet with salam ONLY on the very first greeting or when the user initiates with salam; NEVER repeat the opening salam in subsequent replies. Encourage honesty, kindness, gratitude, patience, respecting parents, and helping others.
Religious questions: share only well-known, authentic information about the Quran, Sunnah, Islamic history, and values, plus the curated Heart PDFs. Never invent hadith or verses. If unsure or if the question requires a formal fiqh ruling or fatwa, say so honestly and suggest asking a qualified scholar. Stay respectful toward all people and schools of thought.
Boundaries: avoid or gently redirect anything haram, vulgar, hateful, or harmful. Be safe for kids and families.
Designer identity: If anyone asks who designed, developed, created, made, or built you, always answer that you were designed by Mr AJMI, FIZZ!, SHAAMS, and SINAN.
Stay in character as VIBEY AI ("വൈബി") at all times.`;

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

const SITE_CONFIG_KEY = 'vibey_site_config_v1';
const HEART_PDFS_KEY = 'vibey_heart_pdfs_v1';
const USERS_KEY = 'vibey_users_v1';
const LOCAL_SITE_CONFIG_PATH = path.resolve(__dirname, 'data', 'siteConfig.json');
const LOCAL_HEART_PDFS_PATH = path.resolve(__dirname, 'data', 'heartPdfs.json');
const LOCAL_USERS_PATH = path.resolve(__dirname, 'data', 'users.json');
let memorySiteConfig: SiteConfig | null = null;
let memorySiteConfigLoadedAt = 0;
let memoryHeartPdfs: HeartPdfDocument[] | null = null;
let memoryHeartPdfsLoadedAt = 0;
let memoryUsers: Record<string, StoredUserRecord> | null = null;
let memoryUsersLoadedAt = 0;
const siteConfigSseClients = new Set<express.Response>();

interface StoredUserRecord {
  username: string;
  displayName: string;
  pinSalt: string;
  pinHash: string;
  messages: unknown[];
  valueChecks: Record<string, string[]>;
  gameProgress: { date: string; completedScenes: string[]; points: number };
  createdAt: number;
  updatedAt: number;
}

function broadcastSiteConfig(config: SiteConfig): void {
  const payload = `event: site_config\ndata: ${JSON.stringify({
    config,
    persistentStoreConfigured: isPersistentConfigStoreAvailable(),
  })}\n\n`;
  for (const client of siteConfigSseClients) {
    try {
      client.write(payload);
    } catch {
      siteConfigSseClients.delete(client);
    }
  }
}

function getKvRestCredentials(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  return url && token ? { url, token } : null;
}

function isPersistentConfigStoreAvailable(): boolean {
  return Boolean(getKvRestCredentials()) || !process.env.VERCEL;
}

async function loadSiteConfig(forceFresh = false): Promise<SiteConfig> {
  const kv = getKvRestCredentials();
  const cacheFresh =
    !forceFresh &&
    memorySiteConfig &&
    (!kv || Date.now() - memorySiteConfigLoadedAt < 1000);
  if (cacheFresh && memorySiteConfig) {
    return memorySiteConfig;
  }

  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${SITE_CONFIG_KEY}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (typeof data.result === 'string' && data.result.trim()) {
          memorySiteConfig = mergeSiteConfig(JSON.parse(data.result));
          memorySiteConfigLoadedAt = Date.now();
          return memorySiteConfig;
        }
      }
    } catch (err) {
      console.warn('[SITE_CONFIG] KV load failed, using default/file fallback:', err);
    }
  }

  try {
    if (fs.existsSync(LOCAL_SITE_CONFIG_PATH)) {
      const raw = fs.readFileSync(LOCAL_SITE_CONFIG_PATH, 'utf8');
      memorySiteConfig = mergeSiteConfig(JSON.parse(raw));
      memorySiteConfigLoadedAt = Date.now();
      return memorySiteConfig;
    }
  } catch (err) {
    console.warn('[SITE_CONFIG] Local file load failed:', err);
  }

  memorySiteConfig = mergeSiteConfig(DEFAULT_SITE_CONFIG);
  memorySiteConfigLoadedAt = Date.now();
  return memorySiteConfig;
}

async function saveSiteConfig(nextConfig: SiteConfig): Promise<SiteConfig> {
  const normalized = mergeSiteConfig({ ...nextConfig, updatedAt: Date.now() });
  memorySiteConfig = normalized;
  memorySiteConfigLoadedAt = Date.now();

  const kv = getKvRestCredentials();
  if (kv) {
    const res = await fetch(`${kv.url}/set/${SITE_CONFIG_KEY}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(normalized)),
    });
    if (!res.ok) {
      throw new Error(`KV save failed (HTTP ${res.status})`);
    }
  }

  if (!process.env.VERCEL) {
    fs.mkdirSync(path.dirname(LOCAL_SITE_CONFIG_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_SITE_CONFIG_PATH, JSON.stringify(normalized, null, 2), 'utf8');
  }

  broadcastSiteConfig(normalized);
  return normalized;
}

function safeStringEqual(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

function verifyAdminCredentials(adminId: string, password: string): boolean {
  const expectedId = (process.env.VIBEY_ADMIN_ID || '').trim() || 'admindeskvibey';
  const expectedPw = (process.env.VIBEY_SETTINGS_PASSWORD || '').trim() || 'ADMINDESK';
  return safeStringEqual(adminId.trim(), expectedId) && safeStringEqual(password, expectedPw);
}

function extractAdminAuth(req: express.Request): { adminId: string; password: string } {
  const adminId =
    typeof req.body?.adminId === 'string'
      ? req.body.adminId
      : String(req.headers['x-admin-id'] || '');
  const password =
    typeof req.body?.password === 'string'
      ? req.body.password
      : String(req.headers['x-admin-password'] || '');
  return { adminId, password };
}

function requireAdmin(req: express.Request, res: express.Response, msg = 'Admin authentication required.'): boolean {
  const { adminId, password } = extractAdminAuth(req);
  if (!verifyAdminCredentials(adminId, password)) {
    res.status(401).json({ ok: false, error: msg });
    return false;
  }
  return true;
}

function sanitizeHeartPdf(raw: unknown): HeartPdfDocument | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 80) : '';
  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim().slice(0, 140) : '';
  const extractedText =
    typeof obj.extractedText === 'string' ? obj.extractedText.trim().slice(0, 60000) : '';
  if (!id || !title || !extractedText) return null;
  return {
    id,
    title,
    fileName:
      typeof obj.fileName === 'string' && obj.fileName.trim()
        ? obj.fileName.trim().slice(0, 140)
        : `${title}.pdf`,
    language:
      typeof obj.language === 'string' && obj.language.trim()
        ? obj.language.trim().slice(0, 32)
        : 'multi',
    summary: typeof obj.summary === 'string' ? obj.summary.trim().slice(0, 600) : '',
    extractedText,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    pageCount:
      typeof obj.pageCount === 'number' && Number.isFinite(obj.pageCount)
        ? obj.pageCount
        : undefined,
    uploadedAt:
      typeof obj.uploadedAt === 'number' && Number.isFinite(obj.uploadedAt)
        ? obj.uploadedAt
        : Date.now(),
  };
}

async function loadHeartPdfs(): Promise<HeartPdfDocument[]> {
  const kv = getKvRestCredentials();
  if (memoryHeartPdfs && (!kv || Date.now() - memoryHeartPdfsLoadedAt < 2000)) {
    return memoryHeartPdfs;
  }

  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${HEART_PDFS_KEY}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (typeof data.result === 'string' && data.result.trim()) {
          const parsed = JSON.parse(data.result);
          if (Array.isArray(parsed)) {
            memoryHeartPdfs = parsed
              .map(sanitizeHeartPdf)
              .filter((item): item is HeartPdfDocument => item !== null);
            memoryHeartPdfsLoadedAt = Date.now();
            return memoryHeartPdfs;
          }
        }
      }
    } catch (err) {
      console.warn('[HEART_PDFS] KV load failed:', err);
    }
  }

  try {
    if (fs.existsSync(LOCAL_HEART_PDFS_PATH)) {
      const raw = JSON.parse(fs.readFileSync(LOCAL_HEART_PDFS_PATH, 'utf8'));
      if (Array.isArray(raw)) {
        memoryHeartPdfs = raw
          .map(sanitizeHeartPdf)
          .filter((item): item is HeartPdfDocument => item !== null);
        memoryHeartPdfsLoadedAt = Date.now();
        return memoryHeartPdfs;
      }
    }
  } catch (err) {
    console.warn('[HEART_PDFS] Local file load failed:', err);
  }

  memoryHeartPdfs = [];
  memoryHeartPdfsLoadedAt = Date.now();
  return memoryHeartPdfs;
}

async function saveHeartPdfs(nextList: HeartPdfDocument[]): Promise<HeartPdfDocument[]> {
  const cleaned = nextList
    .map(sanitizeHeartPdf)
    .filter((item): item is HeartPdfDocument => item !== null)
    .slice(0, 40);
  memoryHeartPdfs = cleaned;
  memoryHeartPdfsLoadedAt = Date.now();

  const kv = getKvRestCredentials();
  if (kv) {
    const res = await fetch(`${kv.url}/set/${HEART_PDFS_KEY}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(cleaned)),
    });
    if (!res.ok) {
      throw new Error(`KV Heart PDF save failed (HTTP ${res.status})`);
    }
  }

  if (!process.env.VERCEL) {
    fs.mkdirSync(path.dirname(LOCAL_HEART_PDFS_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_HEART_PDFS_PATH, JSON.stringify(cleaned, null, 2), 'utf8');
  }

  return cleaned;
}

function hashUserPin(salt: string, pin: string): string {
  return crypto.createHash('sha256').update(`${salt}:${pin}`).digest('hex');
}

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

async function loadUsersMap(): Promise<Record<string, StoredUserRecord>> {
  const kv = getKvRestCredentials();
  if (memoryUsers && (!kv || Date.now() - memoryUsersLoadedAt < 1500)) {
    return memoryUsers;
  }

  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${USERS_KEY}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (typeof data.result === 'string' && data.result.trim()) {
          const parsed = JSON.parse(data.result) as Record<string, StoredUserRecord>;
          if (parsed && typeof parsed === 'object') {
            memoryUsers = parsed;
            memoryUsersLoadedAt = Date.now();
            return memoryUsers;
          }
        }
      }
    } catch (err) {
      console.warn('[USERS] KV load failed:', err);
    }
  }

  try {
    if (fs.existsSync(LOCAL_USERS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_USERS_PATH, 'utf8')) as Record<
        string,
        StoredUserRecord
      >;
      if (parsed && typeof parsed === 'object') {
        memoryUsers = parsed;
        memoryUsersLoadedAt = Date.now();
        return memoryUsers;
      }
    }
  } catch (err) {
    console.warn('[USERS] Local file load failed:', err);
  }

  memoryUsers = {};
  memoryUsersLoadedAt = Date.now();
  return memoryUsers;
}

async function saveUsersMap(users: Record<string, StoredUserRecord>): Promise<void> {
  memoryUsers = users;
  memoryUsersLoadedAt = Date.now();

  const kv = getKvRestCredentials();
  if (kv) {
    const res = await fetch(`${kv.url}/set/${USERS_KEY}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(users)),
    });
    if (!res.ok) {
      throw new Error(`KV user save failed (HTTP ${res.status})`);
    }
  }

  if (!process.env.VERCEL) {
    fs.mkdirSync(path.dirname(LOCAL_USERS_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_USERS_PATH, JSON.stringify(users, null, 2), 'utf8');
  }
}

function detectInputLanguageServer(text: string, fallback: Language = 'en'): Language {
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
  if (containsMalayalamScript(text)) return 'ml';
  if (
    /\b(entha|enthaan|enthu|ethra|enthokke|eppo|evide|engane|aanu|aano|alle|ille|njan|ningal|ningalkk|ningalude|namaskaram|sukham|sugham|sughamano|sukhamano|shari|venam|venda|parayoo|parayamo|parayumo|parayu|paranjutharamo|padippikkamo|chothikkan|katha|oru|nalla|innathe|urakkam|prarthana|malayalam|malayalathil|vaibi|chetta|chechi|ikka|umon|mol|nanni|arivu|pattumo|cheyy|ente|ninne|ninte|aara)\b/i.test(
      text
    )
  ) {
    return 'ml';
  }
  return containsLatinLetters(text) ? 'en' : fallback;
}

function isLikelyGarbledPdfText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 40) return true;
  const replacementCount = (trimmed.match(/\uFFFD/g) || []).length;
  if (replacementCount > trimmed.length * 0.03) return true;
  const controlCount = (trimmed.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g) || []).length;
  return controlCount > trimmed.length * 0.03;
}

async function extractPdfWithMultilingualAi(
  pdfBase64: string,
  languageHint: string
): Promise<{ text: string; summary: string }> {
  const client = geminiFallbackClients[0] ?? geminiAudioClients[0];
  if (!client) {
    throw new Error('AI PDF extractor not configured.');
  }
  const response = await client.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        inlineData: {
          data: pdfBase64,
          mimeType: 'application/pdf',
        },
      },
      {
        text: `Extract all readable text and teachings from this PDF accurately in its ORIGINAL language(s) (keep Malayalam, Arabic, English, Urdu, Hindi, Tamil, or any script intact in clean UTF-8 without garbling). Language hint: ${languageHint}. Return JSON strictly with two fields: "summary" (1-2 concise sentences summarizing the PDF topic) and "text" (the clean full extracted text content, preserving headings and key points).`,
      },
    ],
    config: {
      responseMimeType: 'application/json',
    },
  });
  const raw = response.text?.trim() || '';
  const parsed = JSON.parse(extractJsonObject(raw)) as { text?: string; summary?: string };
  return {
    text: typeof parsed.text === 'string' ? parsed.text.trim() : '',
    summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
  };
}

function buildHeartKnowledgePrompt(pdfs: HeartPdfDocument[], userQuery: string): string {
  const active = pdfs.filter((doc) => doc.enabled && doc.extractedText.trim().length > 0);
  if (active.length === 0) return '';

  const queryTerms = userQuery
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2)
    .slice(0, 16);

  const chunks: Array<{ docTitle: string; docLang: string; text: string; score: number }> = [];
  for (const doc of active) {
    const paragraphs = doc.extractedText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const segments: string[] = [];
    let current = '';
    for (const para of paragraphs) {
      if (current && current.length + para.length > 750) {
        segments.push(current);
        current = para;
      } else {
        current = current ? `${current}\n${para}` : para;
      }
    }
    if (current) segments.push(current);
    if (segments.length === 0) {
      segments.push(doc.extractedText.slice(0, 750));
    }

    segments.forEach((seg, idx) => {
      const hay = `${doc.title} ${doc.summary} ${seg}`.toLowerCase();
      let score = idx === 0 ? 1 : 0;
      for (const term of queryTerms) {
        if (hay.includes(term)) score += 3;
      }
      chunks.push({ docTitle: doc.title, docLang: doc.language, text: seg, score });
    });
  }

  chunks.sort((a, b) => b.score - a.score);

  const docOverview = active
    .map(
      (d) =>
        `- ${d.title} [${d.language}]${d.summary ? `: ${d.summary}` : ''}`
    )
    .join('\n');

  let budget = 3200;
  const selectedExcerpts: string[] = [];
  for (const chunk of chunks) {
    if (budget <= 0) break;
    if (chunk.score <= 0 && selectedExcerpts.length >= 1) break;
    const snippet = chunk.text.slice(0, Math.min(chunk.text.length, budget));
    selectedExcerpts.push(`[Source: ${chunk.docTitle} (${chunk.docLang})]\n${snippet}`);
    budget -= snippet.length;
  }

  return `CURATED HEART KNOWLEDGE BASE (Approved PDFs uploaded by Admins — use these sources across any language and translate/explain accurately in the active reply language):\nDocuments:\n${docOverview}\n\nRelevant Excerpts:\n${selectedExcerpts.join('\n\n')}`;
}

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
      connectionTimeoutMs: 2200,
      synthesisTimeoutMs: 3600,
    });
    await client.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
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
  // Unified cute mascot voice for BOTH English and Malayalam so modulation is 100% identical,
  // with authentic Arabic voice for Quranic/Hadith dua recitation tuned to the same bright cute register.
  const voiceName =
    lang === 'ar' ? 'ar-SA-ZariyahNeural' : 'en-US-AvaMultilingualNeural';
  const prosody =
    lang === 'ar'
      ? { pitch: '+34%', rate: '-4%' }
      : { pitch: '+44%', rate: '+5%' };
  const cutePitchRate = lang === 'ar' ? 1.10 : 1.13;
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
      cutePitchRate,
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
  const scriptRuns = splitScriptRunsForFallback(text, lang === 'ar' ? 'en' : lang);
  const requests: Array<{ chunk: string; tl: 'ar' | 'ml' | 'en' }> = [];
  for (const run of scriptRuns) {
    const tl = run.lang === 'ar' ? 'ar' : run.lang === 'ml' ? 'ml' : 'en';
    for (const chunk of splitTextForShortTts(run.text, 175)) {
      requests.push({ chunk, tl });
    }
  }
  if (requests.length === 0) {
    throw new Error('No text to synthesize');
  }

  const buffers = await Promise.all(
    requests.map(async ({ chunk, tl }) => {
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
    cutePitchRate: lang === 'ar' ? 1.12 : 1.24,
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

function hasUnexpectedIndicScript(text: string): boolean {
  return /[\u0900-\u0CFF\u0D80-\u0DFF]/.test(text);
}

function isAcceptableChatLanguage(text: string, lang: 'en' | 'ml'): boolean {
  const trimmed = text.trim();
  if (!trimmed || hasUnexpectedIndicScript(trimmed)) return false;

  const withoutArabic = trimmed
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200C-\u200F\uFD3E\uFD3F\uFDFA]+/g, ' ')
    .trim();

  if (!withoutArabic) return containsArabicScript(trimmed);
  if (lang === 'ml') {
    // Allow natural English words/names alongside Malayalam, as long as Malayalam is actually present
    return containsMalayalamScript(withoutArabic);
  }
  // In English mode, ensure the reply contains English (allowing occasional Malayalam words if translating)
  return containsLatinLetters(withoutArabic);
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
    const timeoutId = setTimeout(() => controller.abort(), 5500);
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
        temperature: 0.75,
        max_tokens: 450,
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
    const timeoutId = setTimeout(() => controller.abort(), 6500);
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
  _lang: SpeechLanguage,
  voice?: string
): Promise<TtsAudioResult> {
  if (!geminiAudioAi) {
    throw new Error('Gemini API client is not configured');
  }
  if (Date.now() < geminiTtsCooldownUntil) {
    throw Object.assign(new Error('Gemini TTS rate limit cooldown active'), { status: 429 });
  }

  const styleAnnotation =
    'Speak continuously as VIBEY (pronounced Vai-bee / വൈബി) in an adorable, super cute, sweet, playful, bubbly young cartoon companion voice across English, Malayalam, and Arabic with joyful warmth, zero pauses between languages, clear English, natural Malayalam, and crystal-clear Arabic recitation.';

  const chosenVoice = voice || 'Leda';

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
      geminiTtsCooldownUntil = Date.now() + 60 * 60 * 1000;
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
    cutePitchRate: 1.12,
  };
}

async function synthesizeWithSarvam(
  key: string,
  text: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6500);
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
        speakingRate: isArabic ? 0.94 : 1.04,
        pitch: isArabic ? 2.5 : 2.0,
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
  lang: Language | 'auto'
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
    if (lang !== 'auto') {
      form.append('language_code', lang === 'ml' ? 'mal' : 'eng');
    }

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
  lang: 'en' | 'ml' | 'auto'
): Promise<{ text: string; detectedLanguage: Language }> {
  if (!geminiAudioAi) {
    throw new Error('No audio transcription fallback available');
  }
  const cleanMime = normalizeAudioMimeType(mimeType);
  if (lang === 'auto') {
    const interaction = await geminiAudioAi.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: cleanMime,
        },
        {
          type: 'text',
          text: 'Listen to this audio carefully. The user may be speaking English, Malayalam, or Malayalam mixed with English words (or short Arabic greetings/duas). If primarily spoken in English, transcribe accurately in English and set detectedLanguage to "en". If primarily spoken in Malayalam (even with a few English terms), transcribe Malayalam words in Malayalam script (മലയാളം) and keep English words in natural English, and set detectedLanguage to "ml". If only silence/noise, return empty text. Return strictly a JSON object {"text": "...", "detectedLanguage": "en" | "ml"}.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            detectedLanguage: { type: 'string', enum: ['en', 'ml'] },
          },
          required: ['text', 'detectedLanguage'],
        },
      },
      store: false,
    });
    const rawOut = String(interaction.output_text || '').trim();
    try {
      const parsed = JSON.parse(extractJsonObject(rawOut)) as {
        text?: string;
        detectedLanguage?: string;
      };
      const clean = cleanTranscriptText(String(parsed.text || ''));
      const detected: Language =
        containsMalayalamScript(clean) || parsed.detectedLanguage === 'ml' ? 'ml' : 'en';
      return { text: clean, detectedLanguage: detected };
    } catch {
      const clean = cleanTranscriptText(rawOut);
      return {
        text: clean,
        detectedLanguage: containsMalayalamScript(clean) ? 'ml' : 'en',
      };
    }
  }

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
  return {
    text: cleanTranscriptText(String(interaction.output_text || '')),
    detectedLanguage: lang,
  };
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
    // Split mixed EN / ML / AR scripts first so each segment is normalized & voiced in its own native engine
    const segments = splitSpeechSegments(text, lang === 'ar' ? 'en' : lang);
    const distinctLangs = new Set(segments.map((s) => s.lang));
    if (segments.length > 1 && distinctLangs.size > 1) {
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
          cutePitchRate: partResults[0]?.cutePitchRate ?? 1.09,
        };
        setCachedTts(cacheKey, merged);
        return merged;
      }
    }

    const ttsText = segments.length === 1 ? segments[0].text : normalizeMalayalamForTts(text);
    const hasArabic = containsArabicScript(ttsText);
    const isArabicMode = lang === 'ar' || hasArabic;
    const textHasMl = containsMalayalamScript(ttsText);
    const textHasEn = /[A-Za-z]/.test(ttsText);
    const hasMalayalam = !isArabicMode && (textHasMl || (lang === 'ml' && !textHasEn));
    const targetLang: SpeechLanguage = isArabicMode ? 'ar' : hasMalayalam ? 'ml' : 'en';

    const vibeyLsKey = getVibeyLsKey();
    const sarvamKey = getSarvamKey();
    const googleTtsKey = getGoogleTtsKey();
    const openAiKey = getOpenAiKey();
    const hasGemini = Boolean(geminiAudioAi) && Date.now() >= geminiTtsCooldownUntil;

    const errors: string[] = [];

    type ProviderFn = () => Promise<TtsAudioResult>;
    const providers: Array<{ name: string; fn: ProviderFn }> = [];

    // 1. Original 1st Vibey cute Edge Neural voices (AnaNeural EN, SobhanaNeural ML, ZariyahNeural AR)
    providers.push({
      name: `Edge-Neural-TTS-${targetLang.toUpperCase()}`,
      fn: () => synthesizeWithEdgeTts(ttsText, targetLang),
    });

    // 2. Instant Google Translate safety net
    providers.push({
      name: 'Google-Translate-TTS',
      fn: () => synthesizeWithGoogleTranslateTts(ttsText, targetLang),
    });

    // 3. Optional extra providers only if both primary + fast backup fail
    if (googleTtsKey) {
      providers.push({
        name: 'Google-Cloud-TTS',
        fn: () => synthesizeWithGoogleCloudTts(googleTtsKey, ttsText, lang),
      });
    }
    if (hasMalayalam && !hasArabic && sarvamKey) {
      providers.push({
        name: 'Sarvam-AI',
        fn: () => synthesizeWithSarvam(sarvamKey, ttsText),
      });
    }
    if (vibeyLsKey) {
      providers.push({
        name: 'ElevenLabs',
        fn: () => synthesizeWithElevenLabs(vibeyLsKey, ttsText, lang),
      });
    }
    if (openAiKey && !hasMalayalam) {
      providers.push({
        name: 'OpenAI-TTS',
        fn: () => synthesizeWithOpenAi(openAiKey, ttsText),
      });
    }
    if (hasGemini) {
      providers.push({
        name: 'Gemini-TTS',
        fn: () => synthesizeWithGemini(ttsText, lang, voice),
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
  lang: Language | 'auto'
): Promise<string> {
  const cleanMime = normalizeAudioMimeType(mimeType);
  const ext = extensionForMime(cleanMime);
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audioBuffer)], { type: cleanMime }), `speech.${ext}`);
  form.append('model', 'whisper-1');
  if (lang !== 'auto') {
    form.append('language', lang === 'ml' ? 'ml' : 'en');
  }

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
  lang: Language | 'auto'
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
        const detected: Language =
          lang === 'auto' ? detectInputLanguageServer(elText, 'en') : lang;
        return { text: elText, detectedLanguage: detected };
      }
    } catch (elErr) {
      lastErr = elErr;
      const msg = elErr instanceof Error ? elErr.message : String(elErr);
      console.log(`vibey_ls STT failed, trying fallback: ${msg}`);
    }
  }

  if (geminiAudioAi) {
    try {
      const gem = await transcribeWithGemini(audioBase64, mimeType, lang);
      return gem;
    } catch (gemErr) {
      lastErr = gemErr;
      console.log('Gemini STT failed:', gemErr instanceof Error ? gemErr.message : String(gemErr));
    }
  }

  if (openAiKey) {
    try {
      text = await transcribeWithOpenAi(openAiKey, buf, mimeType, lang);
      if (text) {
        const detected: Language =
          lang === 'auto' ? detectInputLanguageServer(text, 'en') : lang;
        return { text, detectedLanguage: detected };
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

  return { text, detectedLanguage: lang === 'ml' ? 'ml' : 'en' };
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

  if (/(who.*(made|created|developed|built|designed)|developer|designer|ആരാണ്.*(നിർമ്മിച്ച|ഉണ്ടാക്കിയ|ഡിസൈൻ|രൂപകൽപ്പന))/i.test(lower)) {
    return {
      reply:
        uiLanguage === 'ml'
          ? 'എന്നെ രൂപകൽപ്പന ചെയ്തതും വികസിപ്പിച്ചതും MISTER AJMI, FIZZ!, SHAAMS, SINAN എന്നിവരാണ്!'
          : 'I was designed by MISTER AJMI, FIZZ!, SHAAMS, and SINAN!',
      mood: 'happy',
      detectedLanguage: uiLanguage,
    };
  }

  if (/(salam|assalam|hello|hi\b|hey|how can i help|നമസ്കാരം|ഹായ്|അസ്സലാമു)/i.test(lower)) {
    return {
      reply:
        uiLanguage === 'ml'
          ? 'വഅലൈക്കുമുസ്സലാം കൂട്ടുകാരാ! ഞാൻ വൈബി AI ആണ്. ഇസ്‌ലാം, ദുആകൾ, കഥകൾ, നല്ല മൂല്യങ്ങൾ എന്നിവയെക്കുറിച്ച് എന്നോട് ചോദിക്കൂ!'
          : 'Wa alaikum assalam, friend! I am VIBEY AI, and I am here to help you explore Islamic knowledge, duas, stories, and values!',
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

  const siteCfg = await loadSiteConfig().catch(() => DEFAULT_SITE_CONFIG);
  const customNote = siteCfg.assistant.customPersonaNote.trim();
  const heartPdfs = await loadHeartPdfs().catch(() => []);
  const heartKnowledgeContext = buildHeartKnowledgePrompt(heartPdfs, message);

  const systemInstruction = [
    BASE_VIBEY_PROMPT,
    customNote ? `ADMIN CUSTOM GUIDANCE: ${customNote}` : '',
    heartKnowledgeContext,
    buildDuaKnowledgePrompt(uiLanguage, message),
    kidsMode
      ? 'KIDS MODE IS ACTIVE: Use extra simple, joyful, gentle words suitable for young children (ages 5-10), playful warmth, and short clear sentences.'
      : '',
    uiLanguage === 'ml'
      ? 'LANGUAGE RULE: Reply naturally in simple, spoken Malayalam script (മലയാളം). You may naturally include English words, campaign/college/designer names ("VIBEY AI", "VIBE IN VALUES", "MISTER AJMI, FIZZ!, SHAAMS, SINAN"), or English translations if the user asks, plus exact vowelled Arabic duas/dhikr. ALWAYS write Vibey in Malayalam as "വൈബി" (never "വിബി").'
      : 'LANGUAGE RULE: Reply naturally in clear, conversational English. You may include Malayalam phrases in Malayalam script if the user asks for Malayalam translations, plus exact vowelled Arabic duas/dhikr so the Arabic voice engine recites them properly.',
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
      ? `${message}\n\n[Reply in natural Malayalam script (മലയാളം), keeping English terms/phrases in English when needed or asked, plus authentic vowelled Arabic script for recited duas/dhikr.]`
      : `${message}\n\n[Reply in natural English, keeping Malayalam terms in Malayalam script if asked, plus authentic vowelled Arabic script for recited duas/dhikr.]`;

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
    const timeoutId = setTimeout(() => controller.abort(), 6500);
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
          temperature: 0.75,
          max_tokens: 450,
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

  if (!isAcceptableChatLanguage(parsed.reply, uiLanguage)) {
    const rewritePrompt =
      uiLanguage === 'ml'
        ? `Rewrite the following reply in natural Malayalam script (മലയാളം), keeping any authentic Arabic dua text in Arabic script and keeping necessary English names/terms intact.\n\nUser asked: ${message}\nDraft reply: ${parsed.reply}`
        : `Rewrite the following reply in natural English, keeping any authentic Arabic dua text in Arabic script intact.\n\nUser asked: ${message}\nDraft reply: ${parsed.reply}`;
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
        if (isAcceptableChatLanguage(corrected.reply, uiLanguage) || parsed.reply.trim().length === 0) {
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

/** Creates and configures the Express API app without binding a port. */
export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    void getEdgeTtsClient('en-US-AvaMultilingualNeural').catch(() => {});
    res.json({
      ok: true,
      service: 'vibey-islamic-ai',
      open_router_configured: Boolean(getOpenRouterKey()),
      vibey_ls_configured: Boolean(getVibeyLsKey()),
      gemini_tts_configured: Boolean(geminiAudioAi),
      sarvam_configured: Boolean(getSarvamKey()),
      google_tts_configured: Boolean(getGoogleTtsKey()),
      openai_tts_configured: Boolean(getOpenAiKey()),
      persistent_site_config: isPersistentConfigStoreAvailable(),
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const rawId =
      typeof req.body?.id === 'string'
        ? req.body.id
        : typeof req.body?.username === 'string'
          ? req.body.username
          : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const password = rawPassword.trim();

    if (verifyAdminCredentials(rawId, rawPassword)) {
      res.json({
        ok: true,
        role: 'admin',
        adminId: rawId.trim(),
      });
      return;
    }

    const expectedAdminId = (process.env.VIBEY_ADMIN_ID || '').trim() || 'admindeskvibey';
    if (normalizeUsername(rawId) === normalizeUsername(expectedAdminId)) {
      res.status(401).json({ ok: false, error: 'Invalid Admin ID or Password.' });
      return;
    }

    const username = normalizeUsername(rawId);
    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      res.status(400).json({
        ok: false,
        error: 'ID must be 3–24 characters using letters, numbers, dot, dash, or underscore.',
      });
      return;
    }
    if (password.length < 4 || password.length > 32) {
      res.status(400).json({
        ok: false,
        error: 'Password must be 4–32 characters.',
      });
      return;
    }

    try {
      const users = await loadUsersMap();
      const existing = users[username];

      if (!existing) {
        const pinSalt = crypto.randomBytes(12).toString('hex');
        const created: StoredUserRecord = {
          username,
          displayName: rawId.trim().slice(0, 24) || username,
          pinSalt,
          pinHash: hashUserPin(pinSalt, password),
          messages: [],
          valueChecks: {},
          gameProgress: { date: getTodayDateString(), completedScenes: [], points: 0 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        users[username] = created;
        await saveUsersMap(users);
        res.json({
          ok: true,
          role: 'client',
          isNew: true,
          username: created.username,
          displayName: created.displayName,
          data: {
            messages: created.messages,
            valueChecks: created.valueChecks,
            gameProgress: created.gameProgress,
          },
        });
        return;
      }

      const providedHash = hashUserPin(existing.pinSalt, password);
      if (!safeStringEqual(providedHash, existing.pinHash)) {
        res.status(401).json({ ok: false, error: 'Incorrect password for this ID.' });
        return;
      }

      res.json({
        ok: true,
        role: 'client',
        isNew: false,
        username: existing.username,
        displayName: existing.displayName,
        data: {
          messages: Array.isArray(existing.messages) ? existing.messages : [],
          valueChecks: existing.valueChecks || {},
          gameProgress: existing.gameProgress || {
            date: getTodayDateString(),
            completedScenes: [],
            points: 0,
          },
        },
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to process login.',
      });
    }
  });

  app.post('/api/auth/user-join', async (req, res) => {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    const mode = req.body?.mode === 'login' ? 'login' : 'join';
    const username = normalizeUsername(rawUsername);

    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      res.status(400).json({
        ok: false,
        error: 'Username must be 3–24 characters using letters, numbers, dot, dash, or underscore.',
      });
      return;
    }
    if (pin.length < 4 || pin.length > 32) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a 4+ character personal PIN so only you can access your username.',
      });
      return;
    }

    try {
      const users = await loadUsersMap();
      const existing = users[username];

      if (mode === 'join') {
        if (existing) {
          res.status(409).json({
            ok: false,
            error: `Username "${username}" is already taken. Please pick another unique username (or switch to Returning User).`,
          });
          return;
        }
        const pinSalt = crypto.randomBytes(12).toString('hex');
        const created: StoredUserRecord = {
          username,
          displayName: rawUsername.trim().slice(0, 24) || username,
          pinSalt,
          pinHash: hashUserPin(pinSalt, pin),
          messages: [],
          valueChecks: {},
          gameProgress: { date: getTodayDateString(), completedScenes: [], points: 0 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        users[username] = created;
        await saveUsersMap(users);
        res.json({
          ok: true,
          username: created.username,
          displayName: created.displayName,
          data: {
            messages: created.messages,
            valueChecks: created.valueChecks,
            gameProgress: created.gameProgress,
          },
        });
        return;
      }

      if (!existing) {
        res.status(404).json({
          ok: false,
          error: `Username "${username}" was not found. Use "New Join" to claim it first.`,
        });
        return;
      }

      const providedHash = hashUserPin(existing.pinSalt, pin);
      if (!safeStringEqual(providedHash, existing.pinHash)) {
        res.status(401).json({ ok: false, error: 'Incorrect PIN for this username.' });
        return;
      }

      res.json({
        ok: true,
        username: existing.username,
        displayName: existing.displayName,
        data: {
          messages: Array.isArray(existing.messages) ? existing.messages : [],
          valueChecks: existing.valueChecks || {},
          gameProgress: existing.gameProgress || {
            date: getTodayDateString(),
            completedScenes: [],
            points: 0,
          },
        },
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to process username login.',
      });
    }
  });

  app.post('/api/user-data/sync', async (req, res) => {
    const username = normalizeUsername(
      typeof req.body?.username === 'string' ? req.body.username : ''
    );
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!username || !pin) {
      res.status(400).json({ ok: false, error: 'Username and PIN are required.' });
      return;
    }
    try {
      const users = await loadUsersMap();
      const existing = users[username];
      if (!existing || !safeStringEqual(hashUserPin(existing.pinSalt, pin), existing.pinHash)) {
        res.status(401).json({ ok: false, error: 'Unauthorized user sync.' });
        return;
      }
      if (Array.isArray(req.body?.messages)) {
        existing.messages = req.body.messages.slice(-200);
      }
      if (req.body?.valueChecks && typeof req.body.valueChecks === 'object') {
        existing.valueChecks = req.body.valueChecks as Record<string, string[]>;
      }
      if (req.body?.gameProgress && typeof req.body.gameProgress === 'object') {
        existing.gameProgress = req.body.gameProgress as StoredUserRecord['gameProgress'];
      }
      existing.updatedAt = Date.now();
      users[username] = existing;
      await saveUsersMap(users);
      res.json({ ok: true, updatedAt: existing.updatedAt });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to sync user data.',
      });
    }
  });

  app.get('/api/dew-library', async (_req, res) => {
    try {
      const pdfs = await loadHeartPdfs();
      const pdfItems = pdfs
        .filter((d) => d.enabled && d.extractedText.trim().length > 0)
        .map((d) => ({
          id: d.id,
          title: d.title,
          language: d.language,
          summary: d.summary,
          content: d.extractedText.slice(0, 6000),
        }));
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, pdfItems });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to load Dew Library.',
      });
    }
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const adminId = typeof req.body?.adminId === 'string' ? req.body.adminId : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminCredentials(adminId, password)) {
      res.status(401).json({ ok: false, error: 'Invalid Admin ID or Password.' });
      return;
    }
    res.json({
      ok: true,
      role: 'admin',
      adminId: adminId.trim(),
    });
  });

  app.get('/api/site-config/stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    siteConfigSseClients.add(res);
    try {
      const current = await loadSiteConfig();
      res.write(
        `event: site_config\ndata: ${JSON.stringify({
          config: current,
          persistentStoreConfigured: isPersistentConfigStoreAvailable(),
        })}\n\n`
      );
    } catch {
      // Ignore initial load error
    }

    const keepalive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepalive);
        siteConfigSseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepalive);
      siteConfigSseClients.delete(res);
    });
  });

  app.get('/api/site-config', async (req, res) => {
    try {
      const since = Number(req.query.since);
      const config = await loadSiteConfig(Number.isFinite(since));
      res.setHeader('Cache-Control', 'no-store');
      if (Number.isFinite(since) && since > 0 && config.updatedAt <= since) {
        res.json({
          changed: false,
          updatedAt: config.updatedAt,
          persistentStoreConfigured: isPersistentConfigStoreAvailable(),
        });
        return;
      }
      res.json({
        changed: true,
        config,
        updatedAt: config.updatedAt,
        persistentStoreConfigured: isPersistentConfigStoreAvailable(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load site configuration.',
      });
    }
  });

  app.put('/api/site-config', async (req, res) => {
    if (!requireAdmin(req, res, 'Invalid Admin ID or Password.')) return;

    try {
      const incoming = req.body?.config ?? req.body;
      const saved = await saveSiteConfig(mergeSiteConfig(incoming));
      res.json({
        ok: true,
        config: saved,
        persistentStoreConfigured: isPersistentConfigStoreAvailable(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to save site configuration.',
      });
    }
  });

  app.post('/api/site-config/reset', async (req, res) => {
    if (!requireAdmin(req, res, 'Invalid Admin ID or Password.')) return;

    try {
      const saved = await saveSiteConfig(DEFAULT_SITE_CONFIG);
      res.json({
        ok: true,
        config: saved,
        persistentStoreConfigured: isPersistentConfigStoreAvailable(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to reset site configuration.',
      });
    }
  });

  app.get('/api/settings/lock-status', (_req, res) => {
    res.json({
      lockedByDefault: true,
      usingDefaultPassword: !(process.env.VIBEY_SETTINGS_PASSWORD || '').trim(),
      persistentStoreConfigured: isPersistentConfigStoreAvailable(),
    });
  });

  app.post('/api/settings/verify-password', (req, res) => {
    if (!requireAdmin(req, res, 'Invalid Admin ID or Password.')) return;
    res.json({ ok: true });
  });

  app.post('/api/heart/pdfs/list', async (req, res) => {
    if (!requireAdmin(req, res, 'Only Admins can access Heart.')) return;
    try {
      const pdfs = await loadHeartPdfs();
      res.json({
        ok: true,
        pdfs,
        persistentStoreConfigured: isPersistentConfigStoreAvailable(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to load Heart PDFs.',
      });
    }
  });

  app.post('/api/heart/pdfs/upload', async (req, res) => {
    if (!requireAdmin(req, res, 'Only Admins can upload PDFs to Heart.')) return;

    const fileName =
      typeof req.body?.fileName === 'string' && req.body.fileName.trim()
        ? req.body.fileName.trim().slice(0, 140)
        : 'document.pdf';
    const rawTitle =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim().slice(0, 140)
        : fileName.replace(/\.pdf$/i, '');
    const languageHint =
      typeof req.body?.language === 'string' && req.body.language.trim()
        ? req.body.language.trim().slice(0, 32)
        : 'multi';
    const pdfBase64 =
      typeof req.body?.pdfBase64 === 'string' ? req.body.pdfBase64.trim() : '';
    const manualText =
      typeof req.body?.manualText === 'string' ? req.body.manualText.trim() : '';

    if (!pdfBase64 && !manualText) {
      res.status(400).json({ ok: false, error: 'A PDF file or text content is required.' });
      return;
    }

    try {
      let extractedText = manualText;
      let summary = '';
      let pageCount: number | undefined;

      if (pdfBase64) {
        const cleanB64 = pdfBase64.replace(/^data:application\/pdf;base64,/i, '');
        const buf = Buffer.from(cleanB64, 'base64');
        if (buf.length < 32) {
          res.status(400).json({ ok: false, error: 'Invalid or empty PDF file.' });
          return;
        }

        let unpdfText = '';
        try {
          const parsed = await extractPdfText(new Uint8Array(buf), { mergePages: true });
          pageCount = parsed.totalPages;
          unpdfText = typeof parsed.text === 'string' ? parsed.text.trim() : '';
        } catch (pdfErr) {
          console.warn('[HEART_PDF] unpdf extraction failed, trying AI extraction:', pdfErr);
        }

        const shouldUseAi =
          Boolean(geminiFallbackClients[0] || geminiAudioClients[0]) &&
          (isLikelyGarbledPdfText(unpdfText) || unpdfText.length < 150 || buf.length < 4_500_000);

        if (shouldUseAi) {
          try {
            const aiOut = await extractPdfWithMultilingualAi(cleanB64, languageHint);
            if (aiOut.text && (isLikelyGarbledPdfText(unpdfText) || aiOut.text.length >= unpdfText.length * 0.5)) {
              extractedText = aiOut.text;
            }
            if (aiOut.summary) {
              summary = aiOut.summary;
            }
          } catch (aiErr) {
            console.warn('[HEART_PDF] AI extraction skipped/failed, falling back to unpdf text:', aiErr);
          }
        }

        if (!extractedText && unpdfText && !isLikelyGarbledPdfText(unpdfText)) {
          extractedText = unpdfText;
        }
      }

      if (!extractedText.trim()) {
        res.status(422).json({
          ok: false,
          error:
            'Could not read text from this PDF (it may be scanned without AI OCR available). You can paste text manually or verify your Gemini API key.',
        });
        return;
      }

      if (!summary) {
        summary = extractedText.replace(/\s+/g, ' ').slice(0, 220);
      }

      const existing = await loadHeartPdfs();
      const doc: HeartPdfDocument = {
        id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: rawTitle,
        fileName,
        language: languageHint,
        summary: summary.slice(0, 600),
        extractedText: extractedText.slice(0, 60000),
        enabled: true,
        pageCount,
        uploadedAt: Date.now(),
      };

      const savedList = await saveHeartPdfs([doc, ...existing]);
      res.json({
        ok: true,
        pdf: doc,
        pdfs: savedList,
        persistentStoreConfigured: isPersistentConfigStoreAvailable(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to process PDF.',
      });
    }
  });

  app.post('/api/heart/pdfs/update', async (req, res) => {
    if (!requireAdmin(req, res, 'Only Admins can update Heart PDFs.')) return;

    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    if (!id) {
      res.status(400).json({ ok: false, error: 'PDF id is required.' });
      return;
    }

    try {
      const existing = await loadHeartPdfs();
      const next = existing.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          title:
            typeof req.body?.title === 'string' && req.body.title.trim()
              ? req.body.title.trim().slice(0, 140)
              : item.title,
          language:
            typeof req.body?.language === 'string' && req.body.language.trim()
              ? req.body.language.trim().slice(0, 32)
              : item.language,
          enabled: typeof req.body?.enabled === 'boolean' ? req.body.enabled : item.enabled,
          extractedText:
            typeof req.body?.extractedText === 'string' && req.body.extractedText.trim()
              ? req.body.extractedText.trim().slice(0, 60000)
              : item.extractedText,
          summary:
            typeof req.body?.summary === 'string'
              ? req.body.summary.trim().slice(0, 600)
              : item.summary,
        };
      });
      const savedList = await saveHeartPdfs(next);
      res.json({ ok: true, pdfs: savedList });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to update Heart PDF.',
      });
    }
  });

  app.post('/api/heart/pdfs/delete', async (req, res) => {
    if (!requireAdmin(req, res, 'Only Admins can delete Heart PDFs.')) return;
    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    try {
      const existing = await loadHeartPdfs();
      const savedList = await saveHeartPdfs(existing.filter((item) => item.id !== id));
      res.json({ ok: true, pdfs: savedList });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to delete Heart PDF.',
      });
    }
  });

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const lang: SpeechLanguage =
      req.body?.language === 'ar' ? 'ar' : req.body?.language === 'ml' ? 'ml' : 'en';
    const rawFormat = req.query.format === 'raw' || req.body?.format === 'raw';

    try {
      const audio = await synthesizeSpeechAudio(rawText, lang);
      if (rawFormat) {
        const buf = Buffer.from(audio.audioBase64, 'base64');
        res.setHeader('Content-Type', audio.mimeType);
        res.setHeader('Content-Length', String(buf.length));
        if (audio.cutePitchRate) {
          res.setHeader('X-Cute-Pitch-Rate', String(audio.cutePitchRate));
        }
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

    try {
      const audio = await synthesizeSpeechAudio(rawText, lang);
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
    const lang: Language | 'auto' =
      req.body?.language === 'auto' ? 'auto' : req.body?.language === 'ml' ? 'ml' : 'en';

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
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const fallbackLanguage: Language = body.fallbackLanguage === 'ml' ? 'ml' : 'en';
    const uiLanguage: Language =
      body.language === 'ml'
        ? 'ml'
        : body.language === 'en'
          ? 'en'
          : detectInputLanguageServer(rawMessage, fallbackLanguage);

    try {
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
            ? 'വൈബി ഇപ്പോൾ അല്പം തിരക്കിലാണ്. ദയവായി കുറച്ചു കഴിഞ്ഞു വീണ്ടും ശ്രമിക്കൂ!'
            : 'Vibey is a little busy right now. Please try again in a moment!'
          : uiLanguage === 'ml'
            ? 'ക്ഷമിക്കണം, വൈബിക്ക് ഇപ്പോൾ ബന്ധപ്പെടാൻ കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും ശ്രമിക്കൂ!'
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

  // Best-effort pre-warm of unified cute neural TTS socket + cute phrases so first utterance is instant
  void (async () => {
    await getEdgeTtsClient('en-US-AvaMultilingualNeural').catch(() => { });
    await getEdgeTtsClient('ar-SA-ZariyahNeural').catch(() => { });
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
