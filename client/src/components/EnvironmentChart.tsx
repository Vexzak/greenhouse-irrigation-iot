import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, Thermometer, Droplets } from 'lucide-react';

interface EnvironmentChartProps {
  temperatureHistory: number[];
  humidityHistory: number[];
}

export const EnvironmentChart: React.FC<EnvironmentChartProps> = ({
  temperatureHistory,
  humidityHistory,
}) => {
  const chartData = temperatureHistory.map((temp, index) => ({
    index,
    temperature: temp,
    humidity: humidityHistory[index] || 0,
  }));

  const tempMin = temperatureHistory.length ? Math.min(...temperatureHistory).toFixed(1) : '—';
  const tempMax = temperatureHistory.length ? Math.max(...temperatureHistory).toFixed(1) : '—';
  const humMin  = humidityHistory.length    ? Math.min(...humidityHistory).toFixed(1)    : '—';
  const humMax  = humidityHistory.length    ? Math.max(...humidityHistory).toFixed(1)    : '—';

  return (
    <div style={{
      background: 'rgba(255,255,255,0.85)',
      border: '1px solid rgba(0,0,0,0.07)',
      borderRadius: 18,
      backdropFilter: 'blur(12px)',
      overflow: 'hidden',
    }}>

      {/* ── Header ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '18px 20px',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: '#f0fdf4', border: '1px solid #bbf7d0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <TrendingUp style={{ width: 16, height: 16, color: '#16a34a' }} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#111827', letterSpacing: '-0.2px' }}>
              Environment Trends
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 11, color: '#6b7280' }}>
              Last {chartData.length} readings
            </p>
          </div>
        </div>

        {/* Legend pills */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '4px 10px', borderRadius: 99,
            background: '#fff7ed', border: '1px solid #fed7aa',
          }}>
            <span style={{ width: 8, height: 2, borderRadius: 99, background: '#f97316', display: 'inline-block' }} />
            <span style={{ fontSize: 11, fontWeight: 600, color: '#c2410c' }}>Temp</span>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '4px 10px', borderRadius: 99,
            background: '#eff6ff', border: '1px solid #bfdbfe',
          }}>
            <span style={{ width: 8, height: 2, borderRadius: 99, background: '#3b82f6', display: 'inline-block' }} />
            <span style={{ fontSize: 11, fontWeight: 600, color: '#1d4ed8' }}>Humidity</span>
          </div>
        </div>
      </div>

      {/* ── Chart ── */}
      <div style={{ padding: '20px 16px 8px' }}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 5, right: 50, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis
                dataKey="index"
                stroke="transparent"
                tick={{ fill: '#9ca3af', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                stroke="transparent"
                tick={{ fill: '#9ca3af', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                label={{
                  value: 'Temperature (°C)',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 20,
                  fill: '#9ca3af',
                  fontSize: 11,
                  dy: 60,
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="transparent"
                tick={{ fill: '#9ca3af', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                label={{
                  value: 'Humidity (%)',
                  angle: 90,
                  position: 'insideRight',
                  offset: 20,
                  fill: '#9ca3af',
                  fontSize: 11,
                  dy: -50,
                }}
              />
              <Tooltip
                contentStyle={{
                  background: 'rgba(255,255,255,0.95)',
                  border: '1px solid rgba(0,0,0,0.07)',
                  borderRadius: 12,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                  fontSize: 12,
                  fontFamily: 'inherit',
                }}
                labelStyle={{ color: '#6b7280', marginBottom: 4 }}
                formatter={(value: number, name: string) => [
                  `${value.toFixed(1)}${name === 'Temperature (°C)' ? '°C' : '%'}`,
                  name,
                ]}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="temperature"
                stroke="#f97316"
                dot={false}
                strokeWidth={2}
                name="Temperature (°C)"
                isAnimationActive={false}
                strokeLinecap="round"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="humidity"
                stroke="#3b82f6"
                dot={false}
                strokeWidth={2}
                name="Humidity (%)"
                isAnimationActive={false}
                strokeLinecap="round"
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: 280, gap: 8,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: '#f3f4f6', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <TrendingUp style={{ width: 18, height: 18, color: '#9ca3af' }} />
            </div>
            <p style={{ margin: 0, fontSize: 13, color: '#9ca3af', fontWeight: 500 }}>Waiting for sensor data</p>
            <p style={{ margin: 0, fontSize: 11, color: '#d1d5db' }}>Chart will appear once readings arrive</p>
          </div>
        )}
      </div>

      {/* ── Stats footer ── */}
      {chartData.length > 0 && (
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr',
          gap: 12, padding: '14px 20px 18px',
          borderTop: '1px solid rgba(0,0,0,0.06)',
          marginTop: 4,
        }}>
          {/* Temperature stat */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 14px', borderRadius: 12,
            background: '#fff7ed', border: '1px solid #fed7aa',
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: '#ffedd5', border: '1px solid #fdba74',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Thermometer style={{ width: 14, height: 14, color: '#ea580c' }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 10, color: '#c2410c', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Temp Range
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 13, fontWeight: 700, color: '#9a3412' }}>
                {tempMin}° – {tempMax}°C
              </p>
            </div>
          </div>

          {/* Humidity stat */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 14px', borderRadius: 12,
            background: '#eff6ff', border: '1px solid #bfdbfe',
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: '#dbeafe', border: '1px solid #93c5fd',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Droplets style={{ width: 14, height: 14, color: '#2563eb' }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 10, color: '#1d4ed8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Humidity Range
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 13, fontWeight: 700, color: '#1e3a8a' }}>
                {humMin}% – {humMax}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};