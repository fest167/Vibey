/*
 * Vibey Physical Companion Firmware — DOIT ESP32 DEVKIT V1
 *
 * Arduino IDE Settings:
 *   Board:           DOIT ESP32 DEVKIT V1
 *   Port:            COM9 (or COM5 if using CH340)
 *   Upload Speed:    115200
 *   Flash Frequency: 80MHz
 *   Flash Mode:      QIO
 *
 * Hardware Pinout (DOIT ESP32 DEVKIT V1):
 *   GPIO 2   -> Onboard Blue LED (mirrors Vibey antenna state automatically)
 *   GPIO 16  -> Left Antenna LED (+ 220 ohm resistor to GND) [optional]
 *   GPIO 17  -> Right Antenna LED (+ 220 ohm resistor to GND) [optional]
 *   GPIO 0   -> Onboard BOOT button (press to send "poke" to Vibey)
 *   GPIO 13  -> Capacitive Tummy Touch Sensor (T4, optional wire/foil pad)
 *   GPIO 14  -> Push-to-Talk Mic Button (connect to GND) [optional]
 *   GPIO 27  -> Cute Voice Button (connect to GND) [optional]
 *
 * Zero external Arduino libraries required!
 */

#include <Arduino.h>

// ---------------- Pin Definitions ----------------
#define PIN_ONBOARD_LED    2
#define PIN_ANTENNA_LEFT   16
#define PIN_ANTENNA_RIGHT  17

#define PIN_POKE_BUTTON    0    // Built-in BOOT button on DOIT ESP32 DEVKIT V1
#define PIN_POKE_TOUCH     13   // Capacitive Touch T4
#define PIN_MIC_BUTTON     14
#define PIN_CUTE_BUTTON    27

// ---------------- Device Identity ----------------
static const char* DEVICE_ID = "vibey-esp32-01";
static const char* FIRMWARE_VERSION = "2.0.0";
static const unsigned long SERIAL_BAUD = 115200;

// ---------------- PWM Setup (ESP32 Core v2 & v3 compatible) ----------------
static const int PWM_FREQ = 5000;
static const int PWM_RES  = 8;

#if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
void setupPwmPin(uint8_t pin) {
  ledcAttach(pin, PWM_FREQ, PWM_RES);
}
void writePwmPin(uint8_t pin, uint8_t value) {
  ledcWrite(pin, value);
}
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
bool isSpeaking = false;
bool isListening = false;
unsigned long talkPulseCount = 0;
unsigned long flashOverrideUntil = 0;
unsigned long lastHeartbeatMs = 0;
String serialRxBuffer = "";

// Button debounce state
struct ButtonTracker {
  uint8_t pin;
  bool lastStable;
  bool lastReading;
  unsigned long lastChangeMs;
};

ButtonTracker btnPoke = { PIN_POKE_BUTTON, HIGH, HIGH, 0 };
ButtonTracker btnMic  = { PIN_MIC_BUTTON,  HIGH, HIGH, 0 };
ButtonTracker btnCute = { PIN_CUTE_BUTTON, HIGH, HIGH, 0 };

unsigned long touchBaseline = 0;
unsigned long lastTouchTriggerMs = 0;
bool touchActive = false;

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

bool extractJsonBool(const String& json, const char* key, bool fallback) {
  String needle = String("\"") + key + "\":";
  int start = json.indexOf(needle);
  if (start < 0) return fallback;
  start += needle.length();
  while (start < (int)json.length() && json[start] == ' ') start++;
  if (json.startsWith("true", start)) return true;
  if (json.startsWith("false", start)) return false;
  return fallback;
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

void handleSerialLine(const String& line) {
  if (!line.startsWith("{")) return;

  String msgType = extractJsonString(line, "type");
  if (msgType == "ping") {
    flashOverrideUntil = millis() + 650;
    sendEventJson("pong");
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
    }
    else if (patternStr == "sleep_dim") currentPattern = PATTERN_SLEEP_DIM;
    else currentPattern = PATTERN_SOFT_PULSE;

    int b = extractJsonInt(line, "brightness", 140);
    targetBrightness = (uint8_t)constrain(b, 0, 255);
    isSpeaking = extractJsonBool(line, "isSpeaking", false);
    isListening = extractJsonBool(line, "isListening", false);
    talkPulseCount = (unsigned long)extractJsonInt(line, "talkPulse", (int)talkPulseCount);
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
    } else if (c != '\r') {
      if (serialRxBuffer.length() < 1024) {
        serialRxBuffer += c;
      }
    }
  }
}

bool checkButtonPressed(ButtonTracker& btn) {
  bool reading = digitalRead(btn.pin);
  unsigned long now = millis();
  if (reading != btn.lastReading) {
    btn.lastChangeMs = now;
    btn.lastReading = reading;
  }
  if ((now - btn.lastChangeMs) > 45 && reading != btn.lastStable) {
    btn.lastStable = reading;
    if (reading == LOW) {
      return true;
    }
  }
  return false;
}

void pollInputs() {
  if (checkButtonPressed(btnPoke)) {
    flashOverrideUntil = millis() + 700;
    sendEventJson("poke");
  }
  if (checkButtonPressed(btnMic)) {
    sendEventJson("mic_toggle");
  }
  if (checkButtonPressed(btnCute)) {
    flashOverrideUntil = millis() + 700;
    sendEventJson("play_cute_voice");
  }

  // Capacitive touch on GPIO 13 (triggers only if a pad/wire drops reading well below baseline)
  if (touchBaseline > 20) {
    uint16_t val = touchRead(PIN_POKE_TOUCH);
    bool pressed = (val > 0 && val < (touchBaseline * 60) / 100);
    unsigned long now = millis();
    if (pressed && !touchActive && (now - lastTouchTriggerMs) > 800) {
      touchActive = true;
      lastTouchTriggerMs = now;
      flashOverrideUntil = now + 700;
      sendEventJson("poke");
    } else if (!pressed) {
      touchActive = false;
    }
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

void setup() {
  Serial.begin(SERIAL_BAUD);
  Serial.setTimeout(50);

  pinMode(PIN_POKE_BUTTON, INPUT_PULLUP);
  pinMode(PIN_MIC_BUTTON, INPUT_PULLUP);
  pinMode(PIN_CUTE_BUTTON, INPUT_PULLUP);

  setupPwmPin(PIN_ONBOARD_LED);
  setupPwmPin(PIN_ANTENNA_LEFT);
  setupPwmPin(PIN_ANTENNA_RIGHT);

  // Calibrate capacitive touch baseline
  unsigned long sum = 0;
  for (int i = 0; i < 8; i++) {
    sum += touchRead(PIN_POKE_TOUCH);
    delay(10);
  }
  touchBaseline = sum / 8;

  delay(200);
  sendEventJson("hello");
  lastHeartbeatMs = millis();
}

void loop() {
  pollSerial();
  pollInputs();
  updateAntennaLeds();

  unsigned long now = millis();
  if (now - lastHeartbeatMs >= 5000) {
    lastHeartbeatMs = now;
    sendEventJson("heartbeat");
  }
}
