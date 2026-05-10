import React, { useState, useEffect } from 'react';
import { Settings, Wifi, WifiOff, Check, X, Edit3, Radio } from 'lucide-react';

interface BrokerConnectionProps {
  brokerUrl: string;
  onBrokerUrlChange: (url: string) => void;
  isConnected: boolean;
}

export const BrokerConnection: React.FC<BrokerConnectionProps> = ({
  brokerUrl,
  onBrokerUrlChange,
  isConnected,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempUrl, setTempUrl] = useState(brokerUrl);
  const [saved, setSaved] = useState(false);
  const [inputError, setInputError] = useState(false);

  // Sync if prop changes externally
  useEffect(() => {
    setTempUrl(brokerUrl);
  }, [brokerUrl]);

  const handleSave = () => {
    const trimmed = tempUrl.trim();
    if (!trimmed) {
      setInputError(true);
      return;
    }
    onBrokerUrlChange(trimmed);
    setIsEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCancel = () => {
    setTempUrl(brokerUrl);
    setIsEditing(false);
    setInputError(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') handleCancel();
  };

  // Parse URL parts for display
  const parseUrl = (url: string) => {
    try {
      const u = new URL(url);
      return {
        protocol: u.protocol.replace(':', ''),
        host: u.hostname,
        port: u.port || (u.protocol === 'wss:' ? '443' : '80'),
      };
    } catch {
      return null;
    }
  };

  const parsed = parseUrl(brokerUrl);

  return (
    <div style={styles.card}>
      {/* Header row */}
      <div style={styles.header}>
        <div style={styles.iconWrap}>
          <Settings style={{ width: 18, height: 18, stroke: '#7c3aed' }} />
        </div>

        <div style={{ flex: 1 }}>
          <p style={styles.title}>MQTT Broker</p>
          <p style={styles.subtitle}>WebSocket configuration</p>
        </div>

        {/* Connection badge */}
        <div style={{
          ...styles.connBadge,
          background: isConnected ? '#f0fdf4' : '#fafafa',
          border: `1px solid ${isConnected ? '#bbf7d0' : '#e5e7eb'}`,
          color: isConnected ? '#15803d' : '#9ca3af',
        }}>
          <span style={{
            ...styles.connDot,
            background: isConnected ? '#16a34a' : '#d1d5db',
            boxShadow: isConnected ? '0 0 0 3px rgba(22,163,74,0.2)' : 'none',
            animation: isConnected ? 'connPulse 2.5s ease-in-out infinite' : 'none',
          }} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {/* Divider */}
      <div style={styles.divider} />

      {/* URL parsed display (non-editing) */}
      {!isEditing && parsed && (
        <div style={styles.parsedRow}>
          <div style={styles.parsedChip}>
            <span style={{ ...styles.chipLabel, color: '#7c3aed', background: '#f5f3ff' }}>
              {parsed.protocol}
            </span>
          </div>
          <div style={styles.parsedChip}>
            <span style={{ ...styles.chipLabel, color: '#0369a1', background: '#f0f9ff' }}>
              {parsed.host}
            </span>
          </div>
          <div style={styles.parsedChip}>
            <span style={{ ...styles.chipLabel, color: '#b45309', background: '#fffbeb' }}>
              :{parsed.port}
            </span>
          </div>
        </div>
      )}

      {/* URL display / edit area */}
      {isEditing ? (
        <div style={styles.editArea}>
          <div style={styles.inputWrap}>
            <Radio style={{
              width: 14, height: 14,
              stroke: inputError ? '#dc2626' : '#9ca3af',
              flexShrink: 0,
            }} />
            <input
              autoFocus
              type="text"
              value={tempUrl}
              onChange={(e) => { setTempUrl(e.target.value); setInputError(false); }}
              onKeyDown={handleKeyDown}
              placeholder="ws://localhost:9001"
              style={{
                ...styles.input,
                borderColor: inputError ? '#fca5a5' : 'transparent',
                background: inputError ? '#fff1f2' : 'transparent',
              }}
            />
          </div>
          {inputError && (
            <p style={styles.errorMsg}>Please enter a valid broker URL</p>
          )}
          <div style={styles.btnRow}>
            <button onClick={handleCancel} style={styles.cancelBtn}>
              <X style={{ width: 13, height: 13 }} />
              Cancel
            </button>
            <button onClick={handleSave} style={styles.saveBtn}>
              <Check style={{ width: 13, height: 13 }} />
              Save URL
            </button>
          </div>
          <p style={styles.hint}>Press Enter to save · Esc to cancel</p>
        </div>
      ) : (
        <div style={styles.viewArea}>
          <div style={styles.urlBox}>
            <code style={styles.urlText}>{brokerUrl}</code>
          </div>
          <button
            onClick={() => setIsEditing(true)}
            style={styles.editBtn}
          >
            {saved ? (
              <>
                <Check style={{ width: 14, height: 14, stroke: '#16a34a' }} />
                <span style={{ color: '#16a34a' }}>Saved!</span>
              </>
            ) : (
              <>
                <Edit3 style={{ width: 14, height: 14 }} />
                Edit Broker URL
              </>
            )}
          </button>
        </div>
      )}

      {/* Footer signal strength / latency decoration */}
      <div style={styles.footer}>
        <div style={styles.footerLeft}>
          <WifiOff style={{
            width: 11, height: 11,
            stroke: isConnected ? '#16a34a' : '#d1d5db',
            display: isConnected ? 'none' : 'block',
          }} />
          <Wifi style={{
            width: 11, height: 11,
            stroke: isConnected ? '#16a34a' : '#d1d5db',
            display: isConnected ? 'block' : 'none',
          }} />
          <span style={{ ...styles.footerText, color: isConnected ? '#16a34a' : '#9ca3af' }}>
            {isConnected ? 'Broker reachable' : 'No broker connection'}
          </span>
        </div>
        {/* Signal bars */}
        <div style={styles.signalBars}>
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                width: 3,
                height: 4 + i * 3,
                borderRadius: 2,
                background: isConnected && i <= 3 ? '#16a34a' : '#e5e7eb',
                transition: 'background 0.4s',
              }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes connPulse {
          0%, 100% { box-shadow: 0 0 0 3px rgba(22,163,74,0.2); }
          50%       { box-shadow: 0 0 0 5px rgba(22,163,74,0.08); }
        }
      `}</style>
    </div>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#ffffff',
    borderRadius: 20,
    padding: '20px',
    boxShadow: '0 2px 16px rgba(0,0,0,0.07), 0 1px 3px rgba(0,0,0,0.04)',
    border: '1px solid rgba(0,0,0,0.06)',
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
  },

  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 11,
    marginBottom: 16,
  },

  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    background: '#f5f3ff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  title: {
    margin: 0,
    fontSize: 14,
    fontWeight: 600,
    color: '#111827',
    lineHeight: 1.2,
  },

  subtitle: {
    margin: 0,
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 1,
  },

  connBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    padding: '5px 11px',
    borderRadius: 99,
    fontSize: 12,
    fontWeight: 600,
    transition: 'all 0.4s',
    whiteSpace: 'nowrap',
  },

  connDot: {
    display: 'inline-block',
    width: 7,
    height: 7,
    borderRadius: '50%',
    flexShrink: 0,
    transition: 'all 0.4s',
  },

  divider: {
    height: 1,
    background: 'rgba(0,0,0,0.05)',
    margin: '0 0 14px',
  },

  parsedRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
    flexWrap: 'wrap',
  },

  parsedChip: {
    display: 'flex',
    alignItems: 'center',
  },

  chipLabel: {
    fontSize: 11,
    fontWeight: 600,
    padding: '3px 9px',
    borderRadius: 6,
    fontFamily: 'monospace',
    letterSpacing: '0.01em',
  },

  viewArea: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },

  urlBox: {
    background: '#f9fafb',
    border: '1px solid rgba(0,0,0,0.07)',
    borderRadius: 10,
    padding: '10px 14px',
  },

  urlText: {
    fontSize: 13,
    color: '#374151',
    wordBreak: 'break-all',
    fontFamily: 'monospace',
  },

  editBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    width: '100%',
    padding: '9px',
    borderRadius: 10,
    border: '1px solid rgba(0,0,0,0.1)',
    background: '#fff',
    color: '#374151',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.18s',
    fontFamily: 'inherit',
  },

  editArea: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },

  inputWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    background: '#f9fafb',
    border: '1.5px solid #a78bfa',
    borderRadius: 10,
    padding: '9px 12px',
    transition: 'all 0.2s',
  },

  input: {
    flex: 1,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontSize: 13,
    color: '#111827',
    fontFamily: 'monospace',
  },

  errorMsg: {
    margin: 0,
    fontSize: 11,
    color: '#dc2626',
    paddingLeft: 2,
  },

  btnRow: {
    display: 'flex',
    gap: 8,
  },

  cancelBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '9px',
    borderRadius: 10,
    border: '1px solid rgba(0,0,0,0.1)',
    background: '#fff',
    color: '#6b7280',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.18s',
  },

  saveBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '9px',
    borderRadius: 10,
    border: 'none',
    background: '#7c3aed',
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
    boxShadow: '0 2px 8px rgba(124,58,237,0.3)',
    transition: 'all 0.18s',
  },

  hint: {
    margin: 0,
    fontSize: 10.5,
    color: '#9ca3af',
    textAlign: 'center',
  },

  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTop: '1px solid rgba(0,0,0,0.05)',
  },

  footerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },

  footerText: {
    fontSize: 11,
    fontWeight: 500,
    transition: 'color 0.4s',
  },

  signalBars: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 2,
  },
};