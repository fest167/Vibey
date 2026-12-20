import { SerialPort } from 'serialport';
import type {
  HardwareDeviceInfo,
  HardwareEventPayload,
  HardwareEventType,
  HardwareStateSnapshot,
  SerialConnectionStatus,
  SerialPortOption,
} from '../src/types.ts';

const VALID_INCOMING_EVENTS = new Set<HardwareEventType>([
  'poke',
  'wake',
  'mic_toggle',
  'play_cute_voice',
  'set_language',
  'set_kids_mode',
  'set_mute',
  'heartbeat',
]);

const LOG_LIMIT = 30;
const AUTO_CONNECT_INTERVAL_MS = 4500;

function detectEsp32Chip(vendorId?: string, productId?: string, friendlyName?: string): {
  isLikelyEsp32: boolean;
  chipLabel?: string;
} {
  const vid = (vendorId || '').toUpperCase();
  const pid = (productId || '').toUpperCase();
  const name = (friendlyName || '').toLowerCase();

  if (vid === '10C4' && pid === 'EA60') {
    return { isLikelyEsp32: true, chipLabel: 'CP210x (DOIT ESP32)' };
  }
  if (vid === '1A86' && (pid === '7523' || pid === '55D4' || pid === '7522')) {
    return { isLikelyEsp32: true, chipLabel: 'CH340 / CH9102 USB-Serial' };
  }
  if (vid === '303A') {
    return { isLikelyEsp32: true, chipLabel: 'Espressif Native USB' };
  }
  if (vid === '0403') {
    return { isLikelyEsp32: true, chipLabel: 'FTDI USB-UART' };
  }
  if (name.includes('cp210') || name.includes('ch340') || name.includes('usb-serial') || name.includes('uart')) {
    return { isLikelyEsp32: true, chipLabel: 'USB-UART Bridge' };
  }
  return { isLikelyEsp32: false };
}

function formatSerialError(err: unknown, portPath: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/access denied|ebusy|permission denied/i.test(raw)) {
    return `${portPath} is busy in another program (e.g. Arduino IDE Serial Monitor). Close it and try Connect again.`;
  }
  if (/file not found|cannot find|enoent/i.test(raw)) {
    return `${portPath} was not found. Check the USB cable and refresh ports.`;
  }
  return raw;
}

export interface SerialBridgeCallbacks {
  onHardwareEvent: (event: HardwareEventPayload) => void;
  onStatusChange: (status: SerialConnectionStatus) => void;
  getLatestSnapshot: () => HardwareStateSnapshot;
  onAudioComplete?: (pcmBuffer: Buffer, sampleRate: number, language?: 'en' | 'ml') => Promise<void>;
}

export class Esp32SerialBridge {
  private callbacks: SerialBridgeCallbacks;
  private activePort: SerialPort | null = null;
  private lineBuffer = '';
  private connected = false;
  private connecting = false;
  private portPath: string | null = null;
  private baudRate = 115200;
  private autoConnect = false;
  private preferredPort: string | null = null;
  private lastError: string | null = null;
  private lastConnectedAt: number | null = null;
  private lastHeartbeatAt: number | null = null;
  private device: HardwareDeviceInfo | null = null;
  private recentLogs: SerialConnectionStatus['recentLogs'] = [];
  private autoConnectTimer: ReturnType<typeof setInterval> | null = null;
  private lastStateSentKey = '';
  private lastStateSentAt = 0;
  private audioChunks: Buffer[] = [];
  private audioBytes = 0;
  private audioSampleRate = 16000;
  private audioLanguage: 'en' | 'ml' | undefined = undefined;
  private isCapturingAudio = false;
  private isStreamingSpeaker = false;

  constructor(callbacks: SerialBridgeCallbacks) {
    this.callbacks = callbacks;
  }

  private pushLog(direction: 'in' | 'out' | 'info' | 'error', message: string): void {
    this.recentLogs.push({
      timestamp: Date.now(),
      direction,
      message: message.slice(0, 240),
    });
    if (this.recentLogs.length > LOG_LIMIT) {
      this.recentLogs.splice(0, this.recentLogs.length - LOG_LIMIT);
    }
  }

  private emitStatus(): void {
    this.callbacks.onStatusChange(this.getStatus());
  }

  public getStatus(): SerialConnectionStatus {
    return {
      connected: this.connected,
      connecting: this.connecting,
      port: this.portPath,
      baudRate: this.baudRate,
      autoConnect: this.autoConnect,
      preferredPort: this.preferredPort,
      lastError: this.lastError,
      lastConnectedAt: this.lastConnectedAt,
      lastHeartbeatAt: this.lastHeartbeatAt,
      device: this.device,
      recentLogs: [...this.recentLogs],
    };
  }

