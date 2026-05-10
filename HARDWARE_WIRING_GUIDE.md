# IoT Greenhouse System - Hardware Wiring Guide

This document provides detailed instructions for connecting all hardware components to the Raspberry Pi.

## 📌 Raspberry Pi GPIO Pinout Reference

The Raspberry Pi uses a 40-pin GPIO header. Below is the pin layout:

```
┌─────────────────────────────────────────┐
│ Raspberry Pi GPIO Header (40-pin)       │
├─────────────────────────────────────────┤
│  1  3.3V          │  2  5V              │
│  3  GPIO 2 (SDA)  │  4  5V              │
│  5  GPIO 3 (SCL)  │  6  GND             │
│  7  GPIO 4        │  8  GPIO 14 (TXD)   │
│  9  GND           │ 10  GPIO 15 (RXD)   │
│ 11  GPIO 17       │ 12  GPIO 18 (PWM)   │
│ 13  GPIO 27       │ 14  GND             │
│ 15  GPIO 22       │ 16  GPIO 23         │
│ 17  3.3V          │ 18  GPIO 24         │
│ 19  GPIO 10 (MOSI)│ 20  GND             │
│ 21  GPIO 9 (MISO) │ 22  GPIO 25         │
│ 23  GPIO 11 (SCLK)│ 24  GPIO 8 (CE0)    │
│ 25  GND           │ 26  GPIO 7 (CE1)    │
│ 27  GPIO 0 (ID_SD)│ 28  GPIO 1 (ID_SC)  │
│ 29  GPIO 5        │ 30  GND             │
│ 31  GPIO 6        │ 32  GPIO 12 (PWM)   │
│ 33  GPIO 13 (PWM) │ 34  GND             │
│ 35  GPIO 19 (PWM) │ 36  GPIO 16         │
│ 37  GPIO 26       │ 38  GPIO 20         │
│ 39  GND           │ 40  GPIO 21         │
└─────────────────────────────────────────┘
```

## 🌡️ DHT22 Temperature & Humidity Sensor

### Component Specifications

- **Operating Voltage:** 3.3V - 5.5V (use 3.3V for Raspberry Pi)
- **Data Pin:** Single wire digital output
- **Accuracy:** ±2% humidity, ±0.5°C temperature
- **Response Time:** ~2 seconds
- **Sampling Rate:** 0.5 Hz (once every 2 seconds minimum)

### Pinout

```
DHT22 Sensor (front view):
┌─────────────────┐
│ 1 | 2 | 3 | 4   │
└─────────────────┘
 │   │   │   │
 │   │   │   └─ GND (Pin 4)
 │   │   └───── NC (Pin 3)
 │   └───────── Data (Pin 2)
 └───────────── VCC (Pin 1)
```

### Wiring Diagram

```
Raspberry Pi                    DHT22 Sensor
┌─────────────┐                ┌──────────┐
│ Pin 1 (3.3V)├────────────────┤ Pin 1    │
│             │                │ (VCC)    │
│ Pin 7 (GPIO4)├──[4.7kΩ]──┬──┤ Pin 2    │
│             │  Pull-up   │  │ (Data)   │
│             │            │  │          │
│ Pin 6 (GND) ├────────────┼──┤ Pin 4    │
│             │            │  │ (GND)    │
│             │            └──┤ Pin 3    │
│             │               │ (NC)     │
└─────────────┘                └──────────┘
```

### Connection Steps

1. Connect DHT22 Pin 1 (VCC) to Raspberry Pi Pin 1 (3.3V)
2. Connect DHT22 Pin 2 (Data) to Raspberry Pi Pin 7 (GPIO 4)
3. **Important:** Add a 4.7kΩ pull-up resistor between Data and VCC
4. Connect DHT22 Pin 4 (GND) to Raspberry Pi Pin 6 (GND)
5. Leave Pin 3 (NC) unconnected

### Verification

Test the sensor connection:

```bash
python3 << 'EOF'
import Adafruit_DHT
import time

sensor = Adafruit_DHT.DHT22
pin = 4

for i in range(5):
    humidity, temperature = Adafruit_DHT.read_retry(sensor, pin)
    if humidity is not None and temperature is not None:
        print(f"Temp: {temperature:.1f}°C, Humidity: {humidity:.1f}%")
    else:
        print("Failed to read sensor")
    time.sleep(2)
EOF
```

## 💧 Water Pump Relay Module

### Component Specifications

- **Relay Type:** Single Channel 5V Relay Module
- **Input Voltage:** 5V DC
- **Switching Voltage:** 5V - 250V AC / 5V - 30V DC
- **Max Current:** 10A
- **Trigger Logic:** Active HIGH (HIGH = relay ON)

### Relay Module Pinout

