export type Language = 'en' | 'ml';

export type VibeyMood =
  | 'main'
  | 'standing'
  | 'listening'
  | 'happy'
  | 'surprised'
  | 'wink'
  | 'sad'
  | 'smile'
  | 'reading'
  | 'cozy'
  | 'sleeping';

export type VibeyState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'talking'
  | 'happy'
  | 'poked'
  | 'sleepy';

export interface ChatMessage {
  id: string;
  role: 'user' | 'vibey';
  text: string;
  language: Language;
  mood?: VibeyMood;
  audioUrl?: string;
  timestamp: number;
}

export interface DailyReminder {
  date: string;
  language: Language;
  title: string;
  reminder: string;
  arabicOrPhrase: string;
  topic: 'dua' | 'kindness' | 'gratitude';
}

export type TreasuryCategory = 'dua' | 'story' | 'reminder';

export interface TreasuryItem {
  id: string;
  sourceId: string;
  category: TreasuryCategory;
  title: string;
  content: string;
  arabicOrPhrase?: string;
  language: Language;
  audioUrl?: string;
  savedAt: number;
}

export type AntennaPattern =
  | 'soft_pulse'
  | 'listening_glow'
  | 'thinking_chase'
  | 'talk_blink'
  | 'happy_flash'
  | 'sleep_dim';

export interface HardwareActuatorState {
  antennaPattern: AntennaPattern;
  antennaColor: string;
  antennaBrightness: number; // 0-255
  isSpeaking: boolean;
  isListening: boolean;
}

export interface HardwareDeviceInfo {
  deviceId: string;
  firmware?: string;
  battery?: number;
  lastSeenAt: number;
}

export interface HardwareStateSnapshot {
  vibeyState: VibeyState;
  mood: VibeyMood;
  language: Language;
  kidsMode: boolean;
  isMuted: boolean;
  micLevel: number;
  talkPulse: number;
  bubbleText: string | null;
  actuator: HardwareActuatorState;
  approachingPrayer: {
    name: string;
    formatted: string;
    minutesToNext: number;
  } | null;
  device: HardwareDeviceInfo | null;
  updatedAt: number;
}

export type HardwareEventType =
  | 'poke'
  | 'wake'
  | 'mic_toggle'
  | 'play_cute_voice'
  | 'set_language'
  | 'set_kids_mode'
  | 'set_mute'
  | 'heartbeat';

export interface HardwareEventPayload {
  type: HardwareEventType;
  deviceId?: string;
  firmware?: string;
  battery?: number;
  language?: Language;
  kidsMode?: boolean;
  isMuted?: boolean;
  timestamp?: number;
}

export interface SerialPortOption {
  path: string;
  manufacturer?: string;
  friendlyName?: string;
  vendorId?: string;
  productId?: string;
  serialNumber?: string;
  isLikelyEsp32: boolean;
  chipLabel?: string;
}

export interface SerialConnectionStatus {
  connected: boolean;
  connecting: boolean;
  port: string | null;
  baudRate: number;
  autoConnect: boolean;
  preferredPort: string | null;
  lastError: string | null;
  lastConnectedAt: number | null;
  lastHeartbeatAt: number | null;
  device: HardwareDeviceInfo | null;
  recentLogs: Array<{
    timestamp: number;
    direction: 'in' | 'out' | 'info' | 'error';
    message: string;
  }>;
}
