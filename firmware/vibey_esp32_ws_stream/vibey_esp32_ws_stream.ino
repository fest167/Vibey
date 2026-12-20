/*
 * Vibey WebSocket Live Audio Streaming Firmware — DOIT ESP32 DEVKIT V1
 * Target Core: Arduino ESP32 Core 3.x
 *
 * Required Arduino Library (install via Arduino IDE Library Manager):
 *   - WebSockets by Markus Sattler (Links2004/arduinoWebSockets)
 *
 * Arduino IDE Settings:
 *   Board:           DOIT ESP32 DEVKIT V1
 *   Port:            COM9 (or COM5)
 *   Upload Speed:    115200
 *   Flash Frequency: 80MHz
 *   Flash Mode:      QIO
 *
 * Pinout:
 *   [INMP441 Microphone - I2S_NUM_0]
 *     VDD  -> 3.3V
 *     GND  -> GND
 *     L/R  -> GND (Left channel)
 *     BCLK -> GPIO 32
 *     WS   -> GPIO 25
 *     SD   -> GPIO 33
 *
 *   [MAX98357A Speaker Amp - I2S_NUM_1]
 *     VIN  -> 5V (or 3.3V)
 *     GND  -> GND
 *     BCLK -> GPIO 26
 *     LRC  -> GPIO 22
 *     DIN  -> GPIO 21
 *
 *   [Controls & LEDs]
 *     GPIO 14 -> Push-to-Talk Button (connect to GND; hold to stream mic, release to send end)
 *     GPIO 27 -> Cute Voice Button (connect to GND)
 *     GPIO 0  -> Onboard BOOT Button (Poke Vibey)
 *     GPIO 2  -> Onboard Blue LED
 *     GPIO 16 -> Left Antenna LED (+ 220 ohm resistor to GND)
 *     GPIO 17 -> Right Antenna LED (+ 220 ohm resistor to GND)
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <driver/i2s.h>

// ---------------- User Configuration ----------------
static const char* WIFI_SSID          = "YOUR_WIFI_NAME";
static const char* WIFI_PASS          = "YOUR_WIFI_PASSWORD";

// Local testing: set WS_USE_TLS = false, WS_HOST = "<YOUR_PC_LAN_IP>", WS_PORT = 3001
// Production (Render/Railway): set WS_USE_TLS = true, WS_HOST = "vibey-ws-audio.onrender.com", WS_PORT = 443
#define WS_USE_TLS false
static const char* WS_HOST            = "192.168.1.100";
static const uint16_t WS_PORT         = 3001;
static const char* WS_PATH            = "/ws/audio";

// Must match VIBEY_DEVICE_TOKEN on the WebSocket server
static const char* VIBEY_DEVICE_TOKEN = "CHANGE_ME_DEVICE_TOKEN";

static const char* DEVICE_ID          = "vibey-robo-01";
static const char* FIRMWARE_VERSION   = "4.0.0-ws";
static const char* VIBEY_LANGUAGE     = "en"; // "en" or "ml"
static const bool  VIBEY_KIDS_MODE    = false;

// ---------------- Pin Definitions ----------------
#define PIN_ONBOARD_LED    2
#define PIN_ANTENNA_LEFT   16
#define PIN_ANTENNA_RIGHT  17

#define PIN_POKE_BUTTON    0    // Built-in BOOT button
#define PIN_MIC_BUTTON     14   // Push-to-Talk (hold to stream, release to send end)
#define PIN_CUTE_BUTTON    27   // Cute voice greeting button

// INMP441 Microphone (I2S_NUM_0)
#define I2S_MIC_PORT       I2S_NUM_0
#define I2S_MIC_BCLK       32
#define I2S_MIC_WS         25
#define I2S_MIC_SD         33

// MAX98357A Speaker (I2S_NUM_1)
#define I2S_SPK_PORT       I2S_NUM_1
#define I2S_SPK_BCLK       26
#define I2S_SPK_LRC        22
#define I2S_SPK_DIN        21

// ---------------- Streaming & Audio Constants ----------------
static const uint32_t MIC_SAMPLE_RATE    = 16000;
static const size_t   MIC_CHUNK_SAMPLES  = 512;   // 512 samples = 1024 bytes (~32ms per chunk)
static const unsigned long MAX_PTT_MS    = 11500; // Safety cap below server's 12s limit
static const float    SPEAKER_GAIN       = 0.75f; // 0.0 to 1.0

// ---------------- PWM Setup (Arduino ESP32 Core 3) ----------------
static const int PWM_FREQ = 5000;
static const int PWM_RES  = 8;

void setupPwmPin(uint8_t pin) {
  ledcAttach(pin, PWM_FREQ, PWM_RES);
}

void writePwmPin(uint8_t pin, uint8_t value) {
  ledcWrite(pin, value);
}

// ---------------- State & Telemetry ----------------
enum AntennaPattern {
  PATTERN_SOFT_PULSE,
  PATTERN_LISTENING_GLOW,
  PATTERN_THINKING_CHASE,
  PATTERN_TALK_BLINK,
  PATTERN_HAPPY_FLASH,
  PATTERN_SLEEP_DIM
};

WebSocketsClient webSocket;
bool wsConnected = false;
bool isPttStreaming = false;
bool isSpeakerPlaying = false;
unsigned long pttStartMs = 0;
unsigned long lastHeartbeatMs = 0;
unsigned long lastWifiCheckMs = 0;
unsigned long flashOverrideUntil = 0;
AntennaPattern currentPattern = PATTERN_SOFT_PULSE;
uint8_t targetBrightness = 140;

struct ButtonTracker {
  uint8_t pin;
  bool lastStable;
  bool lastReading;
  unsigned long lastChangeMs;
};

ButtonTracker btnPoke = { PIN_POKE_BUTTON, HIGH, HIGH, 0 };
ButtonTracker btnMic  = { PIN_MIC_BUTTON,  HIGH, HIGH, 0 };
ButtonTracker btnCute = { PIN_CUTE_BUTTON, HIGH, HIGH, 0 };

int32_t micRaw32[MIC_CHUNK_SAMPLES];
int16_t micPcm16[MIC_CHUNK_SAMPLES];
int16_t spkStereoOut[1024 * 2];

// ---------------- Lightweight JSON Helpers ----------------
String extractJsonString(const String& json, const char* key) {
  String needle = String("\"") + key + "\":\"";
  int start = json.indexOf(needle);
  if (start < 0) return "";
  start += needle.length();
  int end = json.indexOf('"', start);
  if (end < 0) return "";
  return json.substring(start, end);
}

int extractJsonInt(const String& json, const char* key, int fallback) {
  String needle = String("\"") + key + "\":";
  int start = json.indexOf(needle);
  if (start < 0) return fallback;
  start += needle.length();
  while (start < (int)json.length() && json[start] == ' ') start++;
  int end = start;
  while (end < (int)json.length() && (isDigit(json[end]) || json[end] == '-')) end++;
  if (end == start) return fallback;
  return json.substring(start, end).toInt();
}

// ---------------- I2S Initialization ----------------
void initI2SMic() {
  i2s_config_t micConfig = {
    .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_RX),
    .sample_rate = MIC_SAMPLE_RATE,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_32BIT,
    .channel_format = I2S_CHANNEL_FMT_ONLY_LEFT,
    .communication_format = I2S_COMM_FORMAT_STAND_I2S,
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = 6,
    .dma_buf_len = 256,
    .use_apll = false,
    .tx_desc_auto_clear = false,
    .fixed_mclk = 0
  };
  i2s_pin_config_t micPins = {
    .bck_io_num = I2S_MIC_BCLK,
    .ws_io_num = I2S_MIC_WS,
    .data_out_num = I2S_PIN_NO_CHANGE,
    .data_in_num = I2S_MIC_SD
  };
  i2s_driver_install(I2S_MIC_PORT, &micConfig, 0, NULL);
  i2s_set_pin(I2S_MIC_PORT, &micPins);
  i2s_zero_dma_buffer(I2S_MIC_PORT);
}

void initI2SSpeaker() {
  i2s_config_t spkConfig = {
    .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_TX),
    .sample_rate = 24000,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_16BIT,
    .channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT,
    .communication_format = I2S_COMM_FORMAT_STAND_I2S,
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = 8,
    .dma_buf_len = 512,
    .use_apll = false,
    .tx_desc_auto_clear = true,
    .fixed_mclk = 0
  };
  i2s_pin_config_t spkPins = {
    .bck_io_num = I2S_SPK_BCLK,
    .ws_io_num = I2S_SPK_LRC,
    .data_out_num = I2S_SPK_DIN,
    .data_in_num = I2S_PIN_NO_CHANGE
  };
  i2s_driver_install(I2S_SPK_PORT, &spkConfig, 0, NULL);
  i2s_set_pin(I2S_SPK_PORT, &spkPins);
  i2s_zero_dma_buffer(I2S_SPK_PORT);
}

void playMonoPcmChunk(const uint8_t* data, size_t len) {
  if (!isSpeakerPlaying || len < 2) return;
  size_t totalSamples = len / 2;
  size_t offset = 0;

  while (offset < totalSamples) {
    size_t batch = min((size_t)1024, totalSamples - offset);
    for (size_t i = 0; i < batch; i++) {
      size_t byteIdx = (offset + i) * 2;
      int16_t s = (int16_t)(data[byteIdx] | (data[byteIdx + 1] << 8));
      int16_t scaled = (int16_t)(s * SPEAKER_GAIN);
      spkStereoOut[i * 2] = scaled;
      spkStereoOut[i * 2 + 1] = scaled;
    }
    size_t bytesWritten = 0;
    i2s_write(I2S_SPK_PORT, spkStereoOut, batch * 4, &bytesWritten, portMAX_DELAY);
    offset += batch;
  }
}

// ---------------- WebSocket Event Handler ----------------
void sendControlJson(const String& json) {
  if (!wsConnected) return;
  String copy = json;
  webSocket.sendTXT(copy);
}

void handleServerJson(const String& msg) {
  String type = extractJsonString(msg, "type");

  if (type == "audio_start") {
    uint32_t sampleRate = (uint32_t)constrain(extractJsonInt(msg, "sampleRate", 24000), 8000, 48000);
    i2s_zero_dma_buffer(I2S_SPK_PORT);
    i2s_set_clk(I2S_SPK_PORT, sampleRate, I2S_BITS_PER_SAMPLE_16BIT, I2S_CHANNEL_STEREO);
    isSpeakerPlaying = true;
    currentPattern = PATTERN_TALK_BLINK;
    targetBrightness = 255;

    String reply = extractJsonString(msg, "reply");
    if (reply.length() > 0) {
      Serial.print("[VIBEY] ");
      Serial.println(reply);
    }
  } else if (type == "audio_end") {
    isSpeakerPlaying = false;
    i2s_zero_dma_buffer(I2S_SPK_PORT);
    currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = 140;
  } else if (type == "error") {
    isSpeakerPlaying = false;
    currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = 140;
    Serial.print("[WS ERROR] ");
    Serial.println(extractJsonString(msg, "message"));
  }
}

void onWebSocketEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_DISCONNECTED:
      wsConnected = false;
      isPttStreaming = false;
      isSpeakerPlaying = false;
      i2s_zero_dma_buffer(I2S_SPK_PORT);
      currentPattern = PATTERN_SLEEP_DIM;
      Serial.println("[WS] Disconnected");
      break;

    case WStype_CONNECTED:
      wsConnected = true;
      currentPattern = PATTERN_SOFT_PULSE;
      targetBrightness = 140;
      Serial.println("[WS] Connected to Vibey audio server");
      sendControlJson(
        String("{\"type\":\"heartbeat\",\"deviceId\":\"") + DEVICE_ID +
        "\",\"firmware\":\"" + FIRMWARE_VERSION + "\"}"
      );
      break;

    case WStype_TEXT: {
      String msg((const char*)payload, length);
      handleServerJson(msg);
      break;
    }

    case WStype_BIN:
      playMonoPcmChunk(payload, length);
      break;

    default:
      break;
  }
}

// ---------------- LED Animations ----------------
void updateAntennaLeds() {
  unsigned long now = millis();
  uint8_t leftVal = 0;
  uint8_t rightVal = 0;

  if (now < flashOverrideUntil) {
    bool onPhase = ((now / 110) % 2) == 0;
    leftVal = onPhase ? 255 : 24;
    rightVal = onPhase ? 255 : 24;
  } else {
    switch (currentPattern) {
      case PATTERN_LISTENING_GLOW: {
        uint8_t pulse = (uint8_t)(190 + (int)(55.0f * (0.5f + 0.5f * sinf(now * 0.008f))));
        leftVal = pulse;
        rightVal = pulse;
        break;
      }
      case PATTERN_THINKING_CHASE: {
        bool leftOn = ((now / 220) % 2) == 0;
        leftVal = leftOn ? targetBrightness : 20;
        rightVal = leftOn ? 20 : targetBrightness;
        break;
      }
      case PATTERN_TALK_BLINK: {
        float wave = 0.5f + 0.5f * sinf(now * 0.022f);
        uint8_t val = (uint8_t)(70 + wave * (targetBrightness - 70));
        leftVal = val;
        rightVal = val;
        break;
      }
      case PATTERN_HAPPY_FLASH: {
        bool on = ((now / 140) % 2) == 0;
        leftVal = on ? 255 : 40;
        rightVal = on ? 255 : 40;
        break;
      }
      case PATTERN_SLEEP_DIM: {
        leftVal = 18;
        rightVal = 18;
        break;
      }
      case PATTERN_SOFT_PULSE:
      default: {
        float breath = 0.5f + 0.5f * sinf(now * 0.0025f);
        uint8_t val = (uint8_t)(24 + breath * (targetBrightness - 24));
        leftVal = val;
        rightVal = val;
        break;
      }
    }
  }

  writePwmPin(PIN_ANTENNA_LEFT, leftVal);
  writePwmPin(PIN_ANTENNA_RIGHT, rightVal);
  writePwmPin(PIN_ONBOARD_LED, (uint8_t)(((int)leftVal + (int)rightVal) / 2));
}

// ---------------- Button Debounce & Streaming ----------------
void updateButton(ButtonTracker& btn, bool& justPressed, bool& justReleased) {
  justPressed = false;
  justReleased = false;
  bool reading = digitalRead(btn.pin);
  unsigned long now = millis();
  if (reading != btn.lastReading) {
    btn.lastChangeMs = now;
    btn.lastReading = reading;
  }
  if ((now - btn.lastChangeMs) > 35 && reading != btn.lastStable) {
    btn.lastStable = reading;
    if (reading == LOW) justPressed = true;
    else justReleased = true;
  }
}

void startMicStreaming() {
  if (!wsConnected || isPttStreaming) return;
  i2s_zero_dma_buffer(I2S_MIC_PORT);
  isPttStreaming = true;
  pttStartMs = millis();
  currentPattern = PATTERN_LISTENING_GLOW;
  targetBrightness = 220;

  String startMsg = String("{\"type\":\"start\",\"deviceId\":\"") + DEVICE_ID +
                    "\",\"language\":\"" + VIBEY_LANGUAGE +
                    "\",\"kidsMode\":" + (VIBEY_KIDS_MODE ? "true" : "false") +
                    ",\"sampleRate\":16000,\"bitsPerSample\":16,\"channels\":1}";
  sendControlJson(startMsg);
  Serial.println("[MIC] Streaming started");
}

void stopMicStreaming() {
  if (!isPttStreaming) return;
  isPttStreaming = false;
  currentPattern = PATTERN_THINKING_CHASE;
  targetBrightness = 190;
  sendControlJson("{\"type\":\"end\"}");
  Serial.println("[MIC] Streaming ended");
}

void streamOneMicChunk() {
  if (!isPttStreaming || !wsConnected) return;

  if (millis() - pttStartMs >= MAX_PTT_MS) {
    stopMicStreaming();
    return;
  }

  size_t bytesRead = 0;
  if (i2s_read(I2S_MIC_PORT, micRaw32, sizeof(micRaw32), &bytesRead, 20) == ESP_OK && bytesRead > 0) {
    size_t samples = bytesRead / 4;
    for (size_t i = 0; i < samples; i++) {
      int32_t sample = constrain(micRaw32[i] >> 14, -32768, 32767);
      micPcm16[i] = (int16_t)sample;
    }
    webSocket.sendBIN((uint8_t*)micPcm16, samples * 2);
  }
}

void pollInputs() {
  bool pokePressed, pokeReleased;
  updateButton(btnPoke, pokePressed, pokeReleased);
  if (pokePressed) {
    flashOverrideUntil = millis() + 700;
    sendControlJson(String("{\"type\":\"poke\",\"deviceId\":\"") + DEVICE_ID + "\"}");
  }

  bool cutePressed, cuteReleased;
  updateButton(btnCute, cutePressed, cuteReleased);
  if (cutePressed) {
    flashOverrideUntil = millis() + 700;
    currentPattern = PATTERN_THINKING_CHASE;
    sendControlJson(
      String("{\"type\":\"cute_voice\",\"deviceId\":\"") + DEVICE_ID +
      "\",\"language\":\"" + VIBEY_LANGUAGE + "\"}"
    );
  }

  bool micPressed, micReleased;
  updateButton(btnMic, micPressed, micReleased);
  if (micPressed) {
    startMicStreaming();
  }
  if (micReleased || (isPttStreaming && digitalRead(PIN_MIC_BUTTON) == HIGH)) {
    stopMicStreaming();
  }
}

void ensureWifiConnected() {
  if (WiFi.status() == WL_CONNECTED) return;
  unsigned long now = millis();
  if (now - lastWifiCheckMs < 8000) return;
  lastWifiCheckMs = now;
  Serial.println("[WIFI] Reconnecting...");
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void setup() {
  Serial.begin(115200);
  delay(100);

  pinMode(PIN_POKE_BUTTON, INPUT_PULLUP);
  pinMode(PIN_MIC_BUTTON, INPUT_PULLUP);
  pinMode(PIN_CUTE_BUTTON, INPUT_PULLUP);

  setupPwmPin(PIN_ONBOARD_LED);
  setupPwmPin(PIN_ANTENNA_LEFT);
  setupPwmPin(PIN_ANTENNA_RIGHT);

  initI2SMic();
  initI2SSpeaker();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.printf("[WIFI] Connecting to %s", WIFI_SSID);
  unsigned long startWait = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startWait < 12000) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();

  String authHeader = String("Authorization: Bearer ") + VIBEY_DEVICE_TOKEN;
  webSocket.setExtraHeaders(authHeader.c_str());
  webSocket.onEvent(onWebSocketEvent);
  webSocket.setReconnectInterval(3000);
  webSocket.enableHeartbeat(15000, 4000, 2);

#if WS_USE_TLS
  webSocket.beginSSL(WS_HOST, WS_PORT, WS_PATH);
#else
  webSocket.begin(WS_HOST, WS_PORT, WS_PATH);
#endif

  lastHeartbeatMs = millis();
}

void loop() {
  ensureWifiConnected();
  if (WiFi.status() == WL_CONNECTED) {
    webSocket.loop();
  }

  pollInputs();
  if (isPttStreaming) {
    streamOneMicChunk();
  }
  updateAntennaLeds();

  unsigned long now = millis();
  if (wsConnected && !isPttStreaming && now - lastHeartbeatMs >= 10000) {
    lastHeartbeatMs = now;
    sendControlJson(
      String("{\"type\":\"heartbeat\",\"deviceId\":\"") + DEVICE_ID +
      "\",\"firmware\":\"" + FIRMWARE_VERSION + "\"}"
    );
  }
}
