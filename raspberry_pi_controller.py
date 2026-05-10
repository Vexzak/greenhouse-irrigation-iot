#!/usr/bin/env python3
"""
IoT Greenhouse Environment Monitoring and Automated Irrigation System
Raspberry Pi Controller Script

This script reads temperature and humidity data from a DHT sensor,
controls a water pump and RGB LED based on environmental conditions,
and publishes data via MQTT for the web dashboard.

Requirements:
- Adafruit DHT library: pip install Adafruit_DHT
- MQTT client: pip install paho-mqtt
- RPi.GPIO: pip install RPi.GPIO (usually pre-installed on Raspberry Pi OS)

GPIO Pin Configuration:
- DHT22 Sensor: GPIO 4 (Data pin)
- Water Pump Relay: GPIO 17
- Red LED: GPIO 27
- Green LED: GPIO 22
- Blue LED: GPIO 23
"""

import time
import json
import logging
import signal
import sys
import os
from datetime import datetime

try:
    import Adafruit_DHT
    import paho.mqtt.client as mqtt
    import RPi.GPIO as GPIO
except ImportError as e:
    print(f"Error: Required library not found. {e}")
    print("Please install required packages:")
    print("  pip install Adafruit_DHT paho-mqtt RPi.GPIO")
    sys.exit(1)

# ============================================================================
# CONFIGURATION
# ============================================================================

# MQTT Configuration
MQTT_BROKER = os.getenv('MQTT_BROKER', 'localhost')
MQTT_PORT = int(os.getenv('MQTT_PORT', 1883))
MQTT_USERNAME = os.getenv('MQTT_USERNAME', '')
MQTT_PASSWORD = os.getenv('MQTT_PASSWORD', '')

# MQTT Topics
TOPIC_SENSOR = 'greenhouse/sensor'
TOPIC_PUMP = 'greenhouse/pump'
TOPIC_LED = 'greenhouse/led'
TOPIC_LOGS = 'greenhouse/logs'
TOPIC_PUMP_CONTROL = 'greenhouse/pump/control'

# GPIO Pin Configuration
DHT_PIN = 4          # GPIO 4 for DHT sensor data
PUMP_PIN = 17        # GPIO 17 for water pump relay
LED_RED_PIN = 27     # GPIO 27 for red LED
LED_GREEN_PIN = 22   # GPIO 22 for green LED
LED_BLUE_PIN = 23    # GPIO 23 for blue LED

# Sensor Configuration
DHT_SENSOR = Adafruit_DHT.DHT22
SENSOR_READ_INTERVAL = 10  # Read sensor every 10 seconds

# Environmental Thresholds
TEMP_HIGH_THRESHOLD = 30   # Celsius - too hot
TEMP_LOW_THRESHOLD = 15    # Celsius - too cold
HUMIDITY_LOW_THRESHOLD = 40  # Percentage - too dry
HUMIDITY_HIGH_THRESHOLD = 80  # Percentage - too humid

# Logging Configuration
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/greenhouse_controller.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ============================================================================
# GLOBAL STATE
# ============================================================================

pump_status = 'OFF'
led_color = 'GREEN'
mqtt_client = None
running = True

# ============================================================================
# GPIO SETUP
# ============================================================================

def setup_gpio():
    """Initialize GPIO pins for pump and LED control."""
    try:
        GPIO.setmode(GPIO.BCM)
        GPIO.setwarnings(False)
        
        # Set up pump relay pin
        GPIO.setup(PUMP_PIN, GPIO.OUT)
        GPIO.output(PUMP_PIN, GPIO.LOW)  # Pump OFF by default
        
        # Set up RGB LED pins
        GPIO.setup(LED_RED_PIN, GPIO.OUT)
        GPIO.setup(LED_GREEN_PIN, GPIO.OUT)
        GPIO.setup(LED_BLUE_PIN, GPIO.OUT)
        
        # Initialize LED to green (healthy state)
        set_led_color('GREEN')
        
        logger.info("GPIO pins initialized successfully")
    except Exception as e:
        logger.error(f"Error initializing GPIO: {e}")
        sys.exit(1)

def cleanup_gpio():
    """Clean up GPIO pins on exit."""
    try:
        GPIO.cleanup()
        logger.info("GPIO cleanup completed")
    except Exception as e:
        logger.error(f"Error during GPIO cleanup: {e}")

# ============================================================================
# PUMP CONTROL
# ============================================================================

