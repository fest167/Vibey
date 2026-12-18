# Vibey Hardware Bridge Protocol

Vibey exposes a built-in HTTP + Server-Sent Events (SSE) bridge on `server.ts` so a physical Vibey hardware build (ESP32, Raspberry Pi, or an Arduino/USB-serial bridge) can sync LEDs/expressions, send touch/button events, and run headless voice conversations.

## 1. Real-Time State & LED Telemetry

### `GET /api/hardware/stream` (SSE)
Connect with `EventSource` or an HTTP stream client to receive real-time events:
- `event: state` — emitted on connect and whenever Vibey's state, mood, language, or actuator changes.
- `event: hardware_event` — emitted when a physical sensor/button triggers an action.

### `GET /api/hardware/state`
Returns the latest `HardwareStateSnapshot`:
```json
{
  "vibeyState": "talking",
  "mood": "happy",
  "language": "ml",
  "kidsMode": false,
  "isMuted": false,
  "micLevel": 0.14,
  "talkPulse": 4,
  "bubbleText": "...",
  "actuator": {
    "antennaPattern": "talk_blink",
    "antennaColor": "#fde047",
    "antennaBrightness": 255,
    "isSpeaking": true,
    "isListening": false
  },
  "approachingPrayer": null,
  "device": { "deviceId": "vibey-esp32-01", "firmware": "1.0.0", "battery": 92, "lastSeenAt": 1765957000000 },
  "updatedAt": 1765957000000
}
```

### Antenna LED Patterns (`actuator.antennaPattern`)
| `vibeyState` | `antennaPattern` | `antennaBrightness` | Suggested Hardware Behavior |
| --- | --- | --- | --- |
| `idle` | `soft_pulse` | `140` | Gentle breathing LEDs |
| `listening` | `listening_glow` | `220` | Solid bright glow while mic is active |
| `thinking` | `thinking_chase` | `190` | Alternating left/right antenna blink |
| `talking` | `talk_blink` | `255` | Blink/pulse in sync with `talkPulse` / audio |
| `happy` / `poked` | `happy_flash` | `255` | Cheerful double flash + optional chime |
| `sleepy` | `sleep_dim` | `32` | Low warm nightlight |

## 2. Sending Sensor & Button Events (`POST /api/hardware/event`)

Send physical input events from the hardware unit to control both the hardware state and any connected Web UI:

```json
{
  "type": "poke",
  "deviceId": "vibey-esp32-01",
  "firmware": "1.0.0",
  "battery": 92
}
```

Supported `type` values:
- `poke` — tummy touch/capacitive sensor pressed
- `wake` — wake button/motion trigger
- `mic_toggle` — push-to-talk hardware button
- `play_cute_voice` — triggers Vibey's cute voice greeting button
- `set_language` — requires `"language": "en" | "ml"`
- `set_kids_mode` — requires `"kidsMode": true | false`
- `set_mute` — requires `"isMuted": true | false`
- `heartbeat` — updates `device` status without triggering UI actions

## 3. Standalone Headless Voice Turn (`POST /api/hardware/converse`)

For standalone hardware (e.g., Raspberry Pi or ESP32-S3 with mic + speaker, no browser required):

Request:
```json
{
  "audioBase64": "<base64-encoded-audio>",
  "mimeType": "audio/wav",
  "language": "ml",
  "kidsMode": false,
  "includeAudio": true
}
```
*(You can pass `"text"` instead of `"audioBase64"` for text-to-speech turns.)*

Response:
```json
{
  "transcript": "...",
  "reply": "...",
  "mood": "happy",
  "detectedLanguage": "ml",
  "actuator": { "antennaPattern": "talk_blink", "antennaColor": "#fde047", "antennaBrightness": 255, "isSpeaking": true, "isListening": false },
  "audioBase64": "<base64-wav-or-mp3>",
  "mimeType": "audio/wav"
}
```

## 4. Raw Binary Audio Endpoint (`GET /api/tts/raw` & `POST /api/tts?format=raw`)

For microcontrollers that stream audio directly to an I2S DAC without base64 decoding:
- `GET /api/tts/raw?text=Hello&lang=en` -> returns raw `audio/mpeg` or `audio/wav` bytes.
- `POST /api/tts?format=raw` with `{ "text": "...", "language": "ml" }` -> returns raw `audio/wav` bytes.
