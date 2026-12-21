/*
 * Vibey Wired USB Audio Firmware — DOIT ESP32 DEVKIT V1 (Arduino ESP32 Core 3)
 *
 * When connected via USB cable to your PC, BOTH voice input (INMP441 mic) and
 * voice output (MAX98357A speaker) run directly through the ESP32!
 *
 * Arduino IDE Settings:
 *   Board:           DOIT ESP32 DEVKIT V1
 *   Port:            COM9 (or COM5)
 *   Upload Speed:    115200
 *   Flash Frequency: 80MHz
 *   Flash Mode:      QIO
 *
 * Note: In Vibey Settings -> USB Cable (COM), select Baud Rate: 921600
 *       (921600 baud gives plenty of bandwidth for live 16-bit PCM audio over USB).
 *
 * Pinout:
 *   [INMP441 Microphone - I2S_NUM_0]
 *     VDD  -> 3.3V, GND -> GND, L/R -> GND
 *     BCLK -> GPIO 32, WS -> GPIO 21, SD -> GPIO 33
 *
 *   [MAX98357A Speaker Amp - I2S_NUM_1]
 *     VIN  -> 5V (or 3.3V), GND -> GND
 *     BCLK -> GPIO 26, LRC -> GPIO 25, DIN -> GPIO 22
 *
 *   [Controls & LEDs]
 *     GPIO 14 -> Push-to-Talk Button (to GND; hold to speak into ESP32 mic)
 *     GPIO 27 -> Cute Voice Button (to GND)
 *     GPIO 0  -> Onboard BOOT Button (Poke Vibey)
 *     GPIO 2  -> Onboard Blue LED
 *     GPIO 16 -> Left Antenna LED
 *     GPIO 17 -> Right Antenna LED
 *
 * Zero external Arduino libraries required!
 */

#include <Arduino.h>
#include <driver/i2s.h>
#include <mbedtls/base64.h>

static const char* DEVICE_ID        = "vibey-esp32-usb-01";
static const char* FIRMWARE_VERSION = "5.0.0-usb-audio";
static const unsigned long SERIAL_BAUD = 921600;

#define PIN_ONBOARD_LED    2
#define PIN_ANTENNA_LEFT   16
#define PIN_ANTENNA_RIGHT  17

#define PIN_POKE_BUTTON    0
#define PIN_MIC_BUTTON     14
#define PIN_CUTE_BUTTON    27

#define I2S_MIC_PORT       I2S_NUM_0
#define I2S_MIC_BCLK       32
#define I2S_MIC_WS         21
#define I2S_MIC_SD         33

#define I2S_SPK_PORT       I2S_NUM_1
#define I2S_SPK_BCLK       26
#define I2S_SPK_LRC        25
#define I2S_SPK_DIN        22

static const uint32_t MIC_SAMPLE_RATE   = 16000;
static const size_t   MIC_CHUNK_SAMPLES = 384; // 768 PCM bytes -> ~1024 base64 chars
static const unsigned long MAX_PTT_MS   = 11500;
static const float    SPEAKER_GAIN      = 0.75f;

static const int PWM_FREQ = 5000;
static const int PWM_RES  = 8;

void setupPwmPin(uint8_t pin) { ledcAttach(pin, PWM_FREQ, PWM_RES); }
void writePwmPin(uint8_t pin, uint8_t value) { ledcWrite(pin, value); }

enum AntennaPattern {
  PATTERN_SOFT_PULSE,
  PATTERN_LISTENING_GLOW,
  PATTERN_THINKING_CHASE,
  PATTERN_TALK_BLINK,
  PATTERN_HAPPY_FLASH,
  PATTERN_SLEEP_DIM
};

AntennaPattern currentPattern = PATTERN_SOFT_PULSE;
uint8_t targetBrightness = 140;
unsigned long flashOverrideUntil = 0;
unsigned long lastHeartbeatMs = 0;
bool isPttStreaming = false;
bool pttFromPhysicalButton = false;
bool isSpeakerPlaying = false;
unsigned long pttStartMs = 0;
String serialRxBuffer = "";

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
char micB64Out[1600];
uint8_t spkPcmDecode[2048];
int16_t spkStereoOut[1024 * 2];
float micDcOffset = 0.0f;
int32_t micPeakLevel = 0;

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

