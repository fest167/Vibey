import 'dotenv/config';
import type { HardwareEventPayload, HardwareStateSnapshot } from '../src/types.ts';
import { computeHardwareActuatorState } from '../src/utils/hardwareProtocol.ts';
import { resampleMonoPcm } from './audioNormalizer.ts';
import { DEFAULT_SERIAL_BAUD, Esp32SerialBridge } from './serialBridge.ts';

const VIBEY_API_URL = (process.env.VIBEY_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
const SERIAL_PORT = (process.env.VIBEY_SERIAL_PORT || '').trim() || undefined;
const SERIAL_BAUD = Number(process.env.VIBEY_SERIAL_BAUD || DEFAULT_SERIAL_BAUD);

let latestSnapshot: HardwareStateSnapshot = {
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

let lastPlayedSpeechId = 0;
let isFetchingSpeech = false;

async function postEventToVibey(event: HardwareEventPayload): Promise<void> {
  try {
    await fetch(`${VIBEY_API_URL}/api/hardware/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
  } catch (err) {
    console.error('[USB-BRIDGE] Failed to forward hardware event:', err instanceof Error ? err.message : err);
  }
}

async function fetchAndStreamSpeech(bridge: Esp32SerialBridge): Promise<void> {
  if (isFetchingSpeech) return;
  isFetchingSpeech = true;
  try {
    const res = await fetch(`${VIBEY_API_URL}/api/hardware/speech-audio`);
    if (!res.ok) return;
    const wavBuf = Buffer.from(await res.arrayBuffer());
    if (wavBuf.length <= 44 || wavBuf.toString('ascii', 0, 4) !== 'RIFF') return;

    const sampleRate = wavBuf.readUInt32LE(24) || 44100;
    const rawPcm = wavBuf.subarray(44);
    const pcm8k = resampleMonoPcm(rawPcm, sampleRate, 8000);
    console.log(`[USB-BRIDGE] Streaming ${pcm8k.length} bytes @ 8000 Hz (u-law) to ESP32`);
    await bridge.streamSpeakerPcm(pcm8k, 8000);
  } catch (err) {
    console.error('[USB-BRIDGE] Failed to stream speech:', err instanceof Error ? err.message : err);
  } finally {
    isFetchingSpeech = false;
  }
}

async function pollStateLoop(bridge: Esp32SerialBridge): Promise<void> {
  try {
    const res = await fetch(`${VIBEY_API_URL}/api/hardware/state`);
    if (!res.ok) return;
    const snap = (await res.json()) as HardwareStateSnapshot & { pendingSpeechId?: number };
    latestSnapshot = snap;
    bridge.sendState(snap);

    if (typeof snap.pendingSpeechId === 'number' && snap.pendingSpeechId > lastPlayedSpeechId) {
      lastPlayedSpeechId = snap.pendingSpeechId;
      if (bridge.getStatus().connected && !snap.isMuted) {
        await fetchAndStreamSpeech(bridge);
      }
    }
  } catch {
    // Vibey server may still be starting up; retry on next tick
  }
}

async function main(): Promise<void> {
  console.log(`[USB-BRIDGE] Connecting to Vibey backend at ${VIBEY_API_URL}`);

  const bridge = new Esp32SerialBridge({
    onHardwareEvent: (ev) => {
      void postEventToVibey(ev);
    },
    onStatusChange: (status) => {
      if (status.connected) {
        console.log(`[USB-BRIDGE] Serial connected: ${status.port} @ ${status.baudRate} baud`);
      } else if (status.lastError) {
        console.warn(`[USB-BRIDGE] Serial notice: ${status.lastError}`);
      }
    },
    getLatestSnapshot: () => latestSnapshot,
  });

  bridge.setAutoConnect(true, SERIAL_PORT ?? null);
  try {
    await bridge.connect(SERIAL_PORT, SERIAL_BAUD, true);
  } catch (err) {
    console.warn(
      '[USB-BRIDGE] Initial connect waiting for ESP32:',
      err instanceof Error ? err.message : err
    );
  }

  const timer = setInterval(() => {
    void pollStateLoop(bridge);
  }, 400);

  const shutdown = async () => {
    clearInterval(timer);
    await bridge.disconnect(true);
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
}

void main();
