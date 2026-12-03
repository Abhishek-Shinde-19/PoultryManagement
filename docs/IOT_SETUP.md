# ESP32 and SHT31 setup

## Hardware

- ESP32 development board.
- SHT31 temperature and relative humidity sensor on I²C (default address `0x44`).
- Stable Wi-Fi connection and an HTTPS reachable Shivratna API deployment.

## Configure

1. Create an active shed and register a device through the authenticated `POST /api/iot/devices` endpoint. Supply age ranges and temperature/humidity limits from farm/veterinary guidance. There are no baked-in universal limits.
2. Copy the one-time device token from the API response into a local copy of `iot/esp32/sensor_monitor.ino`. Add the device ID, Wi-Fi credentials, HTTPS API host and trusted root CA certificate.
3. Install the Adafruit SHT31 Arduino library and upload the sketch. The device posts one reading per minute with its device token in `X-Device-Token`.
4. Inspect `/api/iot/readings` or the connected dashboard. Readings identify their source; development simulations are visually distinguishable and have `simulated: true`.

Never place user JWTs in the firmware. Device tokens are separate, stored hashed by the API and shown once at registration. Rotate a lost token by disabling the device and registering a replacement. Use TLS certificate validation; do not replace it with an insecure certificate bypass.

The first release is monitoring-only. It does not switch fans, cooling pads, motors or other poultry equipment.