  public async listPorts(): Promise<SerialPortOption[]> {
    const ports = await SerialPort.list();
    return ports
      .map((p) => {
        const friendlyName = (p as { friendlyName?: string }).friendlyName;
        const detection = detectEsp32Chip(p.vendorId, p.productId, friendlyName);
        return {
          path: p.path,
          manufacturer: p.manufacturer,
          friendlyName,
          vendorId: p.vendorId,
          productId: p.productId,
          serialNumber: p.serialNumber,
          isLikelyEsp32: detection.isLikelyEsp32,
          chipLabel: detection.chipLabel,
        };
      })
      .sort((a, b) => Number(b.isLikelyEsp32) - Number(a.isLikelyEsp32) || a.path.localeCompare(b.path));
  }

  public setAutoConnect(enabled: boolean, preferredPort?: string | null): void {
    this.autoConnect = enabled;
    if (preferredPort !== undefined) {
      this.preferredPort = preferredPort;
    }
    if (enabled) {
      this.startAutoConnectLoop();
    } else {
      this.stopAutoConnectLoop();
    }
    this.emitStatus();
  }

  private startAutoConnectLoop(): void {
    if (this.autoConnectTimer) return;
    this.autoConnectTimer = setInterval(() => {
      if (!this.autoConnect || this.connected || this.connecting) return;
      void this.tryAutoConnect();
    }, AUTO_CONNECT_INTERVAL_MS);
  }

  private stopAutoConnectLoop(): void {
    if (this.autoConnectTimer) {
      clearInterval(this.autoConnectTimer);
      this.autoConnectTimer = null;
    }
  }

  private async tryAutoConnect(): Promise<void> {
    try {
      const ports = await this.listPorts();
      if (ports.length === 0) return;
      const target =
        (this.preferredPort && ports.find((p) => p.path === this.preferredPort)) ||
        ports.find((p) => p.isLikelyEsp32);
      if (!target) return;
      await this.connect(target.path, this.baudRate, true);
    } catch {
      // Auto-connect retries silently
    }
  }

