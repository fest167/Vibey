/*
 * Vibey Physical AI Companion — 100% USB Serial Speaker Firmware (ESP32 Core 3.x)
 *
 * Bidirectional framed USB Serial protocol (115200 baud, G.711 u-law 8 kHz):
 *   - Device identity: "vibey-robo-01"
 *   - Handshake:       ESP32 sends "hello" -> Bridge replies "hello_ack"
 *   - Heartbeat:       ESP32 sends "heartbeat" every 5s
 *   - Audio streaming: "spk_start" (mode:"ulaw" or "bin") -> checksummed 5-byte binary frames -> zero-length end frame
 *   - Legacy fallback: "spk_chunk" (seq, len, crc16, base64 PCM) -> "spk_end"
 *   - Acknowledgements: "spk_ack" / "spk_error" / "spk_done"
 *
 * Arduino IDE Settings:
 *   Board:           DOIT ESP32 DEVKIT V1
 *   Port:            COM9 (or COM5)
 *   Upload Speed:    115200
 *   Flash Frequency: 80MHz
 *   Flash Mode:      DIO (or QIO)
 *
 * Pinout:
 *   [MAX98357A Speaker Amp]
 *     VIN  -> 5V
 *     GND  -> GND
 *     BCLK -> GPIO 26
 *     LRC  -> GPIO 25
 *     DIN  -> GPIO 22
 *
 *   [LEDs]
 *     GPIO 2  -> Onboard Blue LED
 *     GPIO 16 -> Left Antenna LED (+ 220 ohm resistor to GND) [optional]
 *     GPIO 17 -> Right Antenna LED (+ 220 ohm resistor to GND) [optional]
 *
 * Zero third-party Arduino libraries required!
 */

#include <Arduino.h>
#include <ESP_I2S.h>
#include <mbedtls/base64.h>
#include <math.h>
#include <string.h>

// ---------------- Device Identity & Serial ----------------
static const char* DEVICE_ID           = "vibey-robo-01";
static const char* FIRMWARE_VERSION    = "5.3.0-usb-ulaw";
static const unsigned long SERIAL_BAUD = 115200;

// ---------------- Pin Definitions ----------------
#define PIN_ONBOARD_LED    2
#define PIN_ANTENNA_LEFT   16
#define PIN_ANTENNA_RIGHT  17

#define I2S_SPK_BCLK       26
#define I2S_SPK_LRC        25
#define I2S_SPK_DIN        22

static const uint32_t I2S_HW_RATE       = 44100; // Exact verified MAX98357A clock rate
static const uint32_t DEFAULT_SPK_RATE  = 8000;  // 8 kHz G.711 u-law = 8 KB/s (clean at 115200 baud)
static const float SPEAKER_GAIN         = 1.25f;
static const uint8_t FRAME_SYNC_0       = 0xAA;
static const uint8_t FRAME_SYNC_1       = 0x55;
static const uint8_t FRAME_CHK_MASK     = 0x5A;
static const int PWM_FREQ               = 5000;
static const int PWM_RES                = 8;
static const unsigned long HEARTBEAT_MS = 5000;

// ---------------- State & I2S ----------------
enum AntennaPattern {
  PATTERN_SOFT_PULSE,
  PATTERN_LISTENING_GLOW,
  PATTERN_THINKING_CHASE,
  PATTERN_TALK_BLINK,
  PATTERN_HAPPY_FLASH,
  PATTERN_SLEEP_DIM
};

I2SClass i2sSpk;
bool speakerInitialized           = false;
uint32_t currentSpkRate           = 0;
uint32_t streamInRate             = DEFAULT_SPK_RATE;
int16_t prevInSample              = 0;
float resamplePhase               = 0.0f;
AntennaPattern currentPattern     = PATTERN_SOFT_PULSE;
uint8_t targetBrightness          = 140;
bool isSpeakerPlaying             = false;
bool binaryAudioMode              = false;
bool ulawAudioMode                = false;
bool handshakeDone                = false;
int32_t expectedSeq               = 0;
unsigned long talkPulseCount      = 0;
unsigned long flashOverrideUntil  = 0;
unsigned long lastHeartbeatMs     = 0;
String serialRxBuffer             = "";

uint8_t spkPcmDecode[2048];
int16_t spkStereoOut[1024 * 2];
int16_t ulawLut[256];