def set_pump(state):
    """
    Control the water pump.
    
    Args:
        state (str): 'ON' or 'OFF'
    """
    global pump_status
    try:
        if state == 'ON':
            GPIO.output(PUMP_PIN, GPIO.HIGH)
            pump_status = 'ON'
            logger.info("Water pump turned ON")
        elif state == 'OFF':
            GPIO.output(PUMP_PIN, GPIO.LOW)
            pump_status = 'OFF'
            logger.info("Water pump turned OFF")
        else:
            logger.warning(f"Invalid pump state: {state}")
            return
        
        # Publish pump status
        if mqtt_client:
            mqtt_client.publish(TOPIC_PUMP, pump_status, qos=1)
    except Exception as e:
        logger.error(f"Error controlling pump: {e}")

def get_pump_status():
    """Get current pump status."""
    return pump_status

# ============================================================================
# LED CONTROL
# ============================================================================

def set_led_color(color):
    """
    Set RGB LED color.
    
    Args:
        color (str): 'RED', 'GREEN', or 'YELLOW'
    """
    global led_color
    try:
        # Turn off all LEDs first
        GPIO.output(LED_RED_PIN, GPIO.LOW)
        GPIO.output(LED_GREEN_PIN, GPIO.LOW)
        GPIO.output(LED_BLUE_PIN, GPIO.LOW)
        
        # Set requested color
        if color == 'RED':
            GPIO.output(LED_RED_PIN, GPIO.HIGH)
            led_color = 'RED'
            logger.info("LED set to RED (Alert)")
        elif color == 'GREEN':
            GPIO.output(LED_GREEN_PIN, GPIO.HIGH)
            led_color = 'GREEN'
            logger.info("LED set to GREEN (Healthy)")
        elif color == 'YELLOW':
            GPIO.output(LED_RED_PIN, GPIO.HIGH)
            GPIO.output(LED_GREEN_PIN, GPIO.HIGH)
            led_color = 'YELLOW'
            logger.info("LED set to YELLOW (Warning)")
        else:
            logger.warning(f"Invalid LED color: {color}")
            return
        
        # Publish LED status
        if mqtt_client:
            mqtt_client.publish(TOPIC_LED, led_color, qos=1)
    except Exception as e:
        logger.error(f"Error controlling LED: {e}")

def get_led_color():
    """Get current LED color."""
    return led_color

# ============================================================================
# SENSOR READING
# ============================================================================

def read_dht_sensor():
    """
    Read temperature and humidity from DHT22 sensor.
    
    Returns:
        tuple: (temperature, humidity) or (None, None) on error
    """
    try:
        humidity, temperature = Adafruit_DHT.read_retry(DHT_SENSOR, DHT_PIN)
        
        if humidity is not None and temperature is not None:
            logger.debug(f"Sensor reading - Temp: {temperature:.1f}°C, Humidity: {humidity:.1f}%")
            return temperature, humidity
        else:
            logger.warning("Failed to read DHT sensor")
            return None, None
    except Exception as e:
        logger.error(f"Error reading DHT sensor: {e}")
        return None, None

# ============================================================================
# ENVIRONMENTAL CONTROL LOGIC
# ============================================================================

def control_irrigation(temperature, humidity):
    """
    Control irrigation system based on environmental conditions.
    
    Args:
        temperature (float): Current temperature in Celsius
        humidity (float): Current humidity in percentage
    """
    try:
        # Determine if irrigation is needed
        needs_irrigation = humidity < HUMIDITY_LOW_THRESHOLD
        is_too_hot = temperature > TEMP_HIGH_THRESHOLD
        is_too_cold = temperature < TEMP_LOW_THRESHOLD
        
        # Control pump
        if needs_irrigation and not is_too_cold:
            set_pump('ON')
        else:
            set_pump('OFF')
        
        # Determine LED status
        if is_too_hot or is_too_cold or humidity > HUMIDITY_HIGH_THRESHOLD:
            set_led_color('RED')
            log_message = f"Alert: Conditions out of range (T: {temperature:.1f}°C, H: {humidity:.1f}%)"
        elif needs_irrigation or (temperature > 25):
            set_led_color('YELLOW')
            log_message = f"Warning: Minor adjustments needed (T: {temperature:.1f}°C, H: {humidity:.1f}%)"
        else:
            set_led_color('GREEN')
            log_message = f"Optimal: All systems normal (T: {temperature:.1f}°C, H: {humidity:.1f}%)"
        
        # Publish log message
        if mqtt_client:
            mqtt_client.publish(TOPIC_LOGS, log_message, qos=1)
            logger.info(log_message)
    except Exception as e:
        logger.error(f"Error in control logic: {e}")

# ============================================================================
# MQTT COMMUNICATION
# ============================================================================