```
Relay Module (top view):
┌──────────────────┐
│ VCC  GND  IN     │
│  │    │    │     │
│  │    │    │     │
│ NO  COM  NC      │
└──────────────────┘
```

### Wiring Diagram

```
Raspberry Pi              Relay Module           Water Pump Circuit
┌──────────────┐         ┌──────────────┐       ┌─────────────────┐
│ Pin 2 (5V)   ├─────────┤ VCC          │       │                 │
│              │         │              │       │  12V Power      │
│ Pin 6 (GND)  ├─────────┤ GND          │       │  Supply         │
│              │         │              │       │  ┌────┐         │
│ Pin 11       ├─────────┤ IN           │       │  │    │         │
│ (GPIO 17)    │         │              │       │  │    │         │
│              │         │ NO ──────────┼───────┤  │    │         │
│              │         │              │       │  │    │         │
│              │         │ COM ─────────┼───────┤──┤+   │ Pump    │
│              │         │              │       │  │    │         │
│              │         │ NC           │       │  │    │         │
│              │         │              │       │  └────┘         │
└──────────────┘         └──────────────┘       │  │              │
                                                │  └──────────────┘
                                                │
                                                │ GND (12V supply)
                                                └─────────────────┘
```

### Connection Steps

1. Connect Relay VCC to Raspberry Pi Pin 2 (5V)
2. Connect Relay GND to Raspberry Pi Pin 6 (GND)
3. Connect Relay IN to Raspberry Pi Pin 11 (GPIO 17)
4. Connect Relay NO (Normally Open) to water pump positive wire
5. Connect Relay COM (Common) to 12V power supply positive
6. Connect water pump negative wire to 12V power supply GND
7. Connect 12V power supply GND to Raspberry Pi GND for common reference

### Verification

Test the relay:

```bash
python3 << 'EOF'
import RPi.GPIO as GPIO
import time

GPIO.setmode(GPIO.BCM)
GPIO.setup(17, GPIO.OUT)

# Turn relay ON
GPIO.output(17, GPIO.HIGH)
print("Relay ON - Pump should be running")
time.sleep(3)

# Turn relay OFF
GPIO.output(17, GPIO.LOW)
print("Relay OFF - Pump should stop")

GPIO.cleanup()
EOF
```

## 🔴 RGB LED Status Indicator

### Component Specifications

- **Type:** Common Cathode RGB LED
- **Operating Voltage:** 3.3V - 5V per color
- **Max Current:** 20mA per color
- **Forward Voltage:** ~2V per color

### LED Pinout

```
RGB LED (common cathode):
┌─────────────────┐
│  R  G  B  K     │
│  │  │  │  │     │
│  │  │  │  │     │
└──┴──┴──┴──┘
   │  │  │  │
   │  │  │  └─ Cathode (longest pin, GND)
   │  │  └──── Blue Anode
   │  └─────── Green Anode
   └────────── Red Anode
```

### Wiring Diagram

```
Raspberry Pi                    RGB LED
┌──────────────┐               ┌─────────┐
│ Pin 13       ├──[220Ω]───────┤ Red     │
│ (GPIO 27)    │               │         │
│              │               │         │
│ Pin 15       ├──[220Ω]───────┤ Green   │
│ (GPIO 22)    │               │         │
│              │               │         │
│ Pin 16       ├──[220Ω]───────┤ Blue    │
│ (GPIO 23)    │               │         │
│              │               │         │
│ Pin 6 (GND)  ├───────────────┤ Cathode │
│              │               │ (K)     │
└──────────────┘               └─────────┘
```

### Connection Steps

1. Connect Raspberry Pi Pin 13 (GPIO 27) through 220Ω resistor to LED Red anode
2. Connect Raspberry Pi Pin 15 (GPIO 22) through 220Ω resistor to LED Green anode
3. Connect Raspberry Pi Pin 16 (GPIO 23) through 220Ω resistor to LED Blue anode
4. Connect LED Cathode (K) to Raspberry Pi Pin 6 (GND)

### Color Reference

| Color | GPIO 27 | GPIO 22 | GPIO 23 | Result |
|-------|---------|---------|---------|--------|
| OFF | LOW | LOW | LOW | No light |
| RED | HIGH | LOW | LOW | Red |
| GREEN | LOW | HIGH | LOW | Green |
| BLUE | LOW | LOW | HIGH | Blue |
| YELLOW | HIGH | HIGH | LOW | Red + Green |
| CYAN | LOW | HIGH | HIGH | Green + Blue |
| MAGENTA | HIGH | LOW | HIGH | Red + Blue |
| WHITE | HIGH | HIGH | HIGH | All colors |

### Verification

Test the LED:

```bash
python3 << 'EOF'
import RPi.GPIO as GPIO
import time

GPIO.setmode(GPIO.BCM)
GPIO.setup(27, GPIO.OUT)  # Red
GPIO.setup(22, GPIO.OUT)  # Green
GPIO.setup(23, GPIO.OUT)  # Blue

colors = {
    'RED': (1, 0, 0),
    'GREEN': (0, 1, 0),
    'BLUE': (0, 0, 1),
    'YELLOW': (1, 1, 0),
}

for color, (r, g, b) in colors.items():
    GPIO.output(27, r)
    GPIO.output(22, g)
    GPIO.output(23, b)
    print(f"Testing {color}")
    time.sleep(1)

GPIO.cleanup()
EOF
```

## 🔌 Complete System Wiring Diagram

```
                        Raspberry Pi 3B+
                    ┌──────────────────────┐
                    │                      │
        ┌───────────┤ Pin 1 (3.3V)         │
        │           │                      │
        │           │ Pin 2 (5V) ──────┐   │
        │           │                  │   │
        │           │ Pin 6 (GND) ─┐   │   │
        │           │              │   │   │
        │           │ Pin 7 (GPIO4)├─┐ │   │
        │           │              │ │ │   │
        │           │ Pin 11       │ │ │   │
        │           │ (GPIO17) ────┤─┤ │   │
        │           │              │ │ │   │
        │           │ Pin 13       │ │ │   │
        │           │ (GPIO27) ────┤─┤ │   │
        │           │              │ │ │   │
        │           │ Pin 15       │ │ │   │
        │           │ (GPIO22) ────┤─┤ │   │
        │           │              │ │ │   │
        │           │ Pin 16       │ │ │   │
        │           │ (GPIO23) ────┤─┤ │   │
        │           │              │ │ │   │
        └───────────┤              │ │ │   │
                    └──────────────┼─┼─┼───┘
                                   │ │ │
                    ┌──────────────┘ │ │
                    │                │ │
                    ▼                │ │
            ┌──────────────┐         │ │
            │ DHT22        │         │ │
            │ Sensor       │         │ │
            │ ┌──────────┐ │         │ │
            │ │ 1 2 3 4  │ │         │ │
            │ └──────────┘ │         │ │
            │ VCC Data NC GND         │ │
            └──────────────┘         │ │
                                     │ │
                    ┌────────────────┘ │
                    │                  │
                    ▼                  │
            ┌──────────────┐           │
            │ Relay Module │           │
            │ ┌──────────┐ │           │
            │ │VCC GND IN│ │           │
            │ │NO COM NC │ │           │
            │ └──────────┘ │           │
            │              │           │
            │ NO ──┐       │           │
            │      │       │           │
            │ COM ─┤ Water │           │
            │      │ Pump  │           │
            │      │       │           │
            └──────┼───────┘           │
                   │                   │
                   └───────────────────┘
                         12V Power
                         Supply
                    ┌──────────────┐
                    │ RGB LED      │
                    │ ┌──────────┐ │
                    │ │R G B K   │ │
                    │ └──────────┘ │
                    │ Red Green    │
                    │ Blue Cathode │
                    └──────────────┘
```

## 🛠️ Assembly Checklist

- [ ] DHT22 sensor connected to GPIO 4 with pull-up resistor
- [ ] Relay module connected to GPIO 17, 5V, and GND
- [ ] Water pump connected to relay NO and COM terminals
- [ ] RGB LED connected to GPIO 27, 22, 23 with 220Ω resistors
- [ ] All GND connections verified
- [ ] Power supply connections verified
- [ ] No loose wires or shorts
- [ ] Sensor readings verified with test script
- [ ] Relay switching verified with test script
- [ ] LED colors verified with test script

## ⚠️ Safety Considerations

1. **Power Supply:** Use a regulated 5V/2A power supply for the Raspberry Pi
2. **Relay Isolation:** The relay provides electrical isolation between Pi and pump circuit
3. **Water Safety:** Ensure all water connections are properly sealed to prevent leaks
4. **Electrical Safety:** Double-check all connections before powering on
5. **Ventilation:** Ensure Raspberry Pi has adequate ventilation to prevent overheating
6. **Grounding:** Maintain proper ground connections between all circuits

## 📞 Troubleshooting

### Sensor Not Reading

- Check 4.7kΩ pull-up resistor is connected
- Verify 3.3V power to sensor
- Test with: `python3 -c "import Adafruit_DHT; print(Adafruit_DHT.read_retry(Adafruit_DHT.DHT22, 4))"`

### Relay Not Switching

- Verify 5V power to relay module
- Check GPIO 17 connection
- Test with relay test script above

### LED Not Lighting

- Verify 220Ω resistors are in series with each LED pin
- Check LED polarity (cathode to GND)
- Test each color individually

---

**Last Updated:** May 6, 2026  
**Version:** 1.0.0