// ---------------- Explicit Forward Declarations ----------------
void initUlawLut();
void setupPwmPin(uint8_t pin);
void writePwmPin(uint8_t pin, uint8_t value);
String extractJsonString(const String& json, const char* key);
int extractJsonInt(const String& json, const char* key, int fallback);
uint16_t computeCrc16(const uint8_t* data, size_t len);
void applyPatternName(const String& patternStr);
void sendEventJson(const char* eventType);
bool initSpeaker(uint32_t sampleRate);
void writeI2sAll(const uint8_t* data, size_t lenBytes);
void writeI2sSilence(uint32_t durationMs);
void playToneHz(float frequencyHz, uint32_t durationMs, int16_t amplitude);
void runAudioSelfTest();
void playMonoSample(int16_t curSample, int16_t* outBuf, size_t& outCount, float step);
void playMonoPcm(const uint8_t* data, size_t len);
void playUlawSamples(const uint8_t* data, size_t len);
bool readByteWithTimeout(uint8_t& outByte, unsigned long timeoutMs);
void handleSerialLine(const String& line);
void pollSerial();
void updateAntennaLeds();

void initUlawLut() {
  for (int i = 0; i < 256; i++) {
    uint8_t u = (uint8_t)(~i);
    int t = ((u & 0x0F) << 3) + 0x84;
    t <<= ((u & 0x70) >> 4);
    ulawLut[i] = (int16_t)((u & 0x80) ? (0x84 - t) : (t - 0x84));
  }
}

// ---------------- PWM Helpers (ESP32 Core 3) ----------------
void setupPwmPin(uint8_t pin) {
  ledcAttach(pin, PWM_FREQ, PWM_RES);
}

void writePwmPin(uint8_t pin, uint8_t value) {
  ledcWrite(pin, value);
}

// ---------------- Lightweight JSON & CRC16 Helpers ----------------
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

