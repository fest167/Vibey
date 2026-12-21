/*
 * Vibey Wi-Fi WebSocket Robot Firmware — DOIT ESP32 DEVKIT V1 (Core 3.x)
 *
 * Connects directly over 2.4 GHz Wi-Fi (wss://) to your Render WebSocket
 * audio server (server/wsAudioServer.ts). No USB bridge needed after upload!
 *
 * Hardware Wiring (NO pin conflicts):
 *   [INMP441 Microphone — I2S RX]
 *     VDD -> 3.3V  (NEVER 5V!)
 *     GND -> GND
 *     L/R -> GND   (Left channel)
 *     SCK -> GPIO 32
 *     WS  -> GPIO 21   (moved from GPIO 25 to avoid conflict with MAX98357A LRC)
 *     SD  -> GPIO 33
 *
 *   [MAX98357A Speaker Amp — I2S TX]  (verified working config)
 *     VIN  -> 5V
 *     GND  -> GND
 *     BCLK -> GPIO 26
 *     LRC  -> GPIO 25
 *     DIN  -> GPIO 22
 *
 *   [LEDs & Optional Buttons]
 *     GPIO 2  -> Onboard Blue LED (automatic)
 *     GPIO 16 -> Left Antenna LED (+ 220 ohm resistor to GND) [optional]
 *     GPIO 17 -> Right Antenna LED (+ 220 ohm resistor to GND) [optional]
 *     GPIO 0  -> Built-in BOOT button (hold to talk, release to send)
 *     GPIO 14 -> Optional external Push-to-Talk button to GND
 *
 * Arduino IDE Settings:
 *   Board:           DOIT ESP32 DEVKIT V1
 *   Port:            COM9
 *   Upload Speed:    115200
 *   Flash Frequency: 80MHz
 *   Flash Mode:      DIO (or QIO)
 *
 * Zero third-party Arduino libraries required!
 * Uses native ESP32 Core 3.x ESP_I2S.h for both mic and speaker (no legacy
 * driver/i2s.h conflict) plus a lightweight RFC 6455 WebSocket client.
 *
 * Serial Monitor (115200 baud) commands for testing:
 *   mic    -> Test INMP441 mic levels (peak & RMS)
 *   spk    -> Test MAX98357A speaker self-test chime
 *   start  -> Start streaming mic to Render WS
 *   stop   -> Stop streaming and request Vibey reply
 *   cute   -> Trigger cute greeting voice from server
 *   status -> Print Wi-Fi / WebSocket / hardware status
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <ESP_I2S.h>
#include <mbedtls/base64.h>
#include <mbedtls/sha1.h>
#include <Preferences.h>
#include <math.h>
#include <string.h>

#include "secrets.h"

// ---------------- Device Identity ----------------
static const char* DEVICE_ID           = "vibey-robo-01";
static const char* FIRMWARE_VERSION    = "6.2.0-wifi-wss";
static const unsigned long SERIAL_BAUD = 115200;

// ---------------- Pin Definitions ----------------
#define PIN_ONBOARD_LED    2
#define PIN_ANTENNA_LEFT   16
#define PIN_ANTENNA_RIGHT  17

#define PIN_BOOT_PTT       0   // Built-in BOOT button (hold to talk)
#define PIN_EXT_PTT        14  // Optional external PTT button to GND

// INMP441 Microphone (WS moved to GPIO 21 to avoid conflict with speaker LRC 25)
#define I2S_MIC_SCK        32
#define I2S_MIC_WS         21
#define I2S_MIC_SD         33

// MAX98357A Speaker Amplifier (verified working pins)
#define I2S_SPK_BCLK       26
#define I2S_SPK_LRC        25
#define I2S_SPK_DIN        22

// ---------------- Audio Settings ----------------
static const uint32_t MIC_SAMPLE_RATE    = 16000;
static const uint32_t I2S_SPK_HW_RATE    = 24000; // Native TTS sample rate (zero resampling aliasing!)
static const float    MAX_SPEAKER_GAIN   = 1.00f; // Unity 1:1 clean digital output; use MAX98357A GAIN pin for hardware boost
static const size_t   MIC_FRAME_SAMPLES  = 512;   // 512 samples = 1024 bytes = 32 ms @ 16 kHz
static const unsigned long MAX_PTT_MS    = 11500; // Keep under server's 12s limit
static const unsigned long HEARTBEAT_MS  = 20000; // Keeps WS alive cleanly
static const unsigned long WIFI_RETRY_MS = 8000;
static const unsigned long WS_RETRY_MS   = 6000;

// ---------------- PWM Settings (Core 3) ----------------
static const int PWM_FREQ = 5000;
static const int PWM_RES  = 8;

// ---------------- State ----------------
enum AntennaPattern {
  PATTERN_SOFT_PULSE,
  PATTERN_LISTENING_GLOW,
  PATTERN_THINKING_CHASE,
  PATTERN_TALK_BLINK,
  PATTERN_HAPPY_FLASH,
  PATTERN_SLEEP_DIM
};

I2SClass i2sSpk(I2S_NUM_0);
I2SClass i2sMic(I2S_NUM_1);
Preferences vibeyPrefs;
uint8_t speakerVolumePct = 100; // 0..100, persisted in NVS flash
bool micInitialized     = false;
bool spkInitialized     = false;
uint32_t currentSpkHwRate = 0;
uint32_t streamInRate     = 24000;
int16_t prevInSample    = 0;
float resamplePhase     = 0.0f;
bool isStreamingMic     = false;
bool isPlayingAudio     = false;
bool pttWasManual       = false;
unsigned long pttStartMs = 0;
float micDcOffset       = 0.0f;

AntennaPattern currentPattern    = PATTERN_SOFT_PULSE;
uint8_t targetBrightness         = 140;
unsigned long flashOverrideUntil = 0;

WiFiClientSecure tlsClient;
WiFiClient plainClient;
WiFiClient* wsClient       = nullptr;
bool wsConnected           = false;
bool lastWsBinary          = false;
unsigned long lastWifiTry  = 0;
unsigned long lastWsTry    = 0;
unsigned long lastHeartbeat = 0;
bool configWarningPrinted  = false;
String serialCmdBuffer     = "";

int32_t micRaw32[MIC_FRAME_SAMPLES];
int16_t micPcm16[MIC_FRAME_SAMPLES];
uint8_t wsRxBuf[2048];
int16_t spkStereoOut[1024 * 2];

// ---------------- Forward Declarations ----------------
void setupPwmPin(uint8_t pin);
void writePwmPin(uint8_t pin, uint8_t value);
void updateAntennaLeds();
bool initMic();
bool initSpeaker(uint32_t sampleRate);
void writeI2sAll(const uint8_t* data, size_t lenBytes);
void writeI2sSilence(uint32_t durationMs);
void playToneHz(float frequencyHz, uint32_t durationMs, int16_t amplitude);
void runSpeakerSelfTest();
void runMicSelfTest();
void playMonoPcm(const uint8_t* data, size_t len);
String extractJsonString(const String& json, const char* key);
int extractJsonInt(const String& json, const char* key, int fallback);
bool isConfigReady();
void ensureWifi();
bool wsConnect();
void wsClose();
bool wsReadExact(uint8_t* buf, size_t len, unsigned long timeoutMs);
bool wsSendFrame(uint8_t opcode, const uint8_t* payload, size_t len);
bool wsSendText(const String& text);
void wsPollIncoming();
void startMicStream();
void stopMicStream();
void pumpMicStream();
void handleSerialCommands();
void printStatus();

// ---------------- PWM Helpers ----------------
void setupPwmPin(uint8_t pin) {
  ledcAttach(pin, PWM_FREQ, PWM_RES);
}

void writePwmPin(uint8_t pin, uint8_t value) {
  ledcWrite(pin, value);
}

// ---------------- Lightweight JSON Helpers ----------------
String extractJsonString(const String& json, const char* key) {
  String needle = String("\"") + key + "\":\"";
  int start = json.indexOf(needle);
  if (start < 0) return "";
  start += needle.length();
  String out;
  for (int i = start; i < (int)json.length(); i++) {
    char c = json[i];
    if (c == '\\' && i + 1 < (int)json.length()) {
      out += json[++i];
    } else if (c == '"') {
      break;
    } else {
      out += c;
    }
  }
  return out;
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

// ---------------- Native Core 3 Dual ESP_I2S ----------------
bool initMic() {
  if (micInitialized) return true;
  i2sMic.setPins(I2S_MIC_SCK, I2S_MIC_WS, -1, I2S_MIC_SD);
  if (!i2sMic.begin(
        I2S_MODE_STD,
        MIC_SAMPLE_RATE,
        I2S_DATA_BIT_WIDTH_32BIT,
        I2S_SLOT_MODE_MONO,
        I2S_STD_SLOT_LEFT)) {
    Serial.println("[MIC] FAILED to initialize INMP441 on SCK=32, WS=21, SD=33");
    return false;
  }
  micInitialized = true;
  gpio_set_pull_mode((gpio_num_t)I2S_MIC_SD, GPIO_PULLDOWN_ONLY);
  Serial.println("[MIC] INMP441 ready (SCK=32, WS=21, SD=33, 16kHz mono)");
  return true;
}

bool initSpeaker(uint32_t sampleRate) {
  if (spkInitialized && currentSpkHwRate == sampleRate) return true;
  if (spkInitialized) {
    if (i2sSpk.configureTX(sampleRate, I2S_DATA_BIT_WIDTH_16BIT, I2S_SLOT_MODE_STEREO)) {
      currentSpkHwRate = sampleRate;
      Serial.printf("[SPK] Switched MAX98357A clock to native %lu Hz\n", (unsigned long)sampleRate);
      return true;
    }
    Serial.printf("[SPK] configureTX(%lu) failed; keeping %lu Hz with resampler\n",
                  (unsigned long)sampleRate, (unsigned long)currentSpkHwRate);
    return true;
  }
  i2sSpk.setPins(I2S_SPK_BCLK, I2S_SPK_LRC, I2S_SPK_DIN);
  if (!i2sSpk.begin(
        I2S_MODE_STD,
        sampleRate,
        I2S_DATA_BIT_WIDTH_16BIT,
        I2S_SLOT_MODE_STEREO)) {
    Serial.println("[SPK] FAILED to initialize MAX98357A on BCLK=26, LRC=25, DIN=22");
    return false;
  }
  spkInitialized = true;
  currentSpkHwRate = sampleRate;
  Serial.printf("[SPK] MAX98357A ready (BCLK=26, LRC=25, DIN=22, %lu Hz stereo)\n",
                (unsigned long)sampleRate);
  return true;
}

void writeI2sAll(const uint8_t* data, size_t lenBytes) {
  if (!spkInitialized || lenBytes == 0) return;
  size_t written = 0;
  while (written < lenBytes) {
    size_t w = i2sSpk.write(data + written, lenBytes - written);
    if (w == 0) {
      delay(1);
    } else {
      written += w;
    }
  }
}

void writeI2sSilence(uint32_t durationMs) {
  if (!spkInitialized || currentSpkHwRate == 0) return;
  int16_t zeros[256 * 2];
  memset(zeros, 0, sizeof(zeros));
  uint32_t totalFrames = (currentSpkHwRate * durationMs) / 1000;
  while (totalFrames > 0) {
    uint32_t batch = (totalFrames > 256) ? 256 : totalFrames;
    writeI2sAll((const uint8_t*)zeros, batch * 4);
    totalFrames -= batch;
  }
}

void playToneHz(float frequencyHz, uint32_t durationMs, int16_t amplitude) {
  if (!spkInitialized || currentSpkHwRate == 0) return;
  int16_t stereo[256 * 2];
  uint32_t totalFrames = (currentSpkHwRate * durationMs) / 1000;
  uint32_t frameIdx = 0;

  while (frameIdx < totalFrames) {
    uint32_t batch = totalFrames - frameIdx;
    if (batch > 256) batch = 256;
    for (uint32_t i = 0; i < batch; i++) {
      float t = (float)(frameIdx + i) / (float)currentSpkHwRate;
      int16_t s = (int16_t)(sinf(2.0f * PI * frequencyHz * t) * (float)amplitude);
      stereo[i * 2] = s;
      stereo[i * 2 + 1] = s;
    }
    writeI2sAll((const uint8_t*)stereo, batch * 4);
    frameIdx += batch;
  }
}

inline float computeVolumeScale() {
  if (speakerVolumePct == 0) return 0.0f;
  float norm = (float)speakerVolumePct / 100.0f;
  // Gentle perceptual curve: natural mid-range, full MAX clean loudness at 100%
  return (0.25f * norm + 0.75f * norm * norm) * MAX_SPEAKER_GAIN;
}

inline int16_t applyGainAndSoftLimit(float x) {
  const float knee = 24576.0f;   // 75% full scale
  const float range = 8191.0f;   // remaining headroom to 32767
  float ax = fabsf(x);
  if (ax > knee) {
    float sign = (x < 0.0f) ? -1.0f : 1.0f;
    x = sign * (knee + range * tanhf((ax - knee) / range));
  }
  return (int16_t)constrain((int32_t)x, -32768, 32767);
}

void setSpeakerVolume(int pct, bool saveToNvs) {
  int clamped = constrain(pct, 0, 100);
  speakerVolumePct = (uint8_t)clamped;
  if (saveToNvs) {
    vibeyPrefs.begin("vibey", false);
    vibeyPrefs.putUChar("vol", speakerVolumePct);
    vibeyPrefs.end();
  }
  Serial.printf("[VOL] Speaker volume set to %u%%\n", speakerVolumePct);
}

void runSpeakerSelfTest() {
  if (!spkInitialized) return;
  int16_t amp = (int16_t)constrain((int)(16000.0f * ((float)speakerVolumePct / 100.0f)), 0, 22000);
  Serial.printf("[SPK_TEST] Playing startup chime (vol=%u%%)...\n", speakerVolumePct);
  if (amp == 0) {
    Serial.println("[SPK_TEST] DONE (muted)");
    return;
  }
  playToneHz(523.25f, 110, amp);
  writeI2sSilence(25);
  playToneHz(659.25f, 110, amp);
  writeI2sSilence(25);
  playToneHz(783.99f, 160, amp);
  writeI2sSilence(100);
  Serial.println("[SPK_TEST] DONE");
}

void runMicSelfTest() {
  if (!micInitialized) {
    Serial.println("[MIC_TEST] ERROR mic_not_initialized");
    return;
  }
  Serial.println("[MIC_TEST] Sampling INMP441 (SCK=32, WS=21, SD=33) for ~0.8s...");
  uint32_t totalSamples = 0;
  uint32_t nonZeroSamples = 0;
  int32_t peak = 0;
  int32_t minRaw = 2147483647;
  int32_t maxRaw = -2147483647 - 1;
  int32_t sampleHex[6] = {0, 0, 0, 0, 0, 0};
  int savedHex = 0;
  double sumSq = 0.0;
  float dc = 0.0f;

  // Discard first few DMA frames so mic settles
  for (int warm = 0; warm < 4; warm++) {
    i2sMic.readBytes((char*)micRaw32, sizeof(micRaw32));
  }

  for (int iter = 0; iter < 25; iter++) {
    size_t bytesRead = i2sMic.readBytes((char*)micRaw32, sizeof(micRaw32));
    size_t count = bytesRead / 4;
    for (size_t i = 0; i < count; i++) {
      int32_t raw = micRaw32[i];
      if (raw != 0) nonZeroSamples++;
      if (raw < minRaw) minRaw = raw;
      if (raw > maxRaw) maxRaw = raw;
      if (savedHex < 6) sampleHex[savedHex++] = raw;
      float shifted = (float)(raw >> 12);
      dc = dc * 0.995f + shifted * 0.005f;
      int32_t s = constrain((int32_t)(shifted - dc), -32768, 32767);
      int32_t a = s < 0 ? -s : s;
      if (a > peak) peak = a;
      sumSq += (double)s * (double)s;
      totalSamples++;
    }
  }

  int rms = (totalSamples > 0) ? (int)sqrt(sumSq / (double)totalSamples) : 0;
  const char* status = (nonZeroSamples == 0) ? "NO_DATA_CHECK_WIRING" : (peak > 20 ? "SIGNAL_OK" : "VERY_LOW_CHECK_LR_OR_SPEAK");
  Serial.printf("[MIC_TEST] samples=%lu nonZero=%lu peak=%ld rms=%d status=%s\n",
                (unsigned long)totalSamples,
                (unsigned long)nonZeroSamples,
                (long)peak,
                rms,
                status);
  Serial.printf("[MIC_RAW] min=0x%08lX max=0x%08lX first=[0x%08lX,0x%08lX,0x%08lX,0x%08lX,0x%08lX,0x%08lX]\n",
                (unsigned long)minRaw, (unsigned long)maxRaw,
                (unsigned long)sampleHex[0], (unsigned long)sampleHex[1], (unsigned long)sampleHex[2],
                (unsigned long)sampleHex[3], (unsigned long)sampleHex[4], (unsigned long)sampleHex[5]);

  if (minRaw == maxRaw && (uint32_t)minRaw == 0xFFFFFFFF) {
    // Also probe RIGHT slot in case INMP441 L/R pin is tied to 3.3V
    i2sMic.end();
    i2sMic.setPins(I2S_MIC_SCK, I2S_MIC_WS, -1, I2S_MIC_SD);
    if (i2sMic.begin(I2S_MODE_STD, MIC_SAMPLE_RATE, I2S_DATA_BIT_WIDTH_32BIT, I2S_SLOT_MODE_MONO, I2S_STD_SLOT_RIGHT)) {
      i2sMic.readBytes((char*)micRaw32, sizeof(micRaw32));
      i2sMic.readBytes((char*)micRaw32, sizeof(micRaw32));
      int32_t rMin = 2147483647, rMax = -2147483647 - 1;
      for (size_t i = 0; i < MIC_FRAME_SAMPLES; i++) {
        if (micRaw32[i] < rMin) rMin = micRaw32[i];
        if (micRaw32[i] > rMax) rMax = micRaw32[i];
      }
      Serial.printf("[MIC_RIGHT_PROBE] min=0x%08lX max=0x%08lX\n", (unsigned long)rMin, (unsigned long)rMax);
      // Keep LEFT slot as default afterward if RIGHT is also stuck
      if (rMin == rMax) {
        i2sMic.end();
        i2sMic.setPins(I2S_MIC_SCK, I2S_MIC_WS, -1, I2S_MIC_SD);
        i2sMic.begin(I2S_MODE_STD, MIC_SAMPLE_RATE, I2S_DATA_BIT_WIDTH_32BIT, I2S_SLOT_MODE_MONO, I2S_STD_SLOT_LEFT);
      } else {
        Serial.println("[MIC] Active signal detected on RIGHT slot (L/R=3.3V); keeping RIGHT slot.");
      }
    }
  }
}

void playMonoPcm(const uint8_t* data, size_t len) {
  if (!spkInitialized || len < 2 || currentSpkHwRate == 0) return;
  size_t totalSamples = len / 2;
  const float volScale = computeVolumeScale();

  // Fast bit-clean native path: ZERO resampling aliasing when hardware clock matches stream rate
  if (currentSpkHwRate == streamInRate) {
    size_t idx = 0;
    while (idx < totalSamples) {
      size_t batch = totalSamples - idx;
      if (batch > 1024) batch = 1024;
      for (size_t i = 0; i < batch; i++) {
        size_t pos = (idx + i) * 2;
        int16_t sample = (int16_t)(data[pos] | (data[pos + 1] << 8));
        int16_t scaled = (volScale == 1.0f)
                           ? sample
                           : (int16_t)constrain((int32_t)((float)sample * volScale), -32768, 32767);
        spkStereoOut[i * 2] = scaled;
        spkStereoOut[i * 2 + 1] = scaled;
      }
      writeI2sAll((const uint8_t*)spkStereoOut, batch * 4);
      idx += batch;
    }
    return;
  }

  // Fallback linear resampler if configureTX could not match incoming rate
  const float step = (float)streamInRate / (float)currentSpkHwRate;
  size_t outCount = 0;

  for (size_t i = 0; i < totalSamples; i++) {
    int16_t curSample = (int16_t)(data[i * 2] | (data[i * 2 + 1] << 8));
    float delta = (float)(curSample - prevInSample);
    while (resamplePhase < 1.0f) {
      float interp = (float)prevInSample + delta * resamplePhase;
      int16_t scaled = (int16_t)constrain((int32_t)(interp * volScale), -32768, 32767);
      spkStereoOut[outCount * 2] = scaled;
      spkStereoOut[outCount * 2 + 1] = scaled;
      outCount++;
      if (outCount >= 1024) {
        writeI2sAll((const uint8_t*)spkStereoOut, outCount * 4);
        outCount = 0;
      }
      resamplePhase += step;
    }
    resamplePhase -= 1.0f;
    prevInSample = curSample;
  }

  if (outCount > 0) {
    writeI2sAll((const uint8_t*)spkStereoOut, outCount * 4);
  }
}

// ---------------- Config & Wi-Fi ----------------
bool isConfigReady() {
  return strlen(VIBEY_WIFI_SSID) > 0 &&
         strlen(VIBEY_WS_HOST) > 0 &&
         strlen(VIBEY_DEVICE_TOKEN) > 0;
}

void ensureWifi() {
  if (!isConfigReady()) return;
  wl_status_t st = WiFi.status();
  if (st == WL_CONNECTED) return;

  unsigned long now = millis();
  if (lastWifiTry != 0 && now - lastWifiTry < 15000) return;
  lastWifiTry = now;

  Serial.printf("[WIFI] Connecting to %s ...\n", VIBEY_WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.disconnect(false, false);
  delay(80);
  WiFi.begin(VIBEY_WIFI_SSID, VIBEY_WIFI_PASSWORD);
}

// ---------------- Lightweight RFC 6455 WebSocket Client ----------------
void wsClose() {
  if (wsClient) {
    wsClient->stop();
    wsClient = nullptr;
  }
  wsConnected = false;
  isStreamingMic = false;
  isPlayingAudio = false;
  lastWsBinary = false;
}

bool wsReadExact(uint8_t* buf, size_t len, unsigned long timeoutMs) {
  if (!wsClient) return false;
  size_t got = 0;
  unsigned long startMs = millis();
  while (got < len) {
    int n = wsClient->read(buf + got, len - got);
    if (n > 0) {
      got += (size_t)n;
      startMs = millis();
      continue;
    }
    if (wsClient->available() <= 0 && !wsClient->connected()) {
      Serial.printf("[WS_DBG] socket closed while reading (%u/%u)\n", (unsigned)got, (unsigned)len);
      return false;
    }
    if (millis() - startMs >= timeoutMs) {
      Serial.printf("[WS_DBG] read timeout (%u/%u after %lums)\n", (unsigned)got, (unsigned)len, timeoutMs);
      return false;
    }
    updateAntennaLeds();
    delay(1);
  }
  return true;
}

bool wsSendFrame(uint8_t opcode, const uint8_t* payload, size_t len) {
  if (!wsClient || !wsClient->connected()) return false;

  uint8_t header[14];
  size_t hlen = 0;
  header[hlen++] = (uint8_t)(0x80 | (opcode & 0x0F)); // FIN=1

  if (len <= 125) {
    header[hlen++] = (uint8_t)(0x80 | len); // MASK=1
  } else if (len <= 65535) {
    header[hlen++] = (uint8_t)(0x80 | 126);
    header[hlen++] = (uint8_t)((len >> 8) & 0xFF);
    header[hlen++] = (uint8_t)(len & 0xFF);
  } else {
    return false;
  }

  uint8_t mask[4];
  uint32_t r = esp_random();
  mask[0] = (uint8_t)(r & 0xFF);
  mask[1] = (uint8_t)((r >> 8) & 0xFF);
  mask[2] = (uint8_t)((r >> 16) & 0xFF);
  mask[3] = (uint8_t)((r >> 24) & 0xFF);
  memcpy(header + hlen, mask, 4);
  hlen += 4;

  if (wsClient->write(header, hlen) != hlen) return false;

  if (len > 0 && payload != nullptr) {
    uint8_t chunk[512];
    size_t sent = 0;
    while (sent < len) {
      size_t batch = len - sent;
      if (batch > sizeof(chunk)) batch = sizeof(chunk);
      for (size_t i = 0; i < batch; i++) {
        chunk[i] = payload[sent + i] ^ mask[(sent + i) & 3];
      }
      if (wsClient->write(chunk, batch) != batch) return false;
      sent += batch;
    }
  }
  return true;
}

bool wsSendText(const String& text) {
  return wsSendFrame(0x01, (const uint8_t*)text.c_str(), text.length());
}

bool wsConnect() {
  if (!isConfigReady() || WiFi.status() != WL_CONNECTED) return false;
  wsClose();

  WiFiClient* client = nullptr;
  if (VIBEY_WS_USE_TLS) {
    tlsClient.setInsecure(); // Render TLS without hardcoding expiring root CAs
    tlsClient.setTimeout(15);
    client = &tlsClient;
  } else {
    plainClient.setTimeout(15);
    client = &plainClient;
  }

  Serial.printf("[WS] Connecting to %s://%s:%d%s ...\n",
                VIBEY_WS_USE_TLS ? "wss" : "ws",
                VIBEY_WS_HOST,
                VIBEY_WS_PORT,
                VIBEY_WS_PATH);

  if (!client->connect(VIBEY_WS_HOST, VIBEY_WS_PORT)) {
    Serial.println("[WS] TCP/TLS connect failed (Render free tier may be waking up; retrying).");
    return false;
  }

  // Generate Sec-WebSocket-Key
  uint8_t nonce[16];
  for (int i = 0; i < 16; i += 4) {
    uint32_t r = esp_random();
    memcpy(nonce + i, &r, 4);
  }
  char keyB64[32];
  size_t keyLen = 0;
  mbedtls_base64_encode((unsigned char*)keyB64, sizeof(keyB64), &keyLen, nonce, 16);
  keyB64[keyLen] = '\0';

  String req = String("GET ") + VIBEY_WS_PATH + " HTTP/1.1\r\n" +
               "Host: " + VIBEY_WS_HOST + "\r\n" +
               "Upgrade: websocket\r\n" +
               "Connection: Upgrade\r\n" +
               "Sec-WebSocket-Key: " + keyB64 + "\r\n" +
               "Sec-WebSocket-Version: 13\r\n" +
               "Authorization: Bearer " + VIBEY_DEVICE_TOKEN + "\r\n\r\n";

  client->print(req);

  unsigned long startMs = millis();
  String statusLine = "";
  while (millis() - startMs < 15000) {
    if (client->available()) {
      statusLine = client->readStringUntil('\n');
      break;
    }
    if (!client->connected()) break;
    delay(10);
  }

  if (statusLine.indexOf("101") < 0) {
    Serial.print("[WS] Upgrade rejected: ");
    Serial.println(statusLine);
    client->stop();
    return false;
  }

  // Read remaining HTTP response headers
  while (millis() - startMs < 15000) {
    if (!client->available()) {
      delay(5);
      continue;
    }
    String line = client->readStringUntil('\n');
    line.trim();
    if (line.length() == 0) break;
  }

  wsClient = client;
  wsConnected = true;
  lastHeartbeat = millis();
  currentPattern = PATTERN_HAPPY_FLASH;
  flashOverrideUntil = millis() + 600;
  Serial.println("[WS] Connected to Vibey Render audio server!");
  return true;
}

void handleWsTextMessage(const String& msg) {
  String type = extractJsonString(msg, "type");
  if (type == "connected") {
    int serverVol = extractJsonInt(msg, "volume", -1);
    if (serverVol >= 0 && serverVol <= 100) {
      setSpeakerVolume(serverVol, true);
    }
    Serial.printf("[WS] Server ready (16kHz 16-bit mono PCM, vol=%u%%).\n", speakerVolumePct);
    return;
  }
  if (type == "set_volume") {
    int nextVol = extractJsonInt(msg, "volume", speakerVolumePct);
    setSpeakerVolume(nextVol, true);
    return;
  }
  if (type == "heartbeat_ack" || type == "pong") {
    return;
  }
  if (type == "error") {
    String code = extractJsonString(msg, "code");
    String errMsg = extractJsonString(msg, "message");
    Serial.printf("[WS_ERR] %s: %s\n", code.c_str(), errMsg.c_str());
    currentPattern = PATTERN_SOFT_PULSE;
    return;
  }
  if (type == "audio_start") {
    streamInRate = (uint32_t)constrain(extractJsonInt(msg, "sampleRate", 24000), 8000, 48000);
    initSpeaker(streamInRate);
    int startVol = extractJsonInt(msg, "volume", -1);
    if (startVol >= 0 && startVol <= 100) {
      speakerVolumePct = (uint8_t)startVol;
    }
    int totalBytes = extractJsonInt(msg, "totalBytes", 0);
    String transcript = extractJsonString(msg, "transcript");
    String reply = extractJsonString(msg, "reply");
    if (transcript.length() > 0) Serial.printf("[YOU] %s\n", transcript.c_str());
    if (reply.length() > 0) Serial.printf("[VIBEY] %s\n", reply.c_str());
    Serial.printf("[SPK] Playing %d bytes @ %lu Hz (hw=%lu Hz, vol=%u%%)\n",
                  totalBytes, (unsigned long)streamInRate, (unsigned long)currentSpkHwRate, speakerVolumePct);

    isPlayingAudio = true;
    prevInSample = 0;
    resamplePhase = 0.0f;
    currentPattern = PATTERN_TALK_BLINK;
    targetBrightness = 255;
    writeI2sSilence(80);
    return;
  }
  if (type == "audio_end") {
    if (isPlayingAudio) {
      writeI2sSilence(60);
      isPlayingAudio = false;
    }
    currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = 140;
    Serial.println("[SPK] Playback complete.");
    return;
  }
}

void wsPollIncoming() {
  if (!wsConnected || !wsClient) return;
  if (wsClient->available() <= 0 && !wsClient->connected()) {
    Serial.println("[WS] Disconnected from server.");
    wsClose();
    return;
  }

  while (wsClient && wsClient->available() >= 2) {
    uint8_t hdr[2];
    if (!wsReadExact(hdr, 2, 2000)) {
      wsClose();
      return;
    }
    uint8_t opcode = hdr[0] & 0x0F;
    bool masked = (hdr[1] & 0x80) != 0;
    uint64_t payloadLen = hdr[1] & 0x7F;

    if (payloadLen == 126) {
      uint8_t ext[2];
      if (!wsReadExact(ext, 2, 1000)) { wsClose(); return; }
      payloadLen = ((uint64_t)ext[0] << 8) | ext[1];
    } else if (payloadLen == 127) {
      uint8_t ext[8];
      if (!wsReadExact(ext, 8, 1000)) { wsClose(); return; }
      payloadLen = 0;
      for (int i = 0; i < 8; i++) payloadLen = (payloadLen << 8) | ext[i];
    }

    uint8_t maskKey[4] = {0, 0, 0, 0};
    if (masked) {
      if (!wsReadExact(maskKey, 4, 1000)) { wsClose(); return; }
    }

    bool isBinary = (opcode == 0x02) || (opcode == 0x00 && lastWsBinary);
    bool isText = (opcode == 0x01) || (opcode == 0x00 && !lastWsBinary);
    if (opcode == 0x02) lastWsBinary = true;
    else if (opcode == 0x01) lastWsBinary = false;

    if (opcode == 0x08) {
      Serial.println("[WS] Server closed connection.");
      wsClose();
      return;
    }

    if (opcode == 0x09) {
      // Ping -> Pong
      size_t pLen = (size_t)min(payloadLen, (uint64_t)125);
      if (pLen > 0 && !wsReadExact(wsRxBuf, pLen, 1000)) { wsClose(); return; }
      if (masked) {
        for (size_t i = 0; i < pLen; i++) wsRxBuf[i] ^= maskKey[i & 3];
      }
      wsSendFrame(0x0A, wsRxBuf, pLen);
      continue;
    }

    if (opcode == 0x0A) {
      size_t rem = (size_t)payloadLen;
      while (rem > 0) {
        size_t batch = min(rem, sizeof(wsRxBuf));
        if (!wsReadExact(wsRxBuf, batch, 1000)) { wsClose(); return; }
        rem -= batch;
      }
      continue;
    }

    if (isBinary) {
      uint64_t rem = payloadLen;
      uint64_t offset = 0;
      while (rem > 0) {
        size_t batch = (size_t)min(rem, (uint64_t)sizeof(wsRxBuf));
        if (!wsReadExact(wsRxBuf, batch, 8000)) { wsClose(); return; }
        if (masked) {
          for (size_t i = 0; i < batch; i++) wsRxBuf[i] ^= maskKey[(offset + i) & 3];
        }
        if (isPlayingAudio) {
          playMonoPcm(wsRxBuf, batch & ~((size_t)1));
        }
        rem -= batch;
        offset += batch;
      }
      continue;
    }

    if (isText) {
      String text;
      uint64_t rem = payloadLen;
      uint64_t offset = 0;
      while (rem > 0) {
        size_t batch = (size_t)min(rem, (uint64_t)sizeof(wsRxBuf));
        if (!wsReadExact(wsRxBuf, batch, 5000)) { wsClose(); return; }
        if (masked) {
          for (size_t i = 0; i < batch; i++) wsRxBuf[i] ^= maskKey[(offset + i) & 3];
        }
        if (text.length() < 4096) {
          size_t take = min(batch, (size_t)(4096 - text.length()));
          for (size_t i = 0; i < take; i++) text += (char)wsRxBuf[i];
        }
        rem -= batch;
        offset += batch;
      }
      handleWsTextMessage(text);
    }
  }
}

// ---------------- Microphone Streaming ----------------
void startMicStream() {
  if (!wsConnected || isStreamingMic || isPlayingAudio || !micInitialized) return;
  String msg = String("{\"type\":\"start\",\"deviceId\":\"") + DEVICE_ID +
               "\",\"language\":\"" + VIBEY_LANGUAGE + "\"}";
  if (wsSendText(msg)) {
    isStreamingMic = true;
    pttStartMs = millis();
    currentPattern = PATTERN_LISTENING_GLOW;
    targetBrightness = 230;
    Serial.println("[MIC] Streaming live PCM to Render...");
  }
}

void stopMicStream() {
  if (!isStreamingMic) return;
  isStreamingMic = false;
  pttWasManual = false;
  String msg = String("{\"type\":\"end\",\"deviceId\":\"") + DEVICE_ID + "\"}";
  wsSendText(msg);
  currentPattern = PATTERN_THINKING_CHASE;
  targetBrightness = 200;
  Serial.println("[MIC] Stream ended. Waiting for Vibey reply...");
}

void pumpMicStream() {
  if (!isStreamingMic || !wsConnected || !micInitialized) return;
  if (millis() - pttStartMs >= MAX_PTT_MS) {
    stopMicStream();
    return;
  }
  size_t bytesRead = i2sMic.readBytes((char*)micRaw32, sizeof(micRaw32));
  size_t samples = bytesRead / 4;
  if (samples == 0) return;

  for (size_t i = 0; i < samples; i++) {
    float shifted = (float)(micRaw32[i] >> 12);
    micDcOffset = micDcOffset * 0.995f + shifted * 0.005f;
    micPcm16[i] = (int16_t)constrain((int32_t)(shifted - micDcOffset), -32768, 32767);
  }
  wsSendFrame(0x02, (const uint8_t*)micPcm16, samples * 2);
}

// ---------------- LEDs & Inputs ----------------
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
      case PATTERN_SLEEP_DIM:
        leftVal = 18;
        rightVal = 18;
        break;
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

void printStatus() {
  Serial.printf("[STATUS] fw=%s mic=%d(port=%d) spk=%d(port=%d) vol=%u configReady=%d wifi=%d ip=%s ws=%d\n",
                FIRMWARE_VERSION,
                micInitialized ? 1 : 0,
                (int)i2sMic.getPort(),
                spkInitialized ? 1 : 0,
                (int)i2sSpk.getPort(),
                speakerVolumePct,
                isConfigReady() ? 1 : 0,
                WiFi.status() == WL_CONNECTED ? 1 : 0,
                WiFi.status() == WL_CONNECTED ? WiFi.localIP().toString().c_str() : "none",
                wsConnected ? 1 : 0);
}

void probeMicPinsElectrical() {
  if (micInitialized) {
    i2sMic.end();
    micInitialized = false;
  }
  pinMode(I2S_MIC_SD, INPUT_PULLDOWN);
  delay(10);
  int sdPd = digitalRead(I2S_MIC_SD);
  pinMode(I2S_MIC_SD, INPUT_PULLUP);
  delay(10);
  int sdPu = digitalRead(I2S_MIC_SD);
  pinMode(I2S_MIC_SCK, INPUT_PULLDOWN);
  delay(5);
  int sckPd = digitalRead(I2S_MIC_SCK);
  pinMode(I2S_MIC_WS, INPUT_PULLDOWN);
  delay(5);
  int wsPd = digitalRead(I2S_MIC_WS);
  Serial.printf("[PIN_PROBE] SD(33): pd=%d pu=%d | SCK(32): pd=%d | WS(21): pd=%d\n",
                sdPd, sdPu, sckPd, wsPd);
  initMic();
}

void handleSerialCommands() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n') {
      serialCmdBuffer.trim();
      serialCmdBuffer.toLowerCase();
      if (serialCmdBuffer == "mic") runMicSelfTest();
      else if (serialCmdBuffer == "probe") probeMicPinsElectrical();
      else if (serialCmdBuffer == "spk") runSpeakerSelfTest();
      else if (serialCmdBuffer == "start") { pttWasManual = true; startMicStream(); }
      else if (serialCmdBuffer == "stop") stopMicStream();
      else if (serialCmdBuffer == "cute" && wsConnected) {
        Serial.println("[WS] Requesting cute voice from Render...");
        wsSendText(String("{\"type\":\"cute_voice\",\"deviceId\":\"") + DEVICE_ID +
                   "\",\"language\":\"" + VIBEY_LANGUAGE + "\"}");
      } else if (serialCmdBuffer.startsWith("vol ")) {
        setSpeakerVolume(serialCmdBuffer.substring(4).toInt(), true);
      } else if (serialCmdBuffer == "status") printStatus();
      serialCmdBuffer = "";
    } else if (c != '\r' && serialCmdBuffer.length() < 64) {
      serialCmdBuffer += c;
    }
  }
}

void setup() {
  Serial.begin(SERIAL_BAUD);
  delay(200);
  Serial.println();
  Serial.printf("=== Vibey Wi-Fi WS Robot (%s) ===\n", FIRMWARE_VERSION);

  vibeyPrefs.begin("vibey", true);
  speakerVolumePct = vibeyPrefs.getUChar("vol", 100);
  vibeyPrefs.end();
  if (speakerVolumePct > 100) speakerVolumePct = 100;

  pinMode(PIN_BOOT_PTT, INPUT_PULLUP);
  pinMode(PIN_EXT_PTT, INPUT_PULLUP);

  setupPwmPin(PIN_ONBOARD_LED);
  setupPwmPin(PIN_ANTENNA_LEFT);
  setupPwmPin(PIN_ANTENNA_RIGHT);

  initSpeaker(I2S_SPK_HW_RATE);
  runSpeakerSelfTest();

  probeMicPinsElectrical();
  runMicSelfTest();

  if (!isConfigReady()) {
    configWarningPrinted = true;
    Serial.println("[CONFIG] Fill Wi-Fi SSID, Render host & device token in secrets.h to connect over Wi-Fi.");
  } else {
    ensureWifi();
  }
  printStatus();
}

void loop() {
  handleSerialCommands();
  updateAntennaLeds();

  if (!isConfigReady()) {
    delay(5);
    return;
  }

  ensureWifi();
  if (WiFi.status() == WL_CONNECTED && !wsConnected) {
    unsigned long now = millis();
    if (lastWsTry == 0 || now - lastWsTry >= WS_RETRY_MS) {
      lastWsTry = now;
      wsConnect();
    }
  }

  if (wsConnected) {
    wsPollIncoming();

    bool pttHeld = (digitalRead(PIN_BOOT_PTT) == LOW) || (digitalRead(PIN_EXT_PTT) == LOW);
    if (pttHeld && !isStreamingMic && !isPlayingAudio) {
      delay(25);
      if ((digitalRead(PIN_BOOT_PTT) == LOW) || (digitalRead(PIN_EXT_PTT) == LOW)) {
        pttWasManual = false;
        startMicStream();
      }
    } else if (!pttHeld && isStreamingMic && !pttWasManual) {
      stopMicStream();
    }

    pumpMicStream();

    if (!isStreamingMic && !isPlayingAudio && millis() - lastHeartbeat >= HEARTBEAT_MS) {
      lastHeartbeat = millis();
      wsSendText(String("{\"type\":\"heartbeat\",\"deviceId\":\"") + DEVICE_ID +
                 "\",\"firmware\":\"" + FIRMWARE_VERSION + "\"}");
    }
  }
}
