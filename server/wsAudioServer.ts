import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import {
  runChatCompletion,
  synthesizeSpeechAudio,
  transcribeSpeechAudio,
} from '../server.ts';
import type { Language } from '../src/types.ts';
type RelaySpeechLanguage = Language | 'ar';
import { computeHardwareActuatorState } from '../src/utils/hardwareProtocol.ts';
import { boostPcmLoudness, normalizeTtsAudioToPcm, wrapPcmAsWavBuffer } from './audioNormalizer.ts';

const WS_PORT = Number(process.env.WS_PORT || process.env.PORT || 3001);
const WS_PATH = '/ws/audio';
const EXPECTED_SAMPLE_RATE = 16000;
const EXPECTED_CHANNELS = 1;
const EXPECTED_BITS_PER_SAMPLE = 16;

// Strict memory, message, duration, and timeout limits
const MAX_WS_PAYLOAD_BYTES = 16 * 1024; // 16 KB per WebSocket frame
const MAX_AUDIO_DURATION_MS = 12_000; // 12 seconds max per utterance
const MAX_AUDIO_BYTES =
  (EXPECTED_SAMPLE_RATE * EXPECTED_CHANNELS * (EXPECTED_BITS_PER_SAMPLE / 8) * MAX_AUDIO_DURATION_MS) /
  1000; // 384,000 bytes
const MIN_AUDIO_BYTES = 3_200; // ~100ms minimum
const STREAM_ACTIVE_TIMEOUT_MS = 15_000;
const IDLE_TIMEOUT_MS = 120_000;
const TURN_PROCESSING_TIMEOUT_MS = 35_000;
const OUTBOUND_CHUNK_BYTES = 2048;

type HistoryItem = { role: 'user' | 'vibey'; text: string };

interface DeviceSession {
  deviceId: string;
  language: Language;
  kidsMode: boolean;
  isStreaming: boolean;
  isProcessing: boolean;
  chunks: Buffer[];
  totalBytes: number;
  history: HistoryItem[];
  streamTimer: ReturnType<typeof setTimeout> | null;
  idleTimer: ReturnType<typeof setTimeout> | null;
}

function getConfiguredDeviceToken(): string {
  return (process.env.VIBEY_DEVICE_TOKEN || '').trim();
}

function safeTokenEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractTokenFromRequest(req: http.IncomingMessage): string {
  const authHeader = req.headers['authorization'];
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  const customHeader = req.headers['x-device-token'];
  if (typeof customHeader === 'string' && customHeader.trim()) {
    return customHeader.trim();
  }
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    return (url.searchParams.get('token') || '').trim();
  } catch {
    return '';
  }
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Socket error handler will clean up
  }
}

function clearStreamBuffers(session: DeviceSession): void {
  session.chunks = [];
  session.totalBytes = 0;
  session.isStreaming = false;
  if (session.streamTimer) {
    clearTimeout(session.streamTimer);
    session.streamTimer = null;
  }
}

function resetIdleTimer(ws: WebSocket, session: DeviceSession): void {
  if (session.idleTimer) {
    clearTimeout(session.idleTimer);
  }
  session.idleTimer = setTimeout(() => {
    sendJson(ws, { type: 'error', code: 'IDLE_TIMEOUT', message: 'Connection idle timeout.' });
    ws.close(1000, 'Idle timeout');
  }, IDLE_TIMEOUT_MS);
}