void sendEventJson(const char* eventType) {
  Serial.print("{\"type\":\"");
  Serial.print(eventType);
  Serial.print("\",\"deviceId\":\"");
  Serial.print(DEVICE_ID);
  Serial.print("\",\"firmware\":\"");
  Serial.print(FIRMWARE_VERSION);
  Serial.println("\"}");
}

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

void playMonoPcm(const uint8_t* data, size_t len) {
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

void startMicStreaming(bool fromButton = false);
void stopMicStreaming();

void handleSerialLine(const String& line) {
  if (!line.startsWith("{")) return;
  String msgType = extractJsonString(line, "type");

  if (msgType == "ping") {
    flashOverrideUntil = millis() + 650;
    sendEventJson("pong");
    return;
  }

  if (msgType == "mic_start") {
    startMicStreaming(false);
    return;
  }

  if (msgType == "mic_stop") {
    stopMicStreaming();
    return;
  }

  if (msgType == "spk_start") {
    uint32_t sampleRate = (uint32_t)constrain(extractJsonInt(line, "sampleRate", 24000), 8000, 48000);
    i2s_zero_dma_buffer(I2S_SPK_PORT);
    i2s_set_clk(I2S_SPK_PORT, sampleRate, I2S_BITS_PER_SAMPLE_16BIT, I2S_CHANNEL_STEREO);
    isSpeakerPlaying = true;
    currentPattern = PATTERN_TALK_BLINK;
    targetBrightness = 255;
    return;
  }

  if (msgType == "spk_chunk") {
    if (!isSpeakerPlaying) return;
    String b64 = extractJsonString(line, "data");
    if (b64.length() > 0) {
      size_t decodedLen = 0;
      if (mbedtls_base64_decode(spkPcmDecode, sizeof(spkPcmDecode), &decodedLen,
                                (const unsigned char*)b64.c_str(), b64.length()) == 0) {
        playMonoPcm(spkPcmDecode, decodedLen);
      }
    }
    return;
  }

  if (msgType == "spk_end") {
    isSpeakerPlaying = false;
    i2s_zero_dma_buffer(I2S_SPK_PORT);
    currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = 140;
    return;
  }

  if (msgType == "state") {
    String patternStr = extractJsonString(line, "pattern");
    if (patternStr == "listening_glow") currentPattern = PATTERN_LISTENING_GLOW;
    else if (patternStr == "thinking_chase") currentPattern = PATTERN_THINKING_CHASE;
    else if (patternStr == "talk_blink") currentPattern = PATTERN_TALK_BLINK;
    else if (patternStr == "happy_flash") {
      currentPattern = PATTERN_HAPPY_FLASH;
      flashOverrideUntil = millis() + 900;
    } else if (patternStr == "sleep_dim") currentPattern = PATTERN_SLEEP_DIM;
    else currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = (uint8_t)constrain(extractJsonInt(line, "brightness", 140), 0, 255);
  }
}

void pollSerial() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n') {
      serialRxBuffer.trim();
      if (serialRxBuffer.length() > 0) {
        handleSerialLine(serialRxBuffer);
      }
      serialRxBuffer = "";
    } else if (c != '\r' && serialRxBuffer.length() < 4096) {
      serialRxBuffer += c;
    }
  }
}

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

void startMicStreaming(bool fromButton) {
  if (isPttStreaming) return;
  i2s_zero_dma_buffer(I2S_MIC_PORT);
  isPttStreaming = true;
  pttFromPhysicalButton = fromButton;
  pttStartMs = millis();
  micPeakLevel = 0;
  currentPattern = PATTERN_LISTENING_GLOW;
  targetBrightness = 220;
  Serial.println("{\"type\":\"audio_start\",\"sampleRate\":16000,\"channels\":1,\"bitsPerSample\":16}");
}

void stopMicStreaming() {
  if (!isPttStreaming) return;
  isPttStreaming = false;
  pttFromPhysicalButton = false;
  currentPattern = PATTERN_THINKING_CHASE;
  targetBrightness = 190;
  Serial.print("{\"type\":\"audio_end\",\"peak\":");
  Serial.print(micPeakLevel);
  Serial.println("}");
}

