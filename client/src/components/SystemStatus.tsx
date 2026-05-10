import React from 'react';
import { Wifi, WifiOff, Lightbulb, Droplet } from 'lucide-react';

interface SystemStatusProps {
  pumpStatus: 'ON' | 'OFF' | null;
  ledColor: 'RED' | 'GREEN' | 'YELLOW' | null;
  onTogglePump: (state: 'ON' | 'OFF') => void;
  isConnected: boolean;
}

export const SystemStatus: React.FC<SystemStatusProps> = ({
  pumpStatus,
  ledColor,
  onTogglePump,
  isConnected,
}) => {
  const getLEDConfig = (color: string | null) => {
    switch (color) {
      case 'RED':
        return {
          glow: 'shadow-[0_0_14px_4px_rgba(239,68,68,0.4)]',
          bg: 'bg-red-500',
          ring: 'ring-2 ring-red-300',
          label: 'Alert',
          sublabel: 'Conditions out of range',
          textColor: 'text-red-500',
          badge: 'bg-red-100 text-red-600 border border-red-200',
        };
      case 'GREEN':
        return {
          glow: 'shadow-[0_0_14px_4px_rgba(34,197,94,0.4)]',
          bg: 'bg-emerald-500',
          ring: 'ring-2 ring-emerald-300',
          label: 'Healthy',
          sublabel: 'All systems optimal',
          textColor: 'text-emerald-600',
          badge: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        };
      case 'YELLOW':
        return {
          glow: 'shadow-[0_0_14px_4px_rgba(234,179,8,0.4)]',
          bg: 'bg-yellow-400',
          ring: 'ring-2 ring-yellow-300',
          label: 'Warning',
          sublabel: 'Minor adjustments needed',
          textColor: 'text-yellow-600',
          badge: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
        };
      default:
        return {
          glow: '',
          bg: 'bg-slate-300',
          ring: 'ring-2 ring-slate-200',
          label: 'Unknown',
          sublabel: 'No data received',
          textColor: 'text-slate-500',
          badge: 'bg-slate-100 text-slate-500 border border-slate-200',
        };
    }
  };

  const led = getLEDConfig(ledColor);

  // Shared card: flex column so content can be spaced top-to-bottom evenly
  const cardClass =
    'bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-4 min-w-0';

  return (
    <div className="grid grid-cols-3 gap-4">

      {/* ── MQTT Connection ── */}
      <div className={cardClass}>
        {/* Top row: icon + label */}
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl flex-shrink-0 ${isConnected ? 'bg-emerald-50' : 'bg-red-50'}`}>
            {isConnected
              ? <Wifi className="w-4 h-4 text-emerald-500" />
              : <WifiOff className="w-4 h-4 text-red-400" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-700 truncate">MQTT Connection</p>
            <p className="text-xs text-slate-400 mt-0.5">Broker status</p>
          </div>
        </div>

        {/* Bottom: status pill */}
        <div className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border w-full justify-center
          ${isConnected
            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
            : 'bg-red-50 text-red-500 border-red-200'}`}>
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-400'}`} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {/* ── Water Pump ── */}
      <div className={cardClass}>
        {/* Top row: icon + label + status badge */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 flex-shrink-0">
            <Droplet className="w-4 h-4 text-blue-500" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-700 truncate">Water Pump</p>
            <p className="text-xs text-slate-400 mt-0.5">Irrigation control</p>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border flex-shrink-0
            ${pumpStatus === 'ON'
              ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
              : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
            {pumpStatus ?? 'Unknown'}
          </span>
        </div>

        {/* Bottom: segmented toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            onClick={() => onTogglePump('ON')}
            disabled={!isConnected}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all duration-200
              ${pumpStatus === 'ON'
                ? 'bg-white text-emerald-600 shadow-sm border border-slate-200'
                : 'text-slate-400 hover:text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed'}`}>
            Turn On
          </button>
          <button
            onClick={() => onTogglePump('OFF')}
            disabled={!isConnected}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all duration-200
              ${pumpStatus === 'OFF'
                ? 'bg-white text-slate-700 shadow-sm border border-slate-200'
                : 'text-slate-400 hover:text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed'}`}>
            Turn Off
          </button>
        </div>
      </div>

      {/* ── Status LED ── */}
      <div className={cardClass}>
        {/* Top row: icon + label + badge */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 flex-shrink-0">
            <Lightbulb className="w-4 h-4 text-amber-500" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-700 truncate">Status LED</p>
            <p className="text-xs text-slate-400 mt-0.5">System indicator</p>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${led.badge}`}>
            {led.label}
          </span>
        </div>

        {/* Bottom: LED bulb + status text */}
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full flex-shrink-0 ${led.bg} ${led.ring} ${led.glow} animate-pulse`} />
          <div className="min-w-0">
            <p className={`text-sm font-semibold truncate ${led.textColor}`}>{led.label}</p>
            <p className="text-xs text-slate-400 mt-0.5 truncate">{led.sublabel}</p>
          </div>
        </div>
      </div>

    </div>
  );
};