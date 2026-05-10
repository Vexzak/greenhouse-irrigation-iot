import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import mqtt, { MqttClient } from 'mqtt';

export interface SensorData {
  temperature: number;
  humidity: number;
  timestamp: number;
}

export interface SystemStatus {
  pumpStatus: 'ON' | 'OFF';
  ledColor: 'RED' | 'GREEN' | 'YELLOW';
  lastUpdate: number;
}

export interface ActivityLog {
  id: string;
  timestamp: number;
  message: string;
  type: 'info' | 'warning' | 'error';
}

interface MQTTContextType {
  connected: boolean;
  sensorData: SensorData | null;
  systemStatus: SystemStatus | null;
  activityLogs: ActivityLog[];
  temperatureHistory: number[];
  humidityHistory: number[];
  togglePump: (state: 'ON' | 'OFF') => void;
  clearLogs: () => void;
  brokerUrl: string;
  setBrokerUrl: (url: string) => void;
  addMockLog: (message: string, type?: 'info' | 'warning' | 'error') => void;
}

const MQTTContext = createContext<MQTTContextType | undefined>(undefined);

export const MQTTProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [connected, setConnected] = useState(false);
  const [client, setClient] = useState<MqttClient | null>(null);
  const [sensorData, setSensorData] = useState<SensorData | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [temperatureHistory, setTemperatureHistory] = useState<number[]>([]);
  const [humidityHistory, setHumidityHistory] = useState<number[]>([]);
  const [brokerUrl, setBrokerUrl] = useState('ws://localhost:9001');

  const addLog = useCallback((message: string, type: 'info' | 'warning' | 'error' = 'info') => {
    const log: ActivityLog = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
      message,
      type,
    };
    setActivityLogs((prev) => [log, ...prev].slice(0, 100)); // Keep last 100 logs
  }, []);

  const addMockLog = useCallback(
    (message: string, type: 'info' | 'warning' | 'error' = 'info') => {
      addLog(message, type);
    },
    [addLog]
  );


  const updateTemperatureHistory = useCallback((temp: number) => {
    setTemperatureHistory((prev) => [...prev.slice(-59), temp]); // Keep last 60 data points
  }, []);

  const updateHumidityHistory = useCallback((humidity: number) => {
    setHumidityHistory((prev) => [...prev.slice(-59), humidity]); // Keep last 60 data points
  }, []);

  const togglePump = useCallback(
    (state: 'ON' | 'OFF') => {
      if (client && connected) {
        client.publish('greenhouse/pump/control', state, { qos: 1 });
        addLog(`Pump manually set to ${state}`, 'info');
      }
    },
    [client, connected, addLog]
  );

  // Throttle noisy MQTT log events to avoid locking up the UI.
  const lastNoisyLogAtRef = React.useRef<number>(0);
  const noisyLog = useCallback(
    (message: string, type: 'info' | 'warning' | 'error' = 'info', minIntervalMs = 8000) => {
      const now = Date.now();
      if (now - lastNoisyLogAtRef.current < minIntervalMs) return;
      lastNoisyLogAtRef.current = now;
      addLog(message, type);
    },
    [addLog]
  );

  const clearLogs = useCallback(() => {
    setActivityLogs([]);
  }, []);

  useEffect(() => {
    let isActive = true;

    const mqttClient = mqtt.connect(brokerUrl, {
      reconnectPeriod: 5000,
      clientId: `greenhouse-dashboard-${Math.random().toString(36).substr(2, 9)}`,
    });

    mqttClient.on('connect', () => {
      if (!isActive) return;
      console.log('Connected to MQTT broker');
      setConnected(true);
      // Avoid noisy log spam during reconnect storms.
      noisyLog('Connected to MQTT broker', 'info');


      // Subscribe to topics
      mqttClient.subscribe(
        ['greenhouse/sensor', 'greenhouse/pump', 'greenhouse/led', 'greenhouse/logs'],
        (err: Error | null) => {
          if (!isActive) return;
          if (err) {
            console.error('Subscription error:', err);
            noisyLog('Failed to subscribe to topics', 'error');
          } else {
            noisyLog('Subscribed to greenhouse topics', 'info', 15000);
          }

        }
      );
    });

    mqttClient.on('message', (topic: string, message: Buffer) => {
      if (!isActive) return;
      try {
        const payload = message.toString();
        // Avoid spamming logs in the browser console (can slow dev significantly)
        if (import.meta.env.DEV && false) {
          console.log(`Message from ${topic}: ${payload}`);
        }

        if (topic === 'greenhouse/sensor') {
          const data = JSON.parse(payload);
          setSensorData({
            temperature: data.temperature,
            humidity: data.humidity,
            timestamp: Date.now(),
          });
          updateTemperatureHistory(data.temperature);
          updateHumidityHistory(data.humidity);

          // Check thresholds
          if (data.temperature > 30) {
            addLog(`⚠️ Temperature too high: ${data.temperature}°C`, 'warning');
          }
          if (data.humidity < 40) {
            addLog(`⚠️ Humidity too low: ${data.humidity}%`, 'warning');
          }
        } else if (topic === 'greenhouse/pump') {
          setSystemStatus((prev) => ({
            pumpStatus: payload as 'ON' | 'OFF',
            ledColor: (prev?.ledColor ?? 'GREEN') as 'RED' | 'GREEN' | 'YELLOW',
            lastUpdate: Date.now(),
          }));
          // Pump can update frequently; keep this one at default rate for now.
          noisyLog(`Pump status: ${payload}`, 'info');

        } else if (topic === 'greenhouse/led') {
          setSystemStatus((prev) => ({
            pumpStatus: (prev?.pumpStatus ?? 'OFF') as 'ON' | 'OFF',
            ledColor: payload as 'RED' | 'GREEN' | 'YELLOW',
            lastUpdate: Date.now(),
          }));
        } else if (topic === 'greenhouse/logs') {
          addLog(payload, 'info');
        }
      } catch (error) {
        console.error('Error processing message:', error);
      }
    });

    mqttClient.on('error', (error: Error) => {
      if (!isActive) return;
      console.error('MQTT error:', error);
      noisyLog(`Connection error: ${error.message}`, 'error', 15000);
    });

    mqttClient.on('disconnect', () => {
      if (!isActive) return;
      console.log('Disconnected from MQTT broker');
      setConnected(false);
      noisyLog('Disconnected from MQTT broker', 'warning', 15000);
    });

    mqttClient.on('offline', () => {
      if (!isActive) return;
      console.log('MQTT client offline');
      setConnected(false);
      noisyLog('MQTT client offline', 'warning', 15000);
    });


    setClient(mqttClient);

    return () => {
      isActive = false;
      try {
        mqttClient.removeAllListeners();
        mqttClient.end(true);
      } catch {
        // ignore
      }
      setConnected(false);
      setClient(null);
    };
  }, [brokerUrl, addLog, updateTemperatureHistory, updateHumidityHistory]);

  // Initialize system status
  useEffect(() => {
    if (!systemStatus) {
      setSystemStatus({
        pumpStatus: 'OFF',
        ledColor: 'GREEN',
        lastUpdate: Date.now(),
      });
    }
  }, []);

  const value: MQTTContextType = {
    connected,
    sensorData,
    systemStatus,
    activityLogs,
    temperatureHistory,
    humidityHistory,
    togglePump,
    clearLogs,
    brokerUrl,
    setBrokerUrl,
    addMockLog,
  };

  return <MQTTContext.Provider value={value}>{children}</MQTTContext.Provider>;
};

export const useMQTT = () => {
  const context = useContext(MQTTContext);
  if (!context) {
    throw new Error('useMQTT must be used within MQTTProvider');
  }
  return context;
};
