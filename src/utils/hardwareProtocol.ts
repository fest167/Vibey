import type {
  AntennaPattern,
  HardwareActuatorState,
  VibeyMood,
  VibeyState,
} from '../types.ts';

const MOOD_COLORS: Record<VibeyMood, string> = {
  main: '#ffd84d',
  standing: '#ffd84d',
  listening: '#f59e0b',
  happy: '#fde047',
  surprised: '#fbbf24',
  wink: '#facc15',
  sad: '#93c5fd',
  smile: '#fcd34d',
  reading: '#fef08a',
  cozy: '#fdba74',
  sleeping: '#a16207',
};

/** Derives physical LED/actuator signals from Vibey's logical state and mood. */
export function computeHardwareActuatorState(
  vibeyState: VibeyState,
  mood: VibeyMood,
  isMuted: boolean
): HardwareActuatorState {
  const isSpeaking = vibeyState === 'talking' && !isMuted;
  const isListening = vibeyState === 'listening';

  let antennaPattern: AntennaPattern = 'soft_pulse';
  let antennaBrightness = 140;

  switch (vibeyState) {
    case 'sleepy':
      antennaPattern = 'sleep_dim';
      antennaBrightness = 32;
      break;
    case 'listening':
      antennaPattern = 'listening_glow';
      antennaBrightness = 220;
      break;
    case 'thinking':
      antennaPattern = 'thinking_chase';
      antennaBrightness = 190;
      break;
    case 'talking':
      antennaPattern = 'talk_blink';
      antennaBrightness = 255;
      break;
    case 'happy':
    case 'poked':
      antennaPattern = 'happy_flash';
      antennaBrightness = 255;
      break;
    default:
      antennaPattern = 'soft_pulse';
      antennaBrightness = 140;
      break;
  }

  return {
    antennaPattern,
    antennaColor: MOOD_COLORS[mood] || '#ffd84d',
    antennaBrightness,
    isSpeaking,
    isListening,
  };
}
