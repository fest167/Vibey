/*
 * Vibey Wi-Fi Physical Robot Firmware — DOIT ESP32 DEVKIT V1
 *
 * Components:
 *   - DOIT ESP32 DEVKIT V1 (connects to Vibey website over Wi-Fi HTTP/HTTPS)
 *   - HW-847 Heartbeat / Pulse Sensor (analog signal on GPIO 34 - ADC1, Wi-Fi safe)
 *   - INMP441 I2S MEMS Microphone (I2S_NUM_0)
 *   - MAX98357A I2S Class-D Speaker Amplifier (I2S_NUM_1)
 *
 * Arduino IDE Settings:
 *   Board:           DOIT ESP32 DEVKIT V1
 *   Port:            COM9 (or COM5)
 *   Upload Speed:    115200
 *   Flash Frequency: 80MHz
 *   Flash Mode:      QIO
 *
 * Wiring:
 *   [HW-847 Heartbeat Sensor]
 *     VCC / + -> 3.3V
 *     GND / - -> GND
 *     S (Out) -> GPIO 34 (ADC1_CH6 - works cleanly with Wi-Fi enabled)
 *
 *   [INMP441 Microphone]
 *     VDD -> 3.3V
 *     GND -> GND
 *     L/R -> GND (Left channel)
 *     SCK -> GPIO 32
 *     WS  -> GPIO 25
 *     SD  -> GPIO 33
 *
 *   [MAX98357A Speaker Amp]
 *     VIN  -> 5V (or 3.3V)
 *     GND  -> GND
 *     BCLK -> GPIO 26
 *     LRC  -> GPIO 22
 *     DIN  -> GPIO 21
 *
 *   [LEDs & Buttons]
 *     GPIO 2   -> Onboard Blue LED (automatic)
 *     GPIO 16  -> Left Antenna LED (+ 220 ohm resistor to GND) [optional]
 *     GPIO 17  -> Right Antenna LED (+ 220 ohm resistor to GND) [optional]
 *     GPIO 0   -> Onboard BOOT button (Poke Vibey)
 *     GPIO 14  -> Push-to-Talk Mic Button (to GND; hold to talk, release to send)
 *     GPIO 27  -> Cute Voice Button (to GND) [optional]
 *
 * Zero third-party Arduino libraries required!
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <driver/i2s.h>
#include <mbedtls/base64.h>

// ---------------- User Wi-Fi & Website Config ----------------
static const char* WIFI_SSID        = "vibey";
static const char* WIFI_PASS        = "12345679";
// Set to your live Vibey website URL (https://...) OR your PC's local IP (http://192.168.1.100:3000)
static const char* VIBEY_SERVER_URL = "https://vibeey.vercel.app";
static const char* VIBEY_LANGUAGE   = "en"; // "en" or "ml"

// ---------------- Device Identity ----------------
static const char* DEVICE_ID        = "vibey-robo-01";
static const char* FIRMWARE_VERSION = "3.0.0";
static const unsigned long SERIAL_BAUD = 115200;

// ---------------- Pin Definitions ----------------
#define PIN_ONBOARD_LED    2
#define PIN_ANTENNA_LEFT   16
#define PIN_ANTENNA_RIGHT  17

#define PIN_HW847_SIGNAL   34   // ADC1_CH6 (Wi-Fi safe analog input)
#define PIN_POKE_BUTTON    0    // Built-in BOOT button
#define PIN_MIC_BUTTON     14   // Hold to talk, release to send
#define PIN_CUTE_BUTTON    27   // Press for cute voice greeting

// I2S Microphone (INMP441)
#define I2S_MIC_PORT       I2S_NUM_0
#define I2S_MIC_SCK        32
#define I2S_MIC_WS         25
#define I2S_MIC_SD         33

// I2S Speaker (MAX98357A)
#define I2S_SPK_PORT       I2S_NUM_1
#define I2S_SPK_BCLK       26
#define I2S_SPK_LRC        22
#define I2S_SPK_DIN        21

// ---------------- Audio Settings ----------------
static const int MIC_SAMPLE_RATE = 16000;
static const int MAX_RECORD_SECS = 4;
static const size_t MAX_PCM_BYTES = MIC_SAMPLE_RATE * 2 * MAX_RECORD_SECS;
static const float SPEAKER_GAIN = 0.75f;

// ---------------- PWM Setup (ESP32 Core v2 & v3 compatible) ----------------
static const int PWM_FREQ = 5000;
static const int PWM_RES  = 8;

#if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
void setupPwmPin(uint8_t pin) { ledcAttach(pin, PWM_FREQ, PWM_RES); }
void writePwmPin(uint8_t pin, uint8_t value) { ledcWrite(pin, value); }
#else
static const int CH_ONBOARD = 0;
static const int CH_LEFT    = 1;
static const int CH_RIGHT   = 2;
int channelForPin(uint8_t pin) {
  if (pin == PIN_ONBOARD_LED) return CH_ONBOARD;
  if (pin == PIN_ANTENNA_LEFT) return CH_LEFT;
  return CH_RIGHT;
}
void setupPwmPin(uint8_t pin) {
  int ch = channelForPin(pin);
  ledcSetup(ch, PWM_FREQ, PWM_RES);
  ledcAttachPin(pin, ch);
}
void writePwmPin(uint8_t pin, uint8_t value) {
  ledcWrite(channelForPin(pin), value);
}
#endif

// ---------------- State & Telemetry ----------------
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
unsigned long talkPulseCount = 0;
unsigned long flashOverrideUntil = 0;
unsigned long lastHeartbeatPostMs = 0;
unsigned long lastStatePollMs = 0;
unsigned long lastWifiCheckMs = 0;

// HW-847 Heartbeat Sensor State
float hw847Baseline = 1800.0f;
bool hw847PulseHigh = false;
bool hw847FingerDetected = false;
unsigned long hw847LastBeatMs = 0;
unsigned long hw847FingerStartMs = 0;
int currentBpm = 0;

struct ButtonTracker {
  uint8_t pin;
  bool lastStable;
  bool lastReading;
  unsigned long lastChangeMs;
};
ButtonTracker btnPoke = { PIN_POKE_BUTTON, HIGH, HIGH, 0 };
ButtonTracker btnCute = { PIN_CUTE_BUTTON, HIGH, HIGH, 0 };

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

void applyPatternName(const String& patternStr) {
  if (patternStr == "listening_glow") currentPattern = PATTERN_LISTENING_GLOW;
  else if (patternStr == "thinking_chase") currentPattern = PATTERN_THINKING_CHASE;
  else if (patternStr == "talk_blink") currentPattern = PATTERN_TALK_BLINK;
  else if (patternStr == "happy_flash") {
    currentPattern = PATTERN_HAPPY_FLASH;
    flashOverrideUntil = millis() + 900;
  }
  else if (patternStr == "sleep_dim") currentPattern = PATTERN_SLEEP_DIM;
  else currentPattern = PATTERN_SOFT_PULSE;
}

// ---------------- HTTP / HTTPS Helper ----------------
bool beginHttpClient(HTTPClient& http, WiFiClientSecure& secureClient, const String& url) {
  if (url.startsWith("https://")) {
    secureClient.setInsecure(); // Works with Vercel / cloud HTTPS without cert pinning
    return http.begin(secureClient, url);
  }
  return http.begin(url);
}

void postHardwareEvent(const char* eventType) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  WiFiClientSecure secureClient;
  String url = String(VIBEY_SERVER_URL) + "/api/hardware/event";
  if (!beginHttpClient(http, secureClient, url)) return;

  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);

  String body = "{\"type\":\"";
  body += eventType;
  body += "\",\"deviceId\":\"";
  body += DEVICE_ID;
  body += "\",\"firmware\":\"";
  body += FIRMWARE_VERSION;
  body += "\"}";

  int code = http.POST(body);
  if (code > 0) {
    Serial.printf("[WIFI] Event '%s' -> HTTP %d\n", eventType, code);
  }
  http.end();
}

void pollWebState() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  WiFiClientSecure secureClient;
  String url = String(VIBEY_SERVER_URL) + "/api/hardware/state";
  if (!beginHttpClient(http, secureClient, url)) return;

  http.setTimeout(3000);
  int code = http.GET();
  if (code == 200) {
    String resp = http.getString();
    String pat = extractJsonString(resp, "antennaPattern");
    if (pat.length() > 0) applyPatternName(pat);
    targetBrightness = (uint8_t)constrain(extractJsonInt(resp, "antennaBrightness", 140), 0, 255);
    talkPulseCount = (unsigned long)extractJsonInt(resp, "talkPulse", (int)talkPulseCount);
  }
  http.end();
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
    .dma_buf_len = 512,
    .use_apll = false,
    .tx_desc_auto_clear = false,
    .fixed_mclk = 0
  };
  i2s_pin_config_t micPins = {
    .bck_io_num = I2S_MIC_SCK,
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

// ---------------- WAV Playback & Voice Conversation ----------------
void writeWavHeader(uint8_t* hdr, uint32_t pcmDataBytes, uint32_t sampleRate) {
  uint32_t fileSize = pcmDataBytes + 36;
  uint32_t byteRate = sampleRate * 2;
  memcpy(hdr + 0, "RIFF", 4);
  memcpy(hdr + 4, &fileSize, 4);
  memcpy(hdr + 8, "WAVEfmt ", 4);
  uint32_t subchunk1Size = 16;
  uint16_t audioFormat = 1;
  uint16_t numChannels = 1;
  uint16_t bitsPerSample = 16;
  uint16_t blockAlign = 2;
  memcpy(hdr + 16, &subchunk1Size, 4);
  memcpy(hdr + 20, &audioFormat, 2);
  memcpy(hdr + 22, &numChannels, 2);
  memcpy(hdr + 24, &sampleRate, 4);
  memcpy(hdr + 28, &byteRate, 4);
  memcpy(hdr + 32, &blockAlign, 2);
  memcpy(hdr + 34, &bitsPerSample, 2);
  memcpy(hdr + 36, "data", 4);
  memcpy(hdr + 40, &pcmDataBytes, 4);
}

void playWavBuffer(const uint8_t* wavData, size_t wavLen) {
  if (wavLen < 44 || memcmp(wavData, "RIFF", 4) != 0) {
    Serial.println("[AUDIO] Non-WAV audio received; MAX98357A expects PCM WAV.");
    return;
  }

  uint16_t channels = wavData[22] | (wavData[23] << 8);
  uint32_t sampleRate = wavData[24] | (wavData[25] << 8) | (wavData[26] << 16) | (wavData[27] << 24);
  uint16_t bitsPerSample = wavData[34] | (wavData[35] << 8);

  if (sampleRate < 8000 || sampleRate > 48000) sampleRate = 24000;
  if (bitsPerSample != 16) return;

  size_t pos = 12;
  size_t dataOffset = 44;
  size_t dataSize = wavLen - 44;
  while (pos + 8 <= wavLen) {
    uint32_t chunkSize = wavData[pos + 4] | (wavData[pos + 5] << 8) | (wavData[pos + 6] << 16) | (wavData[pos + 7] << 24);
    if (memcmp(wavData + pos, "data", 4) == 0) {
      dataOffset = pos + 8;
      dataSize = min((size_t)chunkSize, wavLen - dataOffset);
      break;
    }
    pos += 8 + chunkSize;
  }

  i2s_set_clk(I2S_SPK_PORT, sampleRate, I2S_BITS_PER_SAMPLE_16BIT, I2S_CHANNEL_STEREO);
  currentPattern = PATTERN_TALK_BLINK;
  targetBrightness = 255;

  const size_t CHUNK_SAMPLES = 256;
  int16_t stereoOut[CHUNK_SAMPLES * 2];
  size_t offset = 0;

  while (offset + (channels * 2) <= dataSize) {
    size_t outIdx = 0;
    while (outIdx < CHUNK_SAMPLES && offset + (channels * 2) <= dataSize) {
      int16_t left = (int16_t)(wavData[dataOffset + offset] | (wavData[dataOffset + offset + 1] << 8));
      int16_t right = left;
      if (channels == 2) {
        right = (int16_t)(wavData[dataOffset + offset + 2] | (wavData[dataOffset + offset + 3] << 8));
      }
      left = (int16_t)(left * SPEAKER_GAIN);
      right = (int16_t)(right * SPEAKER_GAIN);
      stereoOut[outIdx * 2] = left;
      stereoOut[outIdx * 2 + 1] = right;
      outIdx++;
      offset += channels * 2;
    }
    size_t bytesWritten = 0;
    i2s_write(I2S_SPK_PORT, stereoOut, outIdx * 4, &bytesWritten, portMAX_DELAY);
  }

  i2s_zero_dma_buffer(I2S_SPK_PORT);
  currentPattern = PATTERN_SOFT_PULSE;
  targetBrightness = 140;
}

void sendTextToVibeyAndSpeak(const String& textPrompt) {
  if (WiFi.status() != WL_CONNECTED) return;

  currentPattern = PATTERN_THINKING_CHASE;
  targetBrightness = 190;

  HTTPClient http;
  WiFiClientSecure secureClient;
  String url = String(VIBEY_SERVER_URL) + "/api/hardware/converse";
  if (!beginHttpClient(http, secureClient, url)) return;

  http.addHeader("Content-Type", "application/json");
  http.setTimeout(20000);

  String payload = "{\"text\":\"";
  payload += textPrompt;
  payload += "\",\"language\":\"";
  payload += VIBEY_LANGUAGE;
  payload += "\",\"includeAudio\":true}";

  int code = http.POST(payload);
  if (code == 200) {
    String resp = http.getString();
    String audioB64 = extractJsonString(resp, "audioBase64");
    if (audioB64.length() > 16) {
      size_t decodedMax = (audioB64.length() * 3) / 4 + 4;
      uint8_t* replyWav = (uint8_t*)malloc(decodedMax);
      if (replyWav) {
        size_t decodedLen = 0;
        if (mbedtls_base64_decode(replyWav, decodedMax, &decodedLen,
                                  (const unsigned char*)audioB64.c_str(), audioB64.length()) == 0) {
          playWavBuffer(replyWav, decodedLen);
        }
        free(replyWav);
      }
    }
  }
  http.end();
  currentPattern = PATTERN_SOFT_PULSE;
  targetBrightness = 140;
}

void updateAntennaLeds();

void recordAndConverse() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WIFI] Not connected; cannot send voice.");
    return;
  }

  uint8_t* wavBuf = (uint8_t*)malloc(44 + MAX_PCM_BYTES);
  if (!wavBuf) {
    Serial.println("[AUDIO] Not enough RAM for WAV buffer.");
    return;
  }

  currentPattern = PATTERN_LISTENING_GLOW;
  targetBrightness = 220;

  size_t pcmBytes = 0;
  int32_t raw32[256];
  int16_t* pcmOut = (int16_t*)(wavBuf + 44);

  while (digitalRead(PIN_MIC_BUTTON) == LOW && pcmBytes + 512 <= MAX_PCM_BYTES) {
    size_t bytesRead = 0;
    if (i2s_read(I2S_MIC_PORT, raw32, sizeof(raw32), &bytesRead, 50) == ESP_OK && bytesRead > 0) {
      size_t samples = bytesRead / 4;
      for (size_t i = 0; i < samples && pcmBytes + 2 <= MAX_PCM_BYTES; i++) {
        int32_t sample = constrain(raw32[i] >> 14, -32768, 32767);
        pcmOut[pcmBytes / 2] = (int16_t)sample;
        pcmBytes += 2;
      }
    }
    updateAntennaLeds();
  }

  if (pcmBytes < 3200) {
    free(wavBuf);
    currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = 140;
    return;
  }

  writeWavHeader(wavBuf, pcmBytes, MIC_SAMPLE_RATE);
  size_t totalWavLen = 44 + pcmBytes;

  size_t b64OutLen = 0;
  mbedtls_base64_encode(NULL, 0, &b64OutLen, wavBuf, totalWavLen);
  char* b64Buf = (char*)malloc(b64OutLen + 1);
  if (!b64Buf) {
    free(wavBuf);
    return;
  }
  mbedtls_base64_encode((unsigned char*)b64Buf, b64OutLen + 1, &b64OutLen, wavBuf, totalWavLen);
  b64Buf[b64OutLen] = '\0';
  free(wavBuf);

  currentPattern = PATTERN_THINKING_CHASE;
  targetBrightness = 190;

  HTTPClient http;
  WiFiClientSecure secureClient;
  String url = String(VIBEY_SERVER_URL) + "/api/hardware/converse";
  if (beginHttpClient(http, secureClient, url)) {
    http.addHeader("Content-Type", "application/json");
    http.setTimeout(25000);

    String payload = "{\"audioBase64\":\"";
    payload.reserve(b64OutLen + 128);
    payload += b64Buf;
    free(b64Buf);
    payload += "\",\"mimeType\":\"audio/wav\",\"language\":\"";
    payload += VIBEY_LANGUAGE;
    payload += "\",\"includeAudio\":true}";

    int code = http.POST(payload);
    payload = "";

    if (code == 200) {
      String resp = http.getString();
      String replyText = extractJsonString(resp, "reply");
      Serial.print("[VIBEY] ");
      Serial.println(replyText);

      String audioB64 = extractJsonString(resp, "audioBase64");
      if (audioB64.length() > 16) {
        size_t decodedMax = (audioB64.length() * 3) / 4 + 4;
        uint8_t* replyWav = (uint8_t*)malloc(decodedMax);
        if (replyWav) {
          size_t decodedLen = 0;
          if (mbedtls_base64_decode(replyWav, decodedMax, &decodedLen,
                                    (const unsigned char*)audioB64.c_str(), audioB64.length()) == 0) {
            playWavBuffer(replyWav, decodedLen);
          }
          free(replyWav);
        }
      }
    } else {
      Serial.printf("[HTTP] Converse failed: %d\n", code);
    }
    http.end();
  } else {
    free(b64Buf);
  }

  currentPattern = PATTERN_SOFT_PULSE;
  targetBrightness = 140;
}

void playCuteGreetingOnSpeaker() {
  if (WiFi.status() != WL_CONNECTED) return;

  currentPattern = PATTERN_THINKING_CHASE;
  HTTPClient http;
  WiFiClientSecure secureClient;
  String url = String(VIBEY_SERVER_URL) + "/api/tts/raw?lang=" + VIBEY_LANGUAGE +
               "&text=Assalamu%20alaikum%20friend!%20Alhamdulillah%20I%20am%20so%20happy%20to%20hear%20you!";
  if (!beginHttpClient(http, secureClient, url)) return;

  http.setTimeout(15000);
  int code = http.GET();
  if (code == 200) {
    int len = http.getSize();
    if (len > 44 && len < 180000) {
      uint8_t* buf = (uint8_t*)malloc(len);
      if (buf) {
        WiFiClient* stream = http.getStreamPtr();
        size_t readTotal = stream->readBytes(buf, len);
        playWavBuffer(buf, readTotal);
        free(buf);
      }
    }
  }
  http.end();
  currentPattern = PATTERN_SOFT_PULSE;
}

// ---------------- HW-847 Heartbeat Sensor ----------------
void pollHw847Heartbeat() {
  int raw = analogRead(PIN_HW847_SIGNAL);
  hw847Baseline = hw847Baseline * 0.96f + raw * 0.04f;
  float delta = raw - hw847Baseline;
  unsigned long now = millis();

  // Detect finger presence when analog signal shifts noticeably from resting noise
  if (raw > 300 && raw < 3950 && fabsf(delta) > 35.0f) {
    if (!hw847FingerDetected) {
      hw847FingerDetected = true;
      hw847FingerStartMs = now;
      flashOverrideUntil = now + 500;
      postHardwareEvent("poke");
      Serial.println("[HW-847] Finger detected on heartbeat sensor!");
    }
  } else if (hw847FingerDetected && (now - hw847LastBeatMs > 3000) && (now - hw847FingerStartMs > 3000)) {
    hw847FingerDetected = false;
    currentBpm = 0;
  }

  // Rising edge peak detection for BPM calculation
  if (!hw847PulseHigh && delta > 95.0f) {
    hw847PulseHigh = true;
    unsigned long ibi = now - hw847LastBeatMs;
    if (ibi >= 320 && ibi <= 1800) {
      int instantBpm = (int)(60000UL / ibi);
      currentBpm = currentBpm == 0 ? instantBpm : (int)(currentBpm * 0.7f + instantBpm * 0.3f);
      flashOverrideUntil = now + 180; // Blink antenna in sync with heartbeat!
      Serial.printf("[HW-847] Heartbeat! BPM=%d (raw=%d)\n", currentBpm, raw);
    }
    hw847LastBeatMs = now;
  } else if (hw847PulseHigh && delta < 30.0f) {
    hw847PulseHigh = false;
  }
}

// ---------------- Inputs & LEDs ----------------
bool checkButtonPressed(ButtonTracker& btn) {
  bool reading = digitalRead(btn.pin);
  unsigned long now = millis();
  if (reading != btn.lastReading) {
    btn.lastChangeMs = now;
    btn.lastReading = reading;
  }
  if ((now - btn.lastChangeMs) > 45 && reading != btn.lastStable) {
    btn.lastStable = reading;
    if (reading == LOW) return true;
  }
  return false;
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
        float wave = 0.5f + 0.5f * sinf(now * 0.022f + (float)talkPulseCount);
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

void pollInputs() {
  if (checkButtonPressed(btnPoke)) {
    flashOverrideUntil = millis() + 700;
    postHardwareEvent("poke");
  }
  if (checkButtonPressed(btnCute)) {
    flashOverrideUntil = millis() + 700;
    playCuteGreetingOnSpeaker();
  }
  if (digitalRead(PIN_MIC_BUTTON) == LOW) {
    delay(35);
    if (digitalRead(PIN_MIC_BUTTON) == LOW) {
      recordAndConverse();
    }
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
  Serial.begin(SERIAL_BAUD);
  Serial.setTimeout(50);

  pinMode(PIN_POKE_BUTTON, INPUT_PULLUP);
  pinMode(PIN_MIC_BUTTON, INPUT_PULLUP);
  pinMode(PIN_CUTE_BUTTON, INPUT_PULLUP);
  analogReadResolution(12);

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

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WIFI] Connected! IP: ");
    Serial.println(WiFi.localIP());
    postHardwareEvent("wake");
  } else {
    Serial.println("[WIFI] Initial connect timed out; will keep retrying.");
  }

  lastHeartbeatPostMs = millis();
  lastStatePollMs = millis();
}

void loop() {
  ensureWifiConnected();
  pollHw847Heartbeat();
  pollInputs();
  updateAntennaLeds();

  unsigned long now = millis();
  if (now - lastStatePollMs >= 700) {
    lastStatePollMs = now;
    pollWebState();
  }
  if (now - lastHeartbeatPostMs >= 5000) {
    lastHeartbeatPostMs = now;
    postHardwareEvent("heartbeat");
  }
}