def on_mqtt_connect(client, userdata, flags, rc):
    """MQTT connection callback."""
    if rc == 0:
        logger.info("Connected to MQTT broker")
        # Subscribe to pump control topic
        client.subscribe(TOPIC_PUMP_CONTROL, qos=1)
        logger.info(f"Subscribed to {TOPIC_PUMP_CONTROL}")
    else:
        logger.error(f"MQTT connection failed with code {rc}")

def on_mqtt_disconnect(client, userdata, rc):
    """MQTT disconnection callback."""
    if rc != 0:
        logger.warning(f"Unexpected MQTT disconnection with code {rc}")
    else:
        logger.info("Disconnected from MQTT broker")

def on_mqtt_message(client, userdata, msg):
    """MQTT message callback for handling pump control commands."""
    try:
        payload = msg.payload.decode('utf-8')
        logger.info(f"Received message on {msg.topic}: {payload}")
        
        if msg.topic == TOPIC_PUMP_CONTROL:
            if payload in ['ON', 'OFF']:
                set_pump(payload)
                logger.info(f"Pump manually set to {payload}")
            else:
                logger.warning(f"Invalid pump command: {payload}")
    except Exception as e:
        logger.error(f"Error processing MQTT message: {e}")

def setup_mqtt():
    """Initialize MQTT client and connect to broker."""
    global mqtt_client
    try:
        mqtt_client = mqtt.Client(client_id=f"greenhouse-controller-{os.getpid()}")
        
        # Set username and password if provided
        if MQTT_USERNAME and MQTT_PASSWORD:
            mqtt_client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)
        
        # Set callbacks
        mqtt_client.on_connect = on_mqtt_connect
        mqtt_client.on_disconnect = on_mqtt_disconnect
        mqtt_client.on_message = on_mqtt_message
        
        # Connect to broker
        mqtt_client.connect(MQTT_BROKER, MQTT_PORT, keepalive=60)
        mqtt_client.loop_start()
        
        logger.info(f"MQTT client initialized and connecting to {MQTT_BROKER}:{MQTT_PORT}")
    except Exception as e:
        logger.error(f"Error setting up MQTT: {e}")
        sys.exit(1)

def publish_sensor_data(temperature, humidity):
    """Publish sensor data to MQTT broker."""
    try:
        if mqtt_client:
            payload = json.dumps({
                'temperature': temperature,
                'humidity': humidity,
                'timestamp': datetime.now().isoformat()
            })
            mqtt_client.publish(TOPIC_SENSOR, payload, qos=1)
            logger.debug(f"Published sensor data: {payload}")
    except Exception as e:
        logger.error(f"Error publishing sensor data: {e}")

# ============================================================================
# SIGNAL HANDLERS
# ============================================================================

def signal_handler(sig, frame):
    """Handle graceful shutdown on SIGINT or SIGTERM."""
    global running
    logger.info("Shutdown signal received")
    running = False

# ============================================================================
# MAIN LOOP
# ============================================================================

def main():
    """Main application loop."""
    global running
    
    logger.info("Starting IoT Greenhouse Controller")
    logger.info(f"Configuration: Broker={MQTT_BROKER}:{MQTT_PORT}, DHT_PIN={DHT_PIN}")
    
    # Set up signal handlers for graceful shutdown
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Initialize systems
    setup_gpio()
    setup_mqtt()
    
    # Give MQTT time to connect
    time.sleep(2)
    
    last_read_time = 0
    
    try:
        while running:
            current_time = time.time()
            
            # Read sensor at specified interval
            if current_time - last_read_time >= SENSOR_READ_INTERVAL:
                temperature, humidity = read_dht_sensor()
                
                if temperature is not None and humidity is not None:
                    # Publish sensor data
                    publish_sensor_data(temperature, humidity)
                    
                    # Control systems based on sensor data
                    control_irrigation(temperature, humidity)
                
                last_read_time = current_time
            
            # Small sleep to prevent CPU spinning
            time.sleep(0.1)
    
    except Exception as e:
        logger.error(f"Unexpected error in main loop: {e}")
    
    finally:
        logger.info("Shutting down...")
        
        # Turn off pump and LED
        set_pump('OFF')
        set_led_color('GREEN')
        
        # Disconnect MQTT
        if mqtt_client:
            mqtt_client.loop_stop()
            mqtt_client.disconnect()
        
        # Clean up GPIO
        cleanup_gpio()
        
        logger.info("Greenhouse controller stopped")

# ============================================================================
# ENTRY POINT
# ============================================================================

if __name__ == '__main__':
    main()
