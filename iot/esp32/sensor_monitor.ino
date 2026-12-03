#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_SHT31.h>
#include <time.h>

// Configure these locally. Do not commit real farm Wi-Fi or device credentials.
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* API_BASE_URL = "https://YOUR_API_HOST/api";
const char* DEVICE_ID = "DEVICE_ID_FROM_SETUP";
const char* DEVICE_TOKEN = "DEVICE_TOKEN_SHOWN_ONCE";
// Paste your server's trusted root CA certificate here for HTTPS validation.
static const char ROOT_CA_CERT[] PROGMEM = R"CERT(
-----BEGIN CERTIFICATE-----
PASTE_TRUSTED_ROOT_CA_CERTIFICATE_HERE
-----END CERTIFICATE-----
)CERT";

Adafruit_SHT31 sht31 = Adafruit_SHT31();
unsigned long lastPost = 0;
const unsigned long POST_INTERVAL_MS = 60000;

String utcTimestamp() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo, 1000)) return "";
  char buffer[25];
  strftime(buffer, sizeof(buffer), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  return String(buffer);
}

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
}

void postReading(float temperatureC, float humidityPercent) {
  if (WiFi.status() != WL_CONNECTED) return;
  const String timestamp = utcTimestamp();
  if (timestamp.length() == 0) return;
  WiFiClientSecure client;
  client.setCACert(ROOT_CA_CERT);
  HTTPClient http;
  const String endpoint = String(API_BASE_URL) + "/iot/devices/" + DEVICE_ID + "/readings";
  if (!http.begin(client, endpoint)) return;
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Token", DEVICE_TOKEN);
  const String body = String("{\"temperatureC\":") + String(temperatureC, 2) +
                      ",\"humidityPercent\":" + String(humidityPercent, 2) +
                      ",\"timestamp\":\"" + timestamp + "\"}";
  const int status = http.POST(body);
  Serial.printf("Reading sent; API status %d\n", status);
  http.end();
}

void setup() {
  Serial.begin(115200);
  Wire.begin();
  if (!sht31.begin(0x44)) { Serial.println("SHT31 sensor not found"); while (true) delay(1000); }
  connectWiFi();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (millis() - lastPost >= POST_INTERVAL_MS) {
    lastPost = millis();
    const float temperatureC = sht31.readTemperature();
    const float humidityPercent = sht31.readHumidity();
    if (!isnan(temperatureC) && !isnan(humidityPercent)) postReading(temperatureC, humidityPercent);
    else Serial.println("Invalid SHT31 reading; skipped");
  }
  delay(100);
}
