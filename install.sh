#!/bin/bash

# IoT Greenhouse System - Installation Script
# This script automates the setup process for the Raspberry Pi

set -e  # Exit on error

echo "======================================"
echo "IoT Greenhouse System - Setup Script"
echo "======================================"
echo ""

# Check if running on Raspberry Pi
if ! grep -q "Raspberry Pi" /proc/device-tree/model 2>/dev/null; then
    echo "Warning: This script is designed for Raspberry Pi"
    echo "Some features may not work on other systems"
    echo ""
fi

# Update system packages
echo "Step 1: Updating system packages..."
sudo apt-get update
sudo apt-get upgrade -y

# Install system dependencies
echo "Step 2: Installing system dependencies..."
sudo apt-get install -y \
    python3 \
    python3-pip \
    git \
    mosquitto \
    mosquitto-clients \
    build-essential \
    python3-dev

# Install Python dependencies
echo "Step 3: Installing Python dependencies..."
pip3 install -r requirements.txt

# Configure Mosquitto
echo "Step 4: Configuring Mosquitto MQTT Broker..."
sudo tee -a /etc/mosquitto/mosquitto.conf > /dev/null <<EOF

# WebSocket support for web dashboard
listener 9001
protocol websockets
EOF

# Restart Mosquitto
echo "Step 5: Restarting Mosquitto..."
sudo systemctl restart mosquitto
sudo systemctl enable mosquitto

# Create systemd service for controller
echo "Step 6: Creating systemd service..."
sudo tee /etc/systemd/system/greenhouse-controller.service > /dev/null <<EOF
[Unit]
Description=IoT Greenhouse Controller
After=network.target mosquitto.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$(pwd)
ExecStart=/usr/bin/python3 $(pwd)/raspberry_pi_controller.py
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Enable the service
sudo systemctl daemon-reload
sudo systemctl enable greenhouse-controller.service

echo ""
echo "======================================"
echo "Installation Complete!"
echo "======================================"
echo ""
echo "Next steps:"
echo "1. Review and adjust thresholds in raspberry_pi_controller.py"
echo "2. Start the controller service:"
echo "   sudo systemctl start greenhouse-controller.service"
echo "3. Check service status:"
echo "   sudo systemctl status greenhouse-controller.service"
echo "4. View logs:"
echo "   sudo journalctl -u greenhouse-controller.service -f"
echo ""
echo "For the web dashboard:"
echo "1. cd iot-greenhouse-dashboard"
echo "2. npm install"
echo "3. npm run dev"
echo ""
echo "Access dashboard at: http://localhost:3000"
echo ""
