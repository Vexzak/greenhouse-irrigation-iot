# IoT Greenhouse Environment Monitoring and Automated Irrigation System

A complete IoT solution for monitoring and controlling greenhouse environmental conditions using a Raspberry Pi, DHT22 sensor, and a real-time web dashboard. The system automatically controls irrigation and provides visual feedback through an RGB LED while streaming live data to a modern React-based dashboard via MQTT.

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Hardware Components](#hardware-components)
- [System Architecture](#system-architecture)
- [Installation Guide](#installation-guide)
- [Configuration](#configuration)
- [Running the System](#running-the-system)
- [Dashboard Features](#dashboard-features)
- [MQTT Topics](#mqtt-topics)
- [Troubleshooting](#troubleshooting)
- [Optional Enhancements](#optional-enhancements)

## 🌿 Project Overview

This IoT Greenhouse system integrates hardware sensors and actuators with a web-based monitoring dashboard. The Raspberry Pi continuously monitors temperature and humidity, automatically controls a water pump for irrigation, and displays system status through an RGB LED. All data is transmitted in real-time via MQTT to a responsive web dashboard accessible from any device.

**Key Features:**
- Real-time temperature and humidity monitoring
- Automatic irrigation control based on environmental thresholds
- Visual status indication via RGB LED
- Web-based dashboard with live gauges and charts
- Activity logging and alert system
- Manual pump override capability
- Historical data visualization

## ⚙️ Hardware Components

### Required Components

| Component | Specification | GPIO Pin | Purpose |
|-----------|---------------|----------|---------|
| Raspberry Pi | 3B+ or newer | - | Main controller |
| DHT22 Sensor | Temperature & Humidity | GPIO 4 | Environmental monitoring |
| Water Pump | 5-12V DC | GPIO 17 (via relay) | Irrigation control |
| Relay Module | 5V, single channel | GPIO 17 | Pump switching |
| RGB LED | Common cathode | GPIO 27, 22, 23 | Status indication |
| Resistors | 220Ω (3x) | - | LED current limiting |
| Breadboard & Jumper Wires | - | - | Connections |
| Power Supply | 5V/2A minimum | - | System power |

### Optional Components

- Moisture sensor for soil moisture detection
- Additional relay modules for multiple pumps
- Temperature/humidity sensor for outdoor reference
- Buzzer for audio alerts

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Web Dashboard (React)                     │
│  • Temperature & Humidity Gauges                             │
│  • Real-time Charts                                          │
│  • System Status Display                                     │
│  • Activity Log                                              │
│  • Manual Pump Control                                       │
└────────────────────┬────────────────────────────────────────┘
                     │ WebSocket (MQTT)
                     ▼
┌─────────────────────────────────────────────────────────────┐
│          MQTT Broker (Mosquitto on Raspberry Pi)             │
│  • TCP Port 1883 (Backend)                                   │
│  • WebSocket Port 9001 (Frontend)                            │
└────────────────────┬────────────────────────────────────────┘
                     │ MQTT Topics
                     ▼
┌─────────────────────────────────────────────────────────────┐
│         Raspberry Pi Controller (Python Script)              │
│  • DHT22 Sensor Reading                                      │
│  • Environmental Logic                                       │
│  • Pump & LED Control                                        │
│  • Data Publishing                                           │
└────────────────────┬────────────────────────────────────────┘
                     │ GPIO Control
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Hardware Actuators & Sensors                    │
│  • DHT22 Sensor (GPIO 4)                                     │
│  • Water Pump Relay (GPIO 17)                                │
│  • RGB LED (GPIO 27, 22, 23)                                 │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Installation Guide

### Step 1: Prepare Raspberry Pi

Update system packages and install dependencies:

```bash
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y python3 python3-pip git mosquitto mosquitto-clients
```

### Step 2: Install Python Dependencies

Install required Python libraries for sensor reading and MQTT communication:

```bash
pip3 install Adafruit_DHT paho-mqtt RPi.GPIO
```

### Step 3: Configure Mosquitto MQTT Broker

Edit the Mosquitto configuration file to enable WebSocket support:

```bash
sudo nano /etc/mosquitto/mosquitto.conf
```

Add the following lines at the end of the file:

```conf
# Standard MQTT port
listener 1883
protocol mqtt

# WebSocket port for web dashboard
listener 9001
protocol websockets
```

Restart Mosquitto to apply changes:

```bash
sudo systemctl restart mosquitto
sudo systemctl enable mosquitto
```

Verify Mosquitto is running:

```bash
sudo systemctl status mosquitto
```

### Step 4: Set Up Raspberry Pi Controller

Clone or download the project files to your Raspberry Pi:

```bash
cd ~
git clone <repository-url> greenhouse-system
cd greenhouse-system
```

Make the Python script executable:

```bash
chmod +x raspberry_pi_controller.py
```

### Step 5: Set Up Web Dashboard

Install Node.js and dependencies on Raspberry Pi (or on a separate machine):

```bash
# On Raspberry Pi or development machine
cd iot-greenhouse-dashboard
npm install
# or
pnpm install
```

Build the dashboard for production:

```bash
npm run build
# or
pnpm build
```

## 🔌 Hardware Wiring Guide

### DHT22 Sensor Connection

Connect the DHT22 sensor to the Raspberry Pi:

```
DHT22 Pin 1 (VCC)   → Raspberry Pi 3.3V (Pin 1)
DHT22 Pin 2 (Data)  → Raspberry Pi GPIO 4 (Pin 7)
DHT22 Pin 3 (NC)    → Not connected
DHT22 Pin 4 (GND)   → Raspberry Pi GND (Pin 6)

Note: Add a 4.7kΩ pull-up resistor between Data and VCC
```

### Water Pump Relay Connection

Connect the relay module to control the water pump:

```
Relay VCC    → Raspberry Pi 5V (Pin 2)
Relay GND    → Raspberry Pi GND (Pin 6)
Relay IN     → Raspberry Pi GPIO 17 (Pin 11)
Relay NO     → Water pump positive wire
Relay COM    → 12V power supply positive
12V GND      → Water pump negative wire and Raspberry Pi GND
```

### RGB LED Connection

Connect the common cathode RGB LED:

```
Red LED Anode     → Raspberry Pi GPIO 27 (Pin 13) via 220Ω resistor
Green LED Anode   → Raspberry Pi GPIO 22 (Pin 15) via 220Ω resistor
Blue LED Anode    → Raspberry Pi GPIO 23 (Pin 16) via 220Ω resistor
LED Common Cathode → Raspberry Pi GND (Pin 6)
```

### GPIO Pin Reference

| Function | GPIO Pin | Physical Pin |
|----------|----------|--------------|
| DHT22 Data | GPIO 4 | Pin 7 |
| Pump Relay | GPIO 17 | Pin 11 |
| Red LED | GPIO 27 | Pin 13 |
| Green LED | GPIO 22 | Pin 15 |
| Blue LED | GPIO 23 | Pin 16 |
| GND | - | Pins 6, 9, 14, 20, 25, 30, 34, 39 |
| 3.3V | - | Pins 1, 17 |
| 5V | - | Pins 2, 4 |

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the project root to configure MQTT settings:

```bash
# MQTT Broker Configuration
MQTT_BROKER=localhost
MQTT_PORT=1883
MQTT_USERNAME=
MQTT_PASSWORD=

# Optional: For public access via Ngrok
NGROK_AUTHTOKEN=your_ngrok_token
```

### Environmental Thresholds

Edit `raspberry_pi_controller.py` to adjust environmental thresholds:

```python
TEMP_HIGH_THRESHOLD = 30      # Celsius - triggers cooling
TEMP_LOW_THRESHOLD = 15       # Celsius - triggers heating
HUMIDITY_LOW_THRESHOLD = 40   # Percentage - triggers irrigation
HUMIDITY_HIGH_THRESHOLD = 80  # Percentage - triggers ventilation
```

### Sensor Read Interval

Adjust how frequently the sensor is read:

```python
SENSOR_READ_INTERVAL = 10  # Read every 10 seconds
```

## 🚀 Running the System

### Start MQTT Broker

The MQTT broker should start automatically on boot. To manually start:

```bash
sudo systemctl start mosquitto
```

### Run the Raspberry Pi Controller

Start the Python controller script:

```bash
python3 ~/greenhouse-system/raspberry_pi_controller.py
```

To run as a background service, create a systemd service file:

```bash
sudo nano /etc/systemd/system/greenhouse-controller.service
```

Add the following content:

```ini
[Unit]
Description=IoT Greenhouse Controller
After=network.target mosquitto.service

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/greenhouse-system
ExecStart=/usr/bin/python3 /home/pi/greenhouse-system/raspberry_pi_controller.py
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable greenhouse-controller.service
sudo systemctl start greenhouse-controller.service
```

### Start the Web Dashboard

On your development machine or Raspberry Pi:

```bash
cd iot-greenhouse-dashboard

# Development mode
npm run dev
# or
pnpm dev

# Production mode
npm run build
npm run start
# or
pnpm build
pnpm start
```

The dashboard will be available at `http://localhost:3000`

### Configure Dashboard for Remote Broker

If running the dashboard on a different machine, update the MQTT broker URL in the dashboard settings. The default is `ws://localhost:9001`. Change it to your Raspberry Pi's IP address:

```
ws://192.168.1.100:9001
```

## 📡 MQTT Topics

The system uses the following MQTT topics for communication:

| Topic | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `greenhouse/sensor` | Publish | JSON | Temperature and humidity readings |
| `greenhouse/pump` | Publish | ON/OFF | Current pump status |
| `greenhouse/pump/control` | Subscribe | ON/OFF | Manual pump control command |
| `greenhouse/led` | Publish | RED/GREEN/YELLOW | LED status indicator |
| `greenhouse/logs` | Publish | String | System events and alerts |

### Example Payloads

**Sensor Data:**
```json
{
  "temperature": 24.5,
  "humidity": 65.3,
  "timestamp": "2026-05-06T12:30:45.123Z"
}
```

**Pump Status:**
```
ON
```

**LED Status:**
```
GREEN
```

## 📊 Dashboard Features

### Real-Time Gauges

- **Temperature Gauge:** Displays current temperature with color-coded ranges
- **Humidity Gauge:** Shows current humidity percentage with circular indicator

### System Status Panel

- **MQTT Connection:** Visual indicator of broker connection status
- **Water Pump:** Current status with manual ON/OFF controls
- **RGB LED:** Visual representation of system health status

### Environment Trends

- **Line Chart:** Historical temperature and humidity data (last 60 readings)
- **Range Statistics:** Min/max values for both metrics

### Activity Log

- **Event Logging:** Timestamped records of all system events
- **Alert Classification:** Info, warning, and error level categorization
- **Log Management:** Clear logs or view detailed history

## 🐛 Troubleshooting

### MQTT Connection Issues

**Problem:** Dashboard shows "Disconnected"

**Solution:**
1. Verify Mosquitto is running: `sudo systemctl status mosquitto`
2. Check firewall allows port 9001: `sudo ufw allow 9001`
3. Verify broker URL in dashboard settings
4. Check Mosquitto logs: `sudo tail -f /var/log/mosquitto/mosquitto.log`

### DHT Sensor Not Reading

**Problem:** Sensor returns "None" values

**Solution:**
1. Verify GPIO 4 connection and pull-up resistor (4.7kΩ)
2. Check sensor power supply (3.3V)
3. Test with: `python3 -c "import Adafruit_DHT; print(Adafruit_DHT.read_retry(Adafruit_DHT.DHT22, 4))"`
4. Replace sensor if consistently failing

### Pump Not Responding

**Problem:** Pump doesn't turn on despite commands

**Solution:**
1. Verify relay power connection (5V)
2. Check GPIO 17 connection
3. Test relay manually: `python3 -c "import RPi.GPIO as GPIO; GPIO.setmode(GPIO.BCM); GPIO.setup(17, GPIO.OUT); GPIO.output(17, GPIO.HIGH)"`
4. Verify pump power supply is connected
5. Check relay is not stuck or damaged

### LED Not Lighting

**Problem:** RGB LED doesn't change colors

**Solution:**
1. Verify GPIO connections (27, 22, 23)
2. Check 220Ω resistors are properly connected
3. Verify LED polarity (cathode to GND)
4. Test LED pins: `python3 -c "import RPi.GPIO as GPIO; GPIO.setmode(GPIO.BCM); GPIO.setup(27, GPIO.OUT); GPIO.output(27, GPIO.HIGH)"`

### High CPU Usage

**Problem:** Python script consuming excessive CPU

**Solution:**
1. Increase `SENSOR_READ_INTERVAL` in controller script
2. Check for infinite loops in logs
3. Restart the service: `sudo systemctl restart greenhouse-controller`

## 🌐 Public Access with Ngrok

To access the dashboard from outside your local network, use Ngrok:

### Install Ngrok

```bash
# Download and install Ngrok
wget https://bin.equinox.io/c/4VmDzA7iaHb/ngrok-stable-linux-arm.zip
unzip ngrok-stable-linux-arm.zip
sudo mv ngrok /usr/local/bin/
```

### Authenticate Ngrok

```bash
ngrok authtoken YOUR_AUTH_TOKEN
```

### Expose Dashboard

```bash
# Expose the dashboard on port 3000
ngrok http 3000
```

Ngrok will provide a public URL (e.g., `https://abc123.ngrok.io`) that you can share with others.

### Expose MQTT Broker

```bash
# Expose MQTT WebSocket on port 9001
ngrok tcp 9001
```

Update the dashboard broker URL to the Ngrok endpoint.

## 📈 Optional Enhancements

### 1. Soil Moisture Sensor Integration

Add a soil moisture sensor for more accurate irrigation control:

```python
# Add to raspberry_pi_controller.py
MOISTURE_PIN = 26  # Analog pin via ADC
MOISTURE_THRESHOLD = 600  # ADC value threshold

def read_soil_moisture():
    # Read from ADC converter
    pass
```

### 2. Threshold Configuration via Dashboard

Implement a settings panel to adjust thresholds without restarting:

```javascript
// Add to dashboard
const [thresholds, setThresholds] = useState({
  tempHigh: 30,
  tempLow: 15,
  humidityLow: 40,
  humidityHigh: 80,
});
```

### 3. Data Persistence

Store historical data in a local database:

```python
# Add SQLite support
import sqlite3

def save_sensor_data(temperature, humidity):
    conn = sqlite3.connect('/home/pi/greenhouse_data.db')
    # Insert data into database
```

### 4. Alert Notifications

Send email or SMS alerts when thresholds are exceeded:

```python
import smtplib

def send_alert(message):
    # Send email notification
    pass
```

### 5. Multiple Greenhouse Support

Extend the system to monitor multiple greenhouses:

```
greenhouse/1/sensor
greenhouse/2/sensor
greenhouse/1/pump
greenhouse/2/pump
```

### 6. Weather Integration

Integrate with weather API for predictive irrigation:

```python
import requests

def get_weather_forecast():
    # Fetch weather data
    pass
```

## 📝 License

This project is provided as-is for educational and personal use.

## 🤝 Support

For issues, questions, or contributions, please refer to the project documentation or contact the development team.

---

**Last Updated:** May 6, 2026  
**Version:** 1.0.0  
**Status:** Production Ready
