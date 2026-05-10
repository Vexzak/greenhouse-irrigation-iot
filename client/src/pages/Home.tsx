import React, { useEffect, useState } from 'react';
import { useMQTT } from '@/contexts/MQTTContext';
import { TemperatureGauge } from '@/components/TemperatureGauge';
import { HumidityGauge } from '@/components/HumidityGauge';
import { SystemStatus } from '@/components/SystemStatus';
import { EnvironmentChart } from '@/components/EnvironmentChart';
import { ActivityLog } from '@/components/ActivityLog';
import { BrokerConnection } from '@/components/BrokerConnection';
import { Leaf } from 'lucide-react';

export default function Home() {
  const {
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
  } = useMQTT();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/50 shadow-sm">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-green-600 rounded-lg">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Greenhouse Monitor</h1>
                <p className="text-sm text-slate-500">IoT Environmental Control System</p>
              </div>
            </div>
            <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
              connected
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-red-100 text-red-700'
            }`}>
              {connected ? '🟢 Connected' : '🔴 Disconnected'}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8 space-y-8">
        {/* Hero Section with Background Image */}
        <div className="relative rounded-3xl overflow-hidden shadow-xl h-64 mb-8">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663372738420/EzdRnFAkXrpsKjAXPownNX/greenhouse-hero-fvVC4WdTibE9YyTmxtvNXz.webp"
            alt="Greenhouse"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end">
            <div className="p-8 text-white">
              <h2 className="text-3xl font-bold mb-2">Real-Time Monitoring</h2>
              <p className="text-lg opacity-90">Track your greenhouse environment with precision</p>
            </div>
          </div>
        </div>

        {/* Broker Configuration */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <BrokerConnection
              brokerUrl={brokerUrl}
              onBrokerUrlChange={setBrokerUrl}
              isConnected={connected}
            />
          </div>
        </div>

        {/* Gauges Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <TemperatureGauge temperature={sensorData?.temperature ?? null} />
          <HumidityGauge humidity={sensorData?.humidity ?? null} />
        </div>

        {/* System Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <SystemStatus
              pumpStatus={systemStatus?.pumpStatus ?? null}
              ledColor={systemStatus?.ledColor ?? null}
              onTogglePump={togglePump}
              isConnected={connected}
            />
          </div>
          <div className="lg:col-span-2">
            <EnvironmentChart
              temperatureHistory={temperatureHistory}
              humidityHistory={humidityHistory}
            />
          </div>
        </div>

        {/* Activity Log */}
        <ActivityLog logs={activityLogs} onClearLogs={clearLogs} />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 bg-white/50 backdrop-blur-sm py-6 mt-12">
        <div className="container text-center text-sm text-slate-600">
          <p>IoT Greenhouse Monitoring System • Real-time MQTT Dashboard</p>
        </div>
      </footer>
    </div>
  );
}
