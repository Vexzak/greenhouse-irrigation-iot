import React from 'react';
import { AlertCircle, Info, AlertTriangle, Trash2 } from 'lucide-react';
import { ActivityLog as ActivityLogType } from '@/contexts/MQTTContext';

interface ActivityLogProps {
  logs: ActivityLogType[];
  onClearLogs: () => void;
}

export const ActivityLog: React.FC<ActivityLogProps> = ({ logs, onClearLogs }) => {

  const LOG_CONFIG = {
    error: {
      icon: <AlertCircle style={{ width: 15, height: 15, color: '#be123c', flexShrink: 0 }} />,
      bg: '#fff1f2',
      border: '#fecdd3',
      text: '#be123c',
      dot: '#ef4444',
      label: 'Errors',
      countColor: '#be123c',
      countBg: '#fff1f2',
    },
    warning: {
      icon: <AlertTriangle style={{ width: 15, height: 15, color: '#92400e', flexShrink: 0 }} />,
      bg: '#fffbeb',
      border: '#fde68a',
      text: '#92400e',
      dot: '#f59e0b',
      label: 'Warnings',
      countColor: '#92400e',
      countBg: '#fffbeb',
    },
    info: {
      icon: <Info style={{ width: 15, height: 15, color: '#1d4ed8', flexShrink: 0 }} />,
      bg: '#eff6ff',
      border: '#bfdbfe',
      text: '#1d4ed8',
      dot: '#3b82f6',
      label: 'Info',
      countColor: '#1d4ed8',
      countBg: '#eff6ff',
    },
  };

  const getConfig = (type: string) =>
    LOG_CONFIG[type as keyof typeof LOG_CONFIG] ?? LOG_CONFIG.info;

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const infoCount    = logs.filter((l) => l.type === 'info').length;
  const warningCount = logs.filter((l) => l.type === 'warning').length;
  const errorCount   = logs.filter((l) => l.type === 'error').length;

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
        borderBottom: logs.length > 0 ? '1px solid rgba(0,0,0,0.06)' : 'none',
      }}>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#111827', letterSpacing: '-0.2px' }}>
            Activity Log
          </p>
          <p style={{ margin: '2px 0 0', fontSize: 11, color: '#6b7280' }}>
            {logs.length} {logs.length === 1 ? 'event' : 'events'} recorded
          </p>
        </div>

        {logs.length > 0 && (
          <button
            onClick={onClearLogs}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 13px', borderRadius: 99,
              border: '1px solid #fecdd3', background: '#fff1f2',
              color: '#be123c', fontSize: 12, fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
            }}
          >
            <Trash2 style={{ width: 13, height: 13 }} />
            Clear
          </button>
        )}
      </div>

      {/* ── Stats pills ── */}
      {logs.length > 0 && (
        <div style={{
          display: 'flex', gap: 8, padding: '12px 20px',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
        }}>
          {[
            { label: 'Info',     count: infoCount,    config: LOG_CONFIG.info    },
            { label: 'Warnings', count: warningCount, config: LOG_CONFIG.warning },
            { label: 'Errors',   count: errorCount,   config: LOG_CONFIG.error   },
          ].map(({ label, count, config }) => (
            <div key={label} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '4px 10px', borderRadius: 99,
              background: config.countBg, border: `1px solid ${config.border}`,
            }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: config.countColor }}>{count}</span>
              <span style={{ fontSize: 11, color: config.countColor, opacity: 0.75 }}>{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Log list ── */}
      <div style={{
        maxHeight: 420,
        overflowY: 'auto',
        padding: logs.length > 0 ? '10px 12px' : 0,
      }}>
        {logs.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[...logs].reverse().map((log) => {
              const c = getConfig(log.type);
              return (
                <div
                  key={log.id}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10,
                    padding: '10px 13px', borderRadius: 12,
                    background: c.bg, border: `1px solid ${c.border}`,
                    transition: 'opacity 0.2s',
                  }}
                >
                  {/* Dot + icon */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1, flexShrink: 0 }}>
                    <span style={{
                      width: 6, height: 6, borderRadius: '50%',
                      background: c.dot, flexShrink: 0, marginTop: 1,
                    }} />
                    {c.icon}
                  </div>

                  {/* Message */}
                  <p style={{
                    margin: 0, flex: 1, fontSize: 13, color: '#374151',
                    lineHeight: 1.5, wordBreak: 'break-word',
                  }}>
                    {log.message}
                  </p>

                  {/* Timestamp */}
                  <span style={{
                    flexShrink: 0, fontSize: 10, fontWeight: 500,
                    color: c.text, opacity: 0.65,
                    background: 'rgba(255,255,255,0.6)',
                    padding: '2px 7px', borderRadius: 99,
                    border: `1px solid ${c.border}`,
                    whiteSpace: 'nowrap', marginTop: 1,
                  }}>
                    {formatTime(log.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: 160, gap: 8,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: '#f3f4f6', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Info style={{ width: 18, height: 18, color: '#9ca3af' }} />
            </div>
            <p style={{ margin: 0, fontSize: 13, color: '#9ca3af', fontWeight: 500 }}>No activity yet</p>
            <p style={{ margin: 0, fontSize: 11, color: '#d1d5db' }}>Events will appear here as they occur</p>
          </div>
        )}
      </div>

      {/* ── Scrollbar style ── */}
      <style>{`
        div::-webkit-scrollbar { width: 4px; }
        div::-webkit-scrollbar-track { background: transparent; }
        div::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 99px; }
      `}</style>
    </div>
  );
};