void streamOneMicChunk() {
  if (!isPttStreaming) return;
  if (millis() - pttStartMs >= MAX_PTT_MS) {
    stopMicStreaming();
    return;
  }
  size_t bytesRead = 0;
  if (i2s_read(I2S_MIC_PORT, micRaw32, sizeof(micRaw32), &bytesRead, 20) == ESP_OK && bytesRead > 0) {
    size_t samples = bytesRead / 4;
    for (size_t i = 0; i < samples; i++) {
      float rawShifted = (float)(micRaw32[i] >> 12);
      micDcOffset = micDcOffset * 0.995f + rawShifted * 0.005f;
      int32_t sample = constrain((int32_t)(rawShifted - micDcOffset), -32768, 32767);
      if (abs(sample) > micPeakLevel) micPeakLevel = abs(sample);
      micPcm16[i] = (int16_t)sample;
    }
    size_t outLen = 0;
    if (mbedtls_base64_encode((unsigned char*)micB64Out, sizeof(micB64Out) - 1, &outLen,
                              (const unsigned char*)micPcm16, samples * 2) == 0) {
      micB64Out[outLen] = '\0';
      Serial.print("{\"type\":\"audio_chunk\",\"data\":\"");
      Serial.print(micB64Out);
      Serial.println("\"}");
    }
  }
}

void pollInputs() {
  bool pPress, pRel, cPress, cRel, mPress, mRel;
  updateButton(btnPoke, pPress, pRel);
  if (pPress) {
    flashOverrideUntil = millis() + 700;
    sendEventJson("poke");
  }
  updateButton(btnCute, cPress, cRel);
  if (cPress) {
    flashOverrideUntil = millis() + 700;
    sendEventJson("play_cute_voice");
  }
  updateButton(btnMic, mPress, mRel);
  if (mPress) startMicStreaming(true);
  if (mRel || (isPttStreaming && pttFromPhysicalButton && digitalRead(PIN_MIC_BUTTON) == HIGH)) {
    stopMicStreaming();
  }
}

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
        leftVal = pulse; rightVal = pulse;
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
        leftVal = val; rightVal = val;
        break;
      }
      case PATTERN_HAPPY_FLASH: {
        bool on = ((now / 140) % 2) == 0;
        leftVal = on ? 255 : 40; rightVal = on ? 255 : 40;
        break;
      }
      case PATTERN_SLEEP_DIM:
        leftVal = 18; rightVal = 18;
        break;
      case PATTERN_SOFT_PULSE:
      default: {
        float breath = 0.5f + 0.5f * sinf(now * 0.0025f);
        uint8_t val = (uint8_t)(24 + breath * (targetBrightness - 24));
        leftVal = val; rightVal = val;
        break;
      }
    }
  }
  writePwmPin(PIN_ANTENNA_LEFT, leftVal);
  writePwmPin(PIN_ANTENNA_RIGHT, rightVal);
  writePwmPin(PIN_ONBOARD_LED, (uint8_t)(((int)leftVal + (int)rightVal) / 2));
}

void setup() {
  Serial.begin(SERIAL_BAUD);
  Serial.setRxBufferSize(32768);
  Serial.setTimeout(50);

  pinMode(PIN_POKE_BUTTON, INPUT_PULLUP);
  pinMode(PIN_MIC_BUTTON, INPUT_PULLUP);
  pinMode(PIN_CUTE_BUTTON, INPUT_PULLUP);

  setupPwmPin(PIN_ONBOARD_LED);
  setupPwmPin(PIN_ANTENNA_LEFT);
  setupPwmPin(PIN_ANTENNA_RIGHT);

  initI2SMic();
  initI2SSpeaker();

  delay(200);
  sendEventJson("hello");
  lastHeartbeatMs = millis();
}

void loop() {
  pollSerial();
  pollInputs();
  if (isPttStreaming) {
    streamOneMicChunk();
  }
  updateAntennaLeds();

  unsigned long now = millis();
  if (!isPttStreaming && !isSpeakerPlaying && now - lastHeartbeatMs >= 5000) {
    lastHeartbeatMs = now;
    sendEventJson("heartbeat");
  }
}
