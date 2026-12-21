import type {
  HardwareDeviceInfo,
  HardwareEventPayload,
  HardwareStateSnapshot,
  Language,
  VibeyMood,
  VibeyState,
} from '../types';

export interface HardwareStateUpdate {
  vibeyState: VibeyState;
  mood: VibeyMood;
  language: Language;
  kidsMode: boolean;
  isMuted: boolean;
  micLevel: number;
  talkPulse: number;
  bubbleText: string | null;
  approachingPrayer: {
    name: string;
    formatted: string;
    minutesToNext: number;
  } | null;
}

let lastDiscreteKey = '';
let lastPublishedAt = 0;
let pendingUpdate: HardwareStateUpdate | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

async function sendState(update: HardwareStateUpdate): Promise<void> {
  lastPublishedAt = Date.now();
  try {
    await fetch('/api/hardware/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update),
    });
  } catch {
    // Hardware bridge sync is best-effort and never blocks the UI
  }
}

/**
 * Publishes Vibey's current state to the hardware bridge.
 * Discrete state/mood/language changes flush immediately; high-frequency pulse/mic updates throttle to 200ms.
 */
export function publishHardwareState(update: HardwareStateUpdate): void {
  const discreteKey = [
    update.vibeyState,
    update.mood,
    update.language,
    update.kidsMode,
    update.isMuted,
    update.bubbleText ?? '',
    update.approachingPrayer?.name ?? '',
  ].join('|');

  const isDiscreteChange = discreteKey !== lastDiscreteKey;
  lastDiscreteKey = discreteKey;

  if (isDiscreteChange || Date.now() - lastPublishedAt >= 200) {
    if (flushTimer !== null) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    pendingUpdate = null;
    void sendState(update);
    return;
  }

  pendingUpdate = update;
  if (flushTimer === null) {
    const delay = Math.max(20, 200 - (Date.now() - lastPublishedAt));
    flushTimer = setTimeout(() => {
      flushTimer = null;
      if (pendingUpdate) {
        const next = pendingUpdate;
        pendingUpdate = null;
        void sendState(next);
      }
    }, delay);
  }
}

/** Subscribes to real-time commands/events sent by physical Vibey hardware over SSE. */
export function subscribeHardwareEvents(
  onEvent: (event: HardwareEventPayload) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => { };
  }

  const source = new EventSource('/api/hardware/stream');
  const listener = (ev: MessageEvent) => {
    try {
      const parsed = JSON.parse(String(ev.data)) as HardwareEventPayload;
      if (parsed && parsed.type) {
        onEvent(parsed);
      }
    } catch {
      // Ignore malformed SSE payloads
    }
  };

  source.addEventListener('hardware_event', listener);
  return () => {
    source.removeEventListener('hardware_event', listener);
    source.close();
  };
}

export async function fetchHardwareState(): Promise<HardwareStateSnapshot> {
  const res = await fetch('/api/hardware/state');
  if (!res.ok) {
    throw new Error('Failed to fetch hardware state.');
  }
  return (await res.json()) as HardwareStateSnapshot;
}

export function subscribeHardwareState(
  onState: (state: HardwareStateSnapshot) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  const source = new EventSource('/api/hardware/stream');
  const listener = (ev: MessageEvent) => {
    try {
      const parsed = JSON.parse(String(ev.data)) as HardwareStateSnapshot;
      if (parsed && typeof parsed.updatedAt === 'number') {
        onState(parsed);
      }
    } catch {
      // Ignore malformed state payloads
    }
  };

  source.addEventListener('state', listener);
  return () => {
    source.removeEventListener('state', listener);
    source.close();
  };
}

export function isWirelessDeviceOnline(device: HardwareDeviceInfo | null | undefined): boolean {
  if (!device || !device.lastSeenAt) return false;
  return Date.now() - device.lastSeenAt < 60000;
}

export async function pingWirelessDevice(): Promise<void> {
  await fetch('/api/hardware/state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vibeyState: 'happy', mood: 'happy' }),
  });
}

export async function speakOnWirelessDevice(text: string, language: string): Promise<void> {
  const res = await fetch('/api/hardware/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) {
    throw new Error('Failed to queue speech on wireless ESP32.');
  }
}

export async function setWirelessSpeakerVolume(volume: number): Promise<{
  ok: boolean;
  volume: number;
  notified?: number;
}> {
  const clamped = Math.max(0, Math.min(100, Math.round(volume)));
  const res = await fetch('/api/hardware/volume', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ volume: clamped }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    volume?: number;
    notified?: number;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update ESP32 speaker volume.');
  }
  return {
    ok: Boolean(data.ok),
    volume: typeof data.volume === 'number' ? data.volume : clamped,
    notified: data.notified,
  };
}
