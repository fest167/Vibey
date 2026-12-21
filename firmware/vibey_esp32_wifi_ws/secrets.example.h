#pragma once

// Copy this file to secrets.h and fill in your values.
// Never commit secrets.h to Git.

// 2.4 GHz Wi-Fi / Mobile Hotspot (ESP32 does NOT support 5 GHz Wi-Fi)
#define VIBEY_WIFI_SSID       ""
#define VIBEY_WIFI_PASSWORD   ""

// Render WebSocket Audio Server (hostname ONLY, without https:// or wss://)
// Example: "vibey-ws-audio.onrender.com"
#define VIBEY_WS_HOST         ""
#define VIBEY_WS_PORT         443
#define VIBEY_WS_PATH         "/ws/audio"
#define VIBEY_WS_USE_TLS      true   // true for Render (wss://), false for local ws:// test

// Must match VIBEY_DEVICE_TOKEN set in your Render Web Service environment variables
#define VIBEY_DEVICE_TOKEN    ""

// "en" (English) or "ml" (Malayalam)
#define VIBEY_LANGUAGE        "en"