async function notifyPublicApiState(patch: Record<string, unknown>): Promise<void> {
  const baseUrl = (process.env.VIBEY_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  if (!baseUrl) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    await fetch(`${baseUrl}/api/hardware/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {
    // Best-effort UI sync; never block audio streaming
  }
}

async function notifyPublicApiEvent(payload: Record<string, unknown>): Promise<void> {
  const baseUrl = (process.env.VIBEY_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  if (!baseUrl) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    await fetch(`${baseUrl}/api/hardware/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {
    // Best-effort event sync
  }
}

async function notifyPublicApiTurn(turn: {
  transcript: string;
  reply: string;
  mood: string;
  detectedLanguage: Language;
}): Promise<void> {
  const baseUrl = (process.env.VIBEY_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  const token = getConfiguredDeviceToken();
  if (!baseUrl || !token) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(`${baseUrl}/api/hardware/turn`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(turn),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.warn(`[WS] Public UI turn relay returned HTTP ${response.status}.`);
    }
  } catch {
    // UI sync is best-effort and never blocks speaker playback.
  } finally {
    clearTimeout(timer);
  }
}

let currentDeviceVolume = 100; // 0..100, default MAX clean loudness

async function streamNormalizedAudioToDevice(
  ws: WebSocket,
  pcmBuffer: Buffer,
  meta: {
    sampleRate: number;
    channels: 1;
    bitsPerSample: 16;
    mood: string;
    detectedLanguage: RelaySpeechLanguage;
    transcript?: string;
    reply: string;
  }
): Promise<void> {
  if (ws.readyState !== WebSocket.OPEN) return;

  sendJson(ws, {
    type: 'audio_start',
    sampleRate: meta.sampleRate,
    channels: meta.channels,
    bitsPerSample: meta.bitsPerSample,
    totalBytes: pcmBuffer.length,
    volume: currentDeviceVolume,
    mood: meta.mood,
    detectedLanguage: meta.detectedLanguage,
    transcript: meta.transcript || '',
    reply: meta.reply,
  });

  for (let offset = 0; offset < pcmBuffer.length; offset += OUTBOUND_CHUNK_BYTES) {
    if (ws.readyState !== WebSocket.OPEN) break;
    const slice = pcmBuffer.subarray(offset, Math.min(offset + OUTBOUND_CHUNK_BYTES, pcmBuffer.length));
    await new Promise<void>((resolve, reject) => {
      ws.send(slice, { binary: true }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  sendJson(ws, { type: 'audio_end' });
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function processCompletedAudioTurn(ws: WebSocket, session: DeviceSession): Promise<void> {
  const capturedChunks = session.chunks;
  const capturedBytes = session.totalBytes;
  clearStreamBuffers(session);

  if (session.isProcessing) {
    sendJson(ws, { type: 'error', code: 'BUSY', message: 'Previous turn is still processing.' });
    return;
  }

  if (capturedBytes < MIN_AUDIO_BYTES || capturedChunks.length === 0) {
    sendJson(ws, { type: 'error', code: 'EMPTY_AUDIO', message: 'Audio capture too short or empty.' });
    return;
  }

  session.isProcessing = true;
  let mergedPcm: Buffer | null = Buffer.concat(capturedChunks, capturedBytes);
  capturedChunks.length = 0;

  let wavBuffer: Buffer | null = wrapPcmAsWavBuffer(
    mergedPcm,
    EXPECTED_SAMPLE_RATE,
    EXPECTED_CHANNELS,
    EXPECTED_BITS_PER_SAMPLE
  );
  mergedPcm = null; // Release raw PCM buffer immediately

  let normalizedPcm: Buffer | null = null;

  try {
    void notifyPublicApiState({
      vibeyState: 'thinking',
      mood: 'standing',
      language: session.language,
      kidsMode: session.kidsMode,
    });

    const audioBase64 = wavBuffer.toString('base64');
    wavBuffer = null; // Release WAV buffer immediately before network calls

    const stt = await withTimeout(
      transcribeSpeechAudio(audioBase64, 'audio/wav', session.language),
      TURN_PROCESSING_TIMEOUT_MS,
      'Speech-to-text'
    );

    const transcript = (stt.text || '').trim();
    if (!transcript) {
      sendJson(ws, { type: 'error', code: 'NO_SPEECH', message: 'Could not hear speech clearly.' });
      void notifyPublicApiState({ vibeyState: 'idle', mood: 'main' });
      return;
    }

    const chat = await withTimeout(
      runChatCompletion({
        message: transcript.slice(0, 1500),
        language: session.language,
        kidsMode: session.kidsMode,
        history: session.history.slice(-10),
      }),
      TURN_PROCESSING_TIMEOUT_MS,
      'Chat completion'
    );

    session.history.push({ role: 'user', text: transcript });
    session.history.push({ role: 'vibey', text: chat.reply });
    if (session.history.length > 12) {
      session.history.splice(0, session.history.length - 12);
    }

    const tts = await withTimeout(
      synthesizeSpeechAudio(chat.reply, chat.detectedLanguage),
      TURN_PROCESSING_TIMEOUT_MS,
      'Text-to-speech'
    );

    const normalized = await normalizeTtsAudioToPcm(tts.audioBase64, tts.mimeType);
    normalizedPcm = boostPcmLoudness(normalized.pcmBuffer, normalized.sampleRate);

    void notifyPublicApiTurn({
      transcript,
      reply: chat.reply,
      mood: chat.mood,
      detectedLanguage: chat.detectedLanguage,
    });

    const actuator = computeHardwareActuatorState('talking', chat.mood, false);
    void notifyPublicApiState({
      vibeyState: 'talking',
      mood: chat.mood,
      language: chat.detectedLanguage,
      bubbleText: chat.reply,
      actuator,
    });

    await streamNormalizedAudioToDevice(ws, normalizedPcm, {
      sampleRate: normalized.sampleRate,
      channels: normalized.channels,
      bitsPerSample: normalized.bitsPerSample,
      mood: chat.mood,
      detectedLanguage: chat.detectedLanguage,
      transcript,
      reply: chat.reply,
    });

    void notifyPublicApiState({ vibeyState: 'idle', mood: chat.mood });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Audio turn failed.';
    console.error(`[WS] Turn error (${session.deviceId}):`, message);
    sendJson(ws, { type: 'error', code: 'PROCESSING_FAILED', message });
    void notifyPublicApiState({ vibeyState: 'idle', mood: 'sad' });
  } finally {
    mergedPcm = null;
    wavBuffer = null;
    normalizedPcm = null;
    session.isProcessing = false;
  }
}

async function handleCuteVoiceRequest(ws: WebSocket, session: DeviceSession): Promise<void> {
  if (session.isProcessing) return;
  session.isProcessing = true;
  let pcmBuf: Buffer | null = null;
  try {
    const greeting =
      session.language === 'ml'
        ? 'അസ്സലാമു അലൈക്കും കൂട്ടുകാരാ! അൽഹംദുലില്ലാഹ്, നിന്നെ കാണുന്നതിൽ എനിക്ക് വലിയ സന്തോഷമുണ്ട്!'
        : 'Assalamu alaikum friend! Alhamdulillah I am so happy to talk with you!';

    const tts = await withTimeout(
      synthesizeSpeechAudio(greeting, session.language),
      TURN_PROCESSING_TIMEOUT_MS,
      'Cute voice TTS'
    );
    const normalized = await normalizeTtsAudioToPcm(tts.audioBase64, tts.mimeType);
    pcmBuf = boostPcmLoudness(normalized.pcmBuffer, normalized.sampleRate);

    await streamNormalizedAudioToDevice(ws, pcmBuf, {
      sampleRate: normalized.sampleRate,
      channels: normalized.channels,
      bitsPerSample: normalized.bitsPerSample,
      mood: 'happy',
      detectedLanguage: session.language,
      reply: greeting,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Cute voice synthesis failed.';
    sendJson(ws, { type: 'error', code: 'TTS_FAILED', message });
  } finally {
    pcmBuf = null;
    session.isProcessing = false;
  }
}

function startWsAudioServer(): void {
  const configuredToken = getConfiguredDeviceToken();
  if (!configuredToken) {
    console.warn(
      '[WS] WARNING: VIBEY_DEVICE_TOKEN is not set. Connections will be rejected until configured.'
    );
  }

  const activeClients = new Map<WebSocket, { isAlive: boolean; connectedAt: number; busy: boolean }>();

  const readJsonBody = (req: http.IncomingMessage): Promise<Record<string, unknown>> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let total = 0;
      req.on('data', (chunk: Buffer) => {
        total += chunk.length;
        if (total > 64 * 1024) {
          reject(new Error('Payload too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8');
          resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
        } catch {
          reject(new Error('Invalid JSON'));
        }
      });
      req.on('error', reject);
    });

  const getNewestOpenSocket = (): WebSocket | null => {
    let best: WebSocket | null = null;
    let bestTime = -1;
    for (const [ws, meta] of activeClients.entries()) {
      if (ws.readyState === WebSocket.OPEN && meta.connectedAt >= bestTime) {
        best = ws;
        bestTime = meta.connectedAt;
      }
    }
    return best;
  };

  const httpServer = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Device-Token');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.url === '/health' || req.url === '/') {
      const liveCount = Array.from(activeClients.keys()).filter(
        (client) => client.readyState === WebSocket.OPEN
      ).length;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          service: 'vibey-ws-audio',
          wsPath: WS_PATH,
          tokenConfigured: Boolean(getConfiguredDeviceToken()),
          clients: liveCount,
          volume: currentDeviceVolume,
        })
      );
      return;
    }
    if (req.method === 'POST' && req.url === '/api/speak') {
      const expectedToken = getConfiguredDeviceToken();
      const providedToken = extractTokenFromRequest(req);
      if (!expectedToken || !safeTokenEquals(providedToken, expectedToken)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Unauthorized.' }));
        return;
      }

      void (async () => {
        let pcmBuf: Buffer | null = null;
        try {
          const body = await readJsonBody(req);
          const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1500) : '';
          const lang: RelaySpeechLanguage =
            body.language === 'ar' ? 'ar' : body.language === 'ml' ? 'ml' : 'en';
          if (!text) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'Text is required.' }));
            return;
          }

          const targetWs = getNewestOpenSocket();
          if (!targetWs) {
            res.writeHead(409, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'No ESP32 WebSocket client connected.' }));
            return;
          }

          const meta = activeClients.get(targetWs);
          if (meta?.busy) {
            res.writeHead(409, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'ESP32 is currently playing another reply.' }));
            return;
          }

          if (meta) meta.busy = true;
          try {
            const tts = await withTimeout(
              synthesizeSpeechAudio(text, lang),
              TURN_PROCESSING_TIMEOUT_MS,
              'Relay TTS'
            );
            const normalized = await normalizeTtsAudioToPcm(tts.audioBase64, tts.mimeType);
            pcmBuf = boostPcmLoudness(normalized.pcmBuffer, normalized.sampleRate);

            await streamNormalizedAudioToDevice(targetWs, pcmBuf, {
              sampleRate: normalized.sampleRate,
              channels: normalized.channels,
              bitsPerSample: normalized.bitsPerSample,
              mood: 'happy',
              detectedLanguage: lang,
              reply: text,
            });

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                ok: true,
                relayed: true,
                sampleRate: normalized.sampleRate,
                bytes: pcmBuf.length,
              })
            );
          } finally {
            if (meta) meta.busy = false;
            pcmBuf = null;
          }
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Failed to relay speech to ESP32.';
          if (!res.headersSent) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: message }));
          }
        }
      })();
      return;
    }
    if (req.method === 'POST' && req.url === '/api/volume') {
      const expectedToken = getConfiguredDeviceToken();
      const providedToken = extractTokenFromRequest(req);
      if (!expectedToken || !safeTokenEquals(providedToken, expectedToken)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Unauthorized.' }));
        return;
      }

      void (async () => {
        try {
          const body = await readJsonBody(req);
          const raw = Number(body.volume);
          if (!Number.isFinite(raw)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'Volume (0-100) is required.' }));
            return;
          }
          currentDeviceVolume = Math.max(0, Math.min(100, Math.round(raw)));
          let notified = 0;
          for (const ws of activeClients.keys()) {
            if (ws.readyState === WebSocket.OPEN) {
              sendJson(ws, { type: 'set_volume', volume: currentDeviceVolume });
              notified += 1;
            }
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, volume: currentDeviceVolume, notified }));
        } catch (err: unknown) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'Invalid volume request.',
            })
          );
        }
      })();
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_WS_PAYLOAD_BYTES,
  });

  httpServer.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      socket.destroy();
      return;
    }

    if (pathname !== WS_PATH) {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    const expectedToken = getConfiguredDeviceToken();
    const providedToken = extractTokenFromRequest(req);
    if (!expectedToken || !safeTokenEquals(providedToken, expectedToken)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    const clientMeta = { isAlive: true, connectedAt: Date.now(), busy: false };
    activeClients.set(ws, clientMeta);
    ws.on('pong', () => {
      clientMeta.isAlive = true;
    });

    const session: DeviceSession = {
      deviceId: 'vibey-esp32',
      language: 'en',
      kidsMode: false,
      isStreaming: false,
      isProcessing: false,
      chunks: [],
      totalBytes: 0,
      history: [],
      streamTimer: null,
      idleTimer: null,
    };

    resetIdleTimer(ws, session);
    sendJson(ws, {
      type: 'connected',
      sampleRate: EXPECTED_SAMPLE_RATE,
      channels: EXPECTED_CHANNELS,
      bitsPerSample: EXPECTED_BITS_PER_SAMPLE,
      maxDurationMs: MAX_AUDIO_DURATION_MS,
      volume: currentDeviceVolume,
    });

    ws.on('message', (data, isBinary) => {
      resetIdleTimer(ws, session);

      if (isBinary) {
        if (!session.isStreaming) return;
        const buf = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
        if (buf.length === 0) return;

        if (session.totalBytes + buf.length > MAX_AUDIO_BYTES) {
          clearStreamBuffers(session);
          sendJson(ws, {
            type: 'error',
            code: 'AUDIO_TOO_LONG',
            message: `Audio exceeded max duration of ${MAX_AUDIO_DURATION_MS / 1000}s.`,
          });
          return;
        }

        session.chunks.push(Buffer.from(buf));
        session.totalBytes += buf.length;
        return;
      }

      const rawText = typeof data === 'string' ? data : data.toString('utf8');
      if (rawText.length > 4096) {
        sendJson(ws, { type: 'error', code: 'MESSAGE_TOO_LARGE', message: 'Control message too large.' });
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'error', code: 'INVALID_JSON', message: 'Invalid JSON message.' });
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      if (typeof msg.deviceId === 'string' && msg.deviceId.trim()) {
        session.deviceId = msg.deviceId.trim().slice(0, 64);
      }

      switch (type) {
        case 'start': {
          if (session.isProcessing) {
            sendJson(ws, { type: 'error', code: 'BUSY', message: 'Still processing previous turn.' });
            return;
          }
          clearStreamBuffers(session);
          session.language = msg.language === 'ml' ? 'ml' : 'en';
          if (typeof msg.kidsMode === 'boolean') session.kidsMode = msg.kidsMode;
          session.isStreaming = true;
          session.streamTimer = setTimeout(() => {
            if (session.isStreaming) {
              clearStreamBuffers(session);
              sendJson(ws, {
                type: 'error',
                code: 'STREAM_TIMEOUT',
                message: 'Microphone stream timed out before end event.',
              });
            }
          }, STREAM_ACTIVE_TIMEOUT_MS);
          void notifyPublicApiState({
            vibeyState: 'listening',
            mood: 'listening',
            language: session.language,
            kidsMode: session.kidsMode,
          });
          break;
        }
        case 'end': {
          if (!session.isStreaming) {
            sendJson(ws, { type: 'error', code: 'NOT_STREAMING', message: 'No active audio stream.' });
            return;
          }
          void processCompletedAudioTurn(ws, session);
          break;
        }
        case 'cute_voice': {
          if (msg.language === 'ml' || msg.language === 'en') {
            session.language = msg.language;
          }
          void handleCuteVoiceRequest(ws, session);
          break;
        }
        case 'poke': {
          void notifyPublicApiEvent({ type: 'poke', deviceId: session.deviceId });
          break;
        }
        case 'heartbeat': {
          sendJson(ws, { type: 'heartbeat_ack', ts: Date.now() });
          void notifyPublicApiEvent({
            type: 'heartbeat',
            deviceId: session.deviceId,
            firmware: typeof msg.firmware === 'string' ? msg.firmware.slice(0, 32) : undefined,
          });
          break;
        }
        case 'ping': {
          sendJson(ws, { type: 'pong', ts: Date.now() });
          break;
        }
        default: {
          sendJson(ws, { type: 'error', code: 'UNKNOWN_EVENT', message: `Unsupported event: ${type}` });
          break;
        }
      }
    });

    ws.on('error', (err) => {
      console.error(`[WS] Socket error (${session.deviceId}):`, err.message);
      clearStreamBuffers(session);
      activeClients.delete(ws);
    });

    ws.on('close', () => {
      activeClients.delete(ws);
      clearStreamBuffers(session);
      if (session.idleTimer) {
        clearTimeout(session.idleTimer);
        session.idleTimer = null;
      }
    });
  });

  // Prune dead/zombie ESP32 sockets so /health clients count stays accurate
  const keepaliveTimer = setInterval(() => {
    for (const [ws, meta] of activeClients.entries()) {
      if (ws.readyState !== WebSocket.OPEN) {
        activeClients.delete(ws);
        continue;
      }
      if (!meta.isAlive) {
        activeClients.delete(ws);
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      try {
        ws.ping();
      } catch {
        activeClients.delete(ws);
        ws.terminate();
      }
    }
  }, 25_000);

  httpServer.listen(WS_PORT, '0.0.0.0', () => {
    console.log(`Vibey WebSocket audio server listening on ws://0.0.0.0:${WS_PORT}${WS_PATH}`);
  });

  const shutdown = () => {
    clearInterval(keepaliveTimer);
    for (const client of wss.clients) {
      client.close(1001, 'Server shutting down');
    }
    wss.close(() => {
      httpServer.close(() => process.exit(0));
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startWsAudioServer();