  public async connect(
    targetPort?: string,
    baudRate = 115200,
    autoConnect?: boolean
  ): Promise<SerialConnectionStatus> {
    if (typeof autoConnect === 'boolean') {
      this.autoConnect = autoConnect;
      if (autoConnect) this.startAutoConnectLoop();
      else this.stopAutoConnectLoop();
    }

    let resolvedPort = targetPort?.trim() || this.preferredPort || '';
    if (!resolvedPort) {
      const ports = await this.listPorts();
      const espPort = ports.find((p) => p.isLikelyEsp32) || ports[0];
      if (!espPort) {
        this.lastError = 'No serial ports found. Plug in your DOIT ESP32 DEVKIT V1 via USB.';
        this.pushLog('error', this.lastError);
        this.emitStatus();
        throw new Error(this.lastError);
      }
      resolvedPort = espPort.path;
    }

    if (this.connected && this.portPath === resolvedPort && this.baudRate === baudRate) {
      return this.getStatus();
    }

    await this.disconnect(false);

    this.connecting = true;
    this.portPath = resolvedPort;
    this.preferredPort = resolvedPort;
    this.baudRate = baudRate;
    this.lastError = null;
    this.emitStatus();

    const port = new SerialPort({
      path: resolvedPort,
      baudRate,
      autoOpen: false,
      rtscts: false,
    });

    await new Promise<void>((resolve, reject) => {
      port.open((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    }).catch((err) => {
      this.connecting = false;
      this.connected = false;
      this.lastError = formatSerialError(err, resolvedPort);
      this.pushLog('error', this.lastError);
      this.emitStatus();
      throw new Error(this.lastError);
    });

    // Keep DTR/RTS deasserted so DOIT ESP32 DEVKIT V1 runs normally instead of resetting
    port.set({ dtr: false, rts: false }, () => {});

    this.activePort = port;
    this.lineBuffer = '';
    this.connected = true;
    this.connecting = false;
    this.lastConnectedAt = Date.now();
    this.lastError = null;
    this.pushLog('info', `Connected to ${resolvedPort} at ${baudRate} baud`);

    port.on('data', (chunk: Buffer) => {
      this.handleIncomingData(chunk);
    });

    port.on('error', (err: Error) => {
      this.lastError = formatSerialError(err, resolvedPort);
      this.pushLog('error', this.lastError);
      this.emitStatus();
    });

    port.on('close', () => {
      const wasConnected = this.connected;
      this.activePort = null;
      this.connected = false;
      this.connecting = false;
      if (wasConnected) {
        this.pushLog('info', `Disconnected from ${resolvedPort}`);
      }
      this.emitStatus();
    });

    this.emitStatus();
    this.sendPing();
    this.sendState(this.callbacks.getLatestSnapshot(), true);
    return this.getStatus();
  }

  public async disconnect(disableAutoConnect = true): Promise<SerialConnectionStatus> {
    if (disableAutoConnect) {
      this.autoConnect = false;
      this.stopAutoConnectLoop();
    }
    const port = this.activePort;
    this.activePort = null;
    this.connected = false;
    this.connecting = false;
    if (port && port.isOpen) {
      await new Promise<void>((resolve) => {
        port.close(() => resolve());
      });
    }
    this.emitStatus();
    return this.getStatus();
  }

  private handleIncomingData(chunk: Buffer): void {
    this.lineBuffer += chunk.toString('utf8');
    let newlineIdx = this.lineBuffer.indexOf('\n');
    while (newlineIdx !== -1) {
      const rawLine = this.lineBuffer.slice(0, newlineIdx).replace(/\r$/, '').trim();
      this.lineBuffer = this.lineBuffer.slice(newlineIdx + 1);
      if (rawLine) {
        this.processLine(rawLine);
      }
      newlineIdx = this.lineBuffer.indexOf('\n');
    }
    if (this.lineBuffer.length > 16384) {
      this.lineBuffer = this.lineBuffer.slice(-1024);
    }
  }

  private processLine(line: string): void {
    if (!line.startsWith('{')) {
      this.pushLog('in', line);
      this.emitStatus();
      return;
    }

    try {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      const type = typeof parsed.type === 'string' ? parsed.type : '';
      if (type !== 'audio_chunk') {
        this.pushLog('in', line);
      }

      if (type === 'audio_start') {
        this.audioChunks = [];
        this.audioBytes = 0;
        this.audioSampleRate =
          typeof parsed.sampleRate === 'number' && parsed.sampleRate >= 8000
            ? parsed.sampleRate
            : 16000;
        this.audioLanguage =
          parsed.language === 'ml' ? 'ml' : parsed.language === 'en' ? 'en' : undefined;
        this.isCapturingAudio = true;
        this.emitStatus();
        return;
      }

      if (type === 'audio_chunk') {
        if (!this.isCapturingAudio || typeof parsed.data !== 'string') return;
        const chunk = Buffer.from(parsed.data, 'base64');
        if (chunk.length > 0 && this.audioBytes + chunk.length <= 384000) {
          this.audioChunks.push(chunk);
          this.audioBytes += chunk.length;
        }
        return;
      }

      if (type === 'audio_end') {
        const chunks = this.audioChunks;
        const total = this.audioBytes;
        const rate = this.audioSampleRate;
        const lang = this.audioLanguage;
        this.audioChunks = [];
        this.audioBytes = 0;
        this.isCapturingAudio = false;
        this.emitStatus();

        if (total >= 3200 && chunks.length > 0 && this.callbacks.onAudioComplete) {
          const merged = Buffer.concat(chunks, total);
          chunks.length = 0;
          void this.callbacks.onAudioComplete(merged, rate, lang);
        }
        return;
      }

      const deviceId =
        typeof parsed.deviceId === 'string' && parsed.deviceId.trim()
          ? parsed.deviceId.trim().slice(0, 64)
          : this.device?.deviceId || 'vibey-esp32';
      const firmware =
        typeof parsed.firmware === 'string' && parsed.firmware.trim()
          ? parsed.firmware.trim().slice(0, 32)
          : this.device?.firmware;
      const battery = typeof parsed.battery === 'number' ? parsed.battery : this.device?.battery;

      if (type === 'hello' || type === 'pong' || type === 'heartbeat') {
        this.lastHeartbeatAt = Date.now();
        this.device = {
          deviceId,
          firmware,
          battery,
          lastSeenAt: this.lastHeartbeatAt,
        };
        if (type === 'hello') {
          this.sendState(this.callbacks.getLatestSnapshot(), true);
        }
        this.emitStatus();
      }

      if (VALID_INCOMING_EVENTS.has(type as HardwareEventType)) {
        const eventPayload: HardwareEventPayload = {
          type: type as HardwareEventType,
          deviceId,
          firmware,
          battery,
          language: parsed.language === 'ml' ? 'ml' : parsed.language === 'en' ? 'en' : undefined,
          kidsMode: typeof parsed.kidsMode === 'boolean' ? parsed.kidsMode : undefined,
          isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : undefined,
          timestamp: Date.now(),
        };
        this.callbacks.onHardwareEvent(eventPayload);
      }
    } catch {
      // Ignore non-JSON or partial boot log lines
      this.emitStatus();
    }
  }

  private writeJson(payload: Record<string, unknown>): boolean {
    if (!this.activePort || !this.activePort.isOpen) return false;
    const line = `${JSON.stringify(payload)}\n`;
    this.activePort.write(line, (err) => {
      if (err) {
        this.lastError = formatSerialError(err, this.portPath || 'serial');
        this.pushLog('error', this.lastError);
        this.emitStatus();
      }
    });
    return true;
  }

  public sendPing(): boolean {
    const ok = this.writeJson({ type: 'ping', ts: Date.now() });
    if (ok) {
      this.pushLog('out', '{"type":"ping"}');
      this.emitStatus();
    }
    return ok;
  }

  private writeLineAsync(line: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.activePort || !this.activePort.isOpen) {
        reject(new Error('Serial port is not open.'));
        return;
      }
      this.activePort.write(line, (err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  }

  public sendMicCommand(action: 'start' | 'stop', language: 'en' | 'ml' = 'en'): boolean {
    const payload =
      action === 'start'
        ? { type: 'mic_start', language }
        : { type: 'mic_stop' };
    const ok = this.writeJson(payload);
    if (ok) {
      this.pushLog('out', JSON.stringify(payload));
      this.emitStatus();
    }
    return ok;
  }

  public async streamSpeakerPcm(pcmBuffer: Buffer, sampleRate: number): Promise<void> {
    if (!this.connected || !this.activePort?.isOpen || pcmBuffer.length === 0) return;
    if (this.isStreamingSpeaker) return;
    this.isStreamingSpeaker = true;
    try {
      this.pushLog('out', `{"type":"spk_start","sampleRate":${sampleRate},"bytes":${pcmBuffer.length}}`);
      this.emitStatus();
      await this.writeLineAsync(
        `${JSON.stringify({ type: 'spk_start', sampleRate, channels: 1, bitsPerSample: 16 })}\n`
      );

      const CHUNK_BYTES = 1024;
      for (let offset = 0; offset < pcmBuffer.length; offset += CHUNK_BYTES) {
        if (!this.connected || !this.activePort?.isOpen) break;
        const slice = pcmBuffer.subarray(offset, Math.min(offset + CHUNK_BYTES, pcmBuffer.length));
        await this.writeLineAsync(
          `${JSON.stringify({ type: 'spk_chunk', data: slice.toString('base64') })}\n`
        );
        const chunkDurationMs = Math.max(
          8,
          Math.floor((slice.length / (Math.max(8000, sampleRate) * 2)) * 1000) - 2
        );
        await new Promise((r) => setTimeout(r, chunkDurationMs));
      }

      if (this.connected && this.activePort?.isOpen) {
        await this.writeLineAsync('{"type":"spk_end"}\n');
      }
      this.pushLog('out', '{"type":"spk_end"}');
      this.emitStatus();
    } finally {
      this.isStreamingSpeaker = false;
    }
  }

  public sendState(snapshot: HardwareStateSnapshot, force = false): void {
    if (!this.connected || !this.activePort?.isOpen) return;
    const stateKey = [
      snapshot.vibeyState,
      snapshot.mood,
      snapshot.language,
      snapshot.kidsMode,
      snapshot.isMuted,
      snapshot.actuator.antennaPattern,
      snapshot.actuator.antennaBrightness,
    ].join('|');

    const now = Date.now();
    if (!force && stateKey === this.lastStateSentKey && now - this.lastStateSentAt < 250) {
      return;
    }

    this.lastStateSentKey = stateKey;
    this.lastStateSentAt = now;

    this.writeJson({
      type: 'state',
      vibeyState: snapshot.vibeyState,
      mood: snapshot.mood,
      language: snapshot.language,
      kidsMode: snapshot.kidsMode,
      isMuted: snapshot.isMuted,
      pattern: snapshot.actuator.antennaPattern,
      color: snapshot.actuator.antennaColor,
      brightness: snapshot.actuator.antennaBrightness,
      isSpeaking: snapshot.actuator.isSpeaking,
      isListening: snapshot.actuator.isListening,
      talkPulse: snapshot.talkPulse,
      micLevel: snapshot.micLevel,
    });
  }
}