uint16_t computeCrc16(const uint8_t* data, size_t len) {
  uint16_t crc = 0xFFFF;
  for (size_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (int j = 0; j < 8; j++) {
      if (crc & 1) crc = (crc >> 1) ^ 0xA001;
      else crc >>= 1;
    }
  }
  return crc;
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

void sendEventJson(const char* eventType) {
  Serial.print("{\"type\":\"");
  Serial.print(eventType);
  Serial.print("\",\"deviceId\":\"");
  Serial.print(DEVICE_ID);
  Serial.print("\",\"firmware\":\"");
  Serial.print(FIRMWARE_VERSION);
  Serial.println("\"}");
}

// ---------------- Native Core 3 ESP_I2S Speaker ----------------
bool initSpeaker(uint32_t sampleRate) {
  if (speakerInitialized && currentSpkRate == sampleRate) {
    return true;
  }
  if (speakerInitialized) {
    i2sSpk.end();
    speakerInitialized = false;
  }

  i2sSpk.setPins(
    I2S_SPK_BCLK, // GPIO 26
    I2S_SPK_LRC,  // GPIO 25
    I2S_SPK_DIN   // GPIO 22
  );

  if (!i2sSpk.begin(
    I2S_MODE_STD,
    sampleRate,
    I2S_DATA_BIT_WIDTH_16BIT,
    I2S_SLOT_MODE_STEREO
  )) {
    Serial.printf("{\"type\":\"spk_error\",\"seq\":-1,\"reason\":\"I2S init failed at %lu Hz\"}\n",
                  (unsigned long)sampleRate);
    return false;
  }

  speakerInitialized = true;
  currentSpkRate = sampleRate;
  return true;
}

void writeI2sAll(const uint8_t* data, size_t lenBytes) {
  if (!speakerInitialized || lenBytes == 0) return;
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
  if (!speakerInitialized || currentSpkRate == 0) return;
  int16_t zeros[256 * 2];
  memset(zeros, 0, sizeof(zeros));
  uint32_t totalFrames = (currentSpkRate * durationMs) / 1000;
  while (totalFrames > 0) {
    uint32_t batch = (totalFrames > 256) ? 256 : totalFrames;
    writeI2sAll((const uint8_t*)zeros, batch * 4);
    totalFrames -= batch;
  }
}

void playToneHz(float frequencyHz, uint32_t durationMs, int16_t amplitude) {
  if (!speakerInitialized || currentSpkRate == 0) return;
  int16_t stereo[256 * 2];
  uint32_t totalFrames = (currentSpkRate * durationMs) / 1000;
  uint32_t frameIdx = 0;

  while (frameIdx < totalFrames) {
    uint32_t batch = totalFrames - frameIdx;
    if (batch > 256) batch = 256;

    for (uint32_t i = 0; i < batch; i++) {
      float t = (float)(frameIdx + i) / (float)currentSpkRate;
      int16_t s = (int16_t)(sinf(2.0f * PI * frequencyHz * t) * (float)amplitude);
      stereo[i * 2] = s;
      stereo[i * 2 + 1] = s;
    }

    writeI2sAll((const uint8_t*)stereo, batch * 4);
    frameIdx += batch;
  }
}

void runAudioSelfTest() {
  playToneHz(350.0f, 180, 9000);
  writeI2sSilence(60);
  playToneHz(1400.0f, 180, 9000);
  writeI2sSilence(60);
  playToneHz(523.25f, 120, 9000);
  writeI2sSilence(25);
  playToneHz(659.25f, 120, 9000);
  writeI2sSilence(25);
  playToneHz(783.99f, 180, 9500);
  writeI2sSilence(120);
}

inline void playMonoSample(int16_t curSample, int16_t* outBuf, size_t& outCount, float step) {
  float delta = (float)(curSample - prevInSample);
  while (resamplePhase < 1.0f) {
    float interp = (float)prevInSample + delta * resamplePhase;
    int32_t val = (int32_t)(interp * SPEAKER_GAIN);
    int16_t scaled = (int16_t)constrain(val, -32768, 32767);
    outBuf[outCount * 2] = scaled;
    outBuf[outCount * 2 + 1] = scaled;
    outCount++;
    if (outCount >= 1024) {
      writeI2sAll((const uint8_t*)outBuf, outCount * 4);
      outCount = 0;
    }
    resamplePhase += step;
  }
  resamplePhase -= 1.0f;
  prevInSample = curSample;
}

void playMonoPcm(const uint8_t* data, size_t len) {
  if (!isSpeakerPlaying || len < 2) return;
  size_t totalSamples = len / 2;
  const float step = (float)streamInRate / (float)I2S_HW_RATE;
  size_t outCount = 0;

  for (size_t i = 0; i < totalSamples; i++) {
    int16_t curSample = (int16_t)(data[i * 2] | (data[i * 2 + 1] << 8));
    playMonoSample(curSample, spkStereoOut, outCount, step);
  }

  if (outCount > 0) {
    writeI2sAll((const uint8_t*)spkStereoOut, outCount * 4);
  }
}

void playUlawSamples(const uint8_t* data, size_t len) {
  if (!isSpeakerPlaying || len == 0) return;
  const float step = (float)streamInRate / (float)I2S_HW_RATE;
  size_t outCount = 0;

  for (size_t i = 0; i < len; i++) {
    playMonoSample(ulawLut[data[i]], spkStereoOut, outCount, step);
  }

  if (outCount > 0) {
    writeI2sAll((const uint8_t*)spkStereoOut, outCount * 4);
  }
}

bool readByteWithTimeout(uint8_t& outByte, unsigned long timeoutMs) {
  unsigned long startMs = millis();
  while (Serial.available() <= 0) {
    if (millis() - startMs >= timeoutMs) return false;
    updateAntennaLeds();
    delay(1);
  }
  int v = Serial.read();
  if (v < 0) return false;
  outByte = (uint8_t)v;
  return true;
}

// ---------------- USB Serial Protocol ----------------
void handleSerialLine(const String& line) {
  if (!line.startsWith("{")) return;
  String msgType = extractJsonString(line, "type");

  if (msgType == "hello_ack") {
    handshakeDone = true;
    flashOverrideUntil = millis() + 350;
    return;
  }

  if (msgType == "ping") {
    flashOverrideUntil = millis() + 650;
    sendEventJson("pong");
    return;
  }

  if (msgType == "spk_start") {
    String mode = extractJsonString(line, "mode");
    streamInRate = (uint32_t)constrain(extractJsonInt(line, "sampleRate", DEFAULT_SPK_RATE), 8000, 48000);
    ulawAudioMode = (mode == "ulaw");
    binaryAudioMode = ulawAudioMode || (mode == "bin");
    if (initSpeaker(I2S_HW_RATE)) {
      isSpeakerPlaying = true;
      expectedSeq = 0;
      prevInSample = 0;
      resamplePhase = 0.0f;
      currentPattern = PATTERN_TALK_BLINK;
      targetBrightness = 255;
      writeI2sSilence(40);
    }
    return;
  }

  if (msgType == "spk_chunk") {
    if (!isSpeakerPlaying) return;
    int seq = extractJsonInt(line, "seq", -1);
    int expectedLen = extractJsonInt(line, "len", -1);
    int expectedCrc = extractJsonInt(line, "crc", -1);
    String b64 = extractJsonString(line, "data");

    if (b64.length() == 0) {
      Serial.printf("{\"type\":\"spk_error\",\"seq\":%d,\"reason\":\"empty_data\"}\n", seq);
      return;
    }

    size_t decodedLen = 0;
    int rc = mbedtls_base64_decode(spkPcmDecode, sizeof(spkPcmDecode), &decodedLen,
                                   (const unsigned char*)b64.c_str(), b64.length());
    if (rc != 0) {
      Serial.printf("{\"type\":\"spk_error\",\"seq\":%d,\"reason\":\"base64_decode_failed\"}\n", seq);
      return;
    }

    if (expectedLen > 0 && (int)decodedLen != expectedLen) {
      Serial.printf("{\"type\":\"spk_error\",\"seq\":%d,\"reason\":\"length_mismatch\"}\n", seq);
      return;
    }

    if (expectedCrc >= 0) {
      uint16_t actualCrc = computeCrc16(spkPcmDecode, decodedLen);
      if ((int)actualCrc != expectedCrc) {
        Serial.printf("{\"type\":\"spk_error\",\"seq\":%d,\"reason\":\"crc_mismatch\"}\n", seq);
        return;
      }
    }

    playMonoPcm(spkPcmDecode, decodedLen);
    if (seq >= 0) {
      expectedSeq = seq + 1;
    }
    return;
  }

  if (msgType == "spk_end") {
    if (isSpeakerPlaying) {
      writeI2sSilence(60);
      isSpeakerPlaying = false;
      binaryAudioMode = false;
      ulawAudioMode = false;
      sendEventJson("spk_done");
    }
    currentPattern = PATTERN_SOFT_PULSE;
    targetBrightness = 140;
    return;
  }

  if (msgType == "state") {
    String pat = extractJsonString(line, "pattern");
    if (pat.length() > 0) applyPatternName(pat);
    targetBrightness = (uint8_t)constrain(extractJsonInt(line, "brightness", 140), 0, 255);
    talkPulseCount = (unsigned long)extractJsonInt(line, "talkPulse", (int)talkPulseCount);
  }
}

void pollSerial() {
  if (isSpeakerPlaying && binaryAudioMode) {
    unsigned long lastDataMs = millis();
    uint8_t prevByte = 0;
    while (isSpeakerPlaying && binaryAudioMode) {
      if (Serial.available() <= 0) {
        if (millis() - lastDataMs > 3000) {
          // Timeout safety so ESP32 never gets stuck in binary mode
          writeI2sSilence(40);
          isSpeakerPlaying = false;
          binaryAudioMode = false;
          ulawAudioMode = false;
          currentPattern = PATTERN_SOFT_PULSE;
          targetBrightness = 140;
          sendEventJson("spk_done");
          break;
        }
        updateAntennaLeds();
        delay(1);
        continue;
      }

      uint8_t b = (uint8_t)Serial.read();
      if (!(prevByte == FRAME_SYNC_0 && b == FRAME_SYNC_1)) {
        prevByte = b;
        continue;
      }
      prevByte = 0;

      uint8_t lenLo = 0, lenHi = 0, hdrChk = 0;
      if (!readByteWithTimeout(lenLo, 300) ||
          !readByteWithTimeout(lenHi, 300) ||
          !readByteWithTimeout(hdrChk, 300)) {
        continue;
      }

      uint8_t expectedChk = (uint8_t)((lenLo ^ lenHi ^ FRAME_CHK_MASK) & 0xFF);
      if (hdrChk != expectedChk) {
        continue; // Corrupted header; resync safely on next 0xAA 0x55
      }

      uint16_t frameLen = (uint16_t)lenLo | ((uint16_t)lenHi << 8);
      if (frameLen == 0) {
        writeI2sSilence(60);
        isSpeakerPlaying = false;
        binaryAudioMode = false;
        ulawAudioMode = false;
        currentPattern = PATTERN_SOFT_PULSE;
        targetBrightness = 140;
        sendEventJson("spk_done");
        break;
      }

      if (frameLen > sizeof(spkPcmDecode) || (!ulawAudioMode && (frameLen & 1U) != 0)) {
        continue;
      }

      size_t got = Serial.readBytes(spkPcmDecode, frameLen);
      if (got > 0) {
        lastDataMs = millis();
        if (ulawAudioMode) {
          playUlawSamples(spkPcmDecode, got);
        } else {
          playMonoPcm(spkPcmDecode, got & ~((size_t)1));
        }
      }
      updateAntennaLeds();
    }
    return;
  }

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

// ---------------- LEDs ----------------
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

void setup() {
  initUlawLut();
  Serial.setRxBufferSize(16384);
  Serial.begin(SERIAL_BAUD);
  Serial.setTimeout(500);

  setupPwmPin(PIN_ONBOARD_LED);
  setupPwmPin(PIN_ANTENNA_LEFT);
  setupPwmPin(PIN_ANTENNA_RIGHT);

  if (initSpeaker(I2S_HW_RATE)) {
    runAudioSelfTest();
  }

  delay(150);
  sendEventJson("hello");
  lastHeartbeatMs = millis();
}

void loop() {
  pollSerial();
  updateAntennaLeds();

  unsigned long now = millis();
  if (!isSpeakerPlaying && now - lastHeartbeatMs >= HEARTBEAT_MS) {
    lastHeartbeatMs = now;
    sendEventJson("heartbeat");
  }
}
