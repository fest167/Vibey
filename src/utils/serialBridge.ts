import type { SerialConnectionStatus, SerialPortOption } from '../types';

export async function fetchSerialPorts(): Promise<SerialPortOption[]> {
  const res = await fetch('/api/hardware/serial/ports');
  if (!res.ok) {
    throw new Error('Failed to load serial ports.');
  }
  const data = (await res.json()) as { ports?: SerialPortOption[] };
  return Array.isArray(data.ports) ? data.ports : [];
}

export async function fetchSerialStatus(): Promise<SerialConnectionStatus> {
  const res = await fetch('/api/hardware/serial/status');
  if (!res.ok) {
    throw new Error('Failed to read device status.');
  }
  return (await res.json()) as SerialConnectionStatus;
}

export async function connectSerialDevice(options: {
  port?: string;
  baudRate?: number;
  autoConnect?: boolean;
}): Promise<SerialConnectionStatus> {
  const res = await fetch('/api/hardware/serial/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  const data = (await res.json()) as SerialConnectionStatus & {
    error?: string;
    status?: SerialConnectionStatus;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not connect to physical device.');
  }
  return data;
}

export async function disconnectSerialDevice(): Promise<SerialConnectionStatus> {
  const res = await fetch('/api/hardware/serial/disconnect', {
    method: 'POST',
  });
  if (!res.ok) {
    throw new Error('Failed to disconnect device.');
  }
  return (await res.json()) as SerialConnectionStatus;
}

export async function setSerialAutoConnect(
  autoConnect: boolean,
  preferredPort?: string | null
): Promise<SerialConnectionStatus> {
  const res = await fetch('/api/hardware/serial/auto-connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ autoConnect, preferredPort }),
  });
  if (!res.ok) {
    throw new Error('Failed to update auto-connect setting.');
  }
  return (await res.json()) as SerialConnectionStatus;
}

export async function pingSerialDevice(): Promise<SerialConnectionStatus> {
  const res = await fetch('/api/hardware/serial/ping', {
    method: 'POST',
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    status?: SerialConnectionStatus;
  };
  if (!res.ok || !data.status) {
    throw new Error(data.error || 'Ping failed.');
  }
  return data.status;
}

export async function speakOnSerialDevice(text: string, language: string): Promise<void> {
  const res = await fetch('/api/hardware/serial/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Failed to speak on ESP32.');
  }
}

export async function controlSerialMic(
  action: 'start' | 'stop',
  language: string
): Promise<void> {
  const res = await fetch('/api/hardware/serial/mic', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, language }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Failed to control ESP32 microphone.');
  }
}

export interface SerialTurnPayload {
  transcript: string;
  reply: string;
  mood: string;
  detectedLanguage: 'en' | 'ml';
  timestamp: number;
}

export function subscribeSerialTurns(
  onTurn: (turn: SerialTurnPayload) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  const source = new EventSource('/api/hardware/stream');
  const listener = (ev: MessageEvent) => {
    try {
      const parsed = JSON.parse(String(ev.data)) as SerialTurnPayload;
      if (parsed && parsed.transcript && parsed.reply) {
        onTurn(parsed);
      }
    } catch {
      // Ignore malformed turn payloads
    }
  };

  source.addEventListener('serial_turn', listener);
  return () => {
    source.removeEventListener('serial_turn', listener);
    source.close();
  };
}

export function subscribeSerialStatus(
  onStatus: (status: SerialConnectionStatus) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  const source = new EventSource('/api/hardware/stream');
  const listener = (ev: MessageEvent) => {
    try {
      const parsed = JSON.parse(String(ev.data)) as SerialConnectionStatus;
      if (parsed && typeof parsed.connected === 'boolean') {
        onStatus(parsed);
      }
    } catch {
      // Ignore malformed status payloads
    }
  };

  source.addEventListener('serial_status', listener);
  return () => {
    source.removeEventListener('serial_status', listener);
    source.close();
  };
}
