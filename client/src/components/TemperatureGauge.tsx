import React, { useEffect, useState } from 'react';
import { Thermometer } from 'lucide-react';

interface TemperatureGaugeProps {
  temperature: number | null;
  isLoading?: boolean;
}

export const TemperatureGauge: React.FC<TemperatureGaugeProps> = ({ temperature, isLoading = false }) => {
  const [animated, setAnimated] = useState(0);

  const temp = temperature ?? 0;
  // Range: -10°C to 40°C → 0–100%
  const percentage = Math.min(Math.max((temp + 10) / 50 * 100, 0), 100);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(percentage), 150);
    return () => clearTimeout(t);
  }, [percentage]);

  const getZone = (t: number) => {
    if (t < 15) return { label: 'Cold',    status: 'Heating Needed',   color: '#2563eb', light: '#eff6ff', border: '#bfdbfe', dot: '#60a5fa', warn: true  };
    if (t < 20) return { label: 'Cool',    status: 'Below Optimal',    color: '#0284c7', light: '#f0f9ff', border: '#bae6fd', dot: '#38bdf8', warn: false };
    if (t < 26) return { label: 'Optimal', status: 'Perfect Range',    color: '#16a34a', light: '#f0fdf4', border: '#bbf7d0', dot: '#22c55e', warn: false };
    if (t < 30) return { label: 'Warm',    status: 'Monitor Closely',  color: '#d97706', light: '#fffbeb', border: '#fde68a', dot: '#f59e0b', warn: false };
    return       { label: 'Hot',     status: 'Cooling Required',  color: '#dc2626', light: '#fff1f2', border: '#fecdd3', dot: '#f87171', warn: true  };
  };

  const zone = getZone(temp);

  const RADIUS = 42;
  const CIRC = 2 * Math.PI * RADIUS;
  const dash = (animated / 100) * CIRC;

  // Temp zones along -10 to 40 scale
  const zones = [
    { start: 0,   end: 50,  color: '#2563eb', label: 'Cold'    }, // -10 to 15°C
    { start: 50,  end: 60,  color: '#0284c7', label: 'Cool'    }, // 15 to 20°C
    { start: 60,  end: 72,  color: '#16a34a', label: 'Optimal' }, // 20 to 26°C
    { start: 72,  end: 80,  color: '#d97706', label: 'Warm'    }, // 26 to 30°C
    { start: 80,  end: 100, color: '#dc2626', label: 'Hot'     }, // 30 to 40°C
  ];

  const activeZoneIndex = zones.findIndex(z => percentage >= z.start && percentage < z.end);

  if (isLoading) {
    return (
      <div style={s.card}>
        <style>{css}</style>
        <div style={s.loader}>
          <div style={{ ...s.loaderDot, background: '#fee2e2', border: '2px solid #dc2626' }} className="tg-pulse" />
          <span style={s.loaderText}>Reading sensor…</span>
        </div>
      </div>
    );
  }

  return (
    <div style={s.card}>
      <style>{css}</style>

      {/* Header */}
      <div style={s.header}>
        <div style={{ ...s.iconWrap, background: zone.light, border: `1.5px solid ${zone.border}` }}>
          <Thermometer size={16} color={zone.color} strokeWidth={2.2} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={s.title}>Air Temperature</div>
          <div style={s.subtitle}>Live sensor reading</div>
        </div>
        <div style={{ ...s.statusPill, background: zone.light, border: `1px solid ${zone.border}`, color: zone.color }}>
          <span style={{ ...s.statusDot, background: zone.dot }} className={zone.warn ? 'tg-warn' : 'tg-blink'} />
          {zone.status}
        </div>
      </div>

      {/* Body */}
      <div style={s.body}>

        {/* Left */}
        <div style={s.left}>
          <div style={s.bigWrap}>
            <span style={{ ...s.bigNum, color: zone.color }}>{temp.toFixed(1)}</span>
            <span style={{ ...s.bigUnit, color: zone.color }}>°C</span>
          </div>

          <div style={{ ...s.zoneBadge, background: zone.light, border: `1px solid ${zone.border}`, color: zone.color }}>
            {zone.label}
          </div>

          {/* Segmented bar */}
          <div style={s.barWrap}>
            <div style={s.barTrack}>
              {zones.map((z, i) => (
                <div key={i} style={{
                  flex: z.end - z.start,
                  background: z.color,
                  opacity: i === activeZoneIndex ? 1 : 0.15,
                  transition: 'opacity 0.4s ease',
                  borderRadius: i === 0 ? '99px 0 0 99px' : i === zones.length - 1 ? '0 99px 99px 0' : '0',
                }} />
              ))}
            </div>
            <div style={{
              ...s.barDot,
              left: `calc(${Math.min(Math.max(percentage, 2), 97)}% - 6px)`,
              background: zone.color,
            }} />
          </div>

          {/* Zone labels */}
          <div style={s.barLabels}>
            {zones.map((z, i) => (
              <span key={i} style={{ ...s.barLabel, color: z.color }}>{z.label}</span>
            ))}
          </div>

          {/* Stats */}
          <div style={s.statsRow}>
            {[
              { label: 'Min Safe', val: '15°C' },
              { label: 'Target',   val: '22–26°C' },
              { label: 'Max Safe', val: '30°C' },
            ].map(({ label, val }) => (
              <div key={label} style={s.stat}>
                <div style={s.statLabel}>{label}</div>
                <div style={{ ...s.statVal, color: zone.color }}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: circular gauge */}
        <div style={s.gaugeWrap}>
          <svg viewBox="0 0 100 100" style={s.gaugeSvg}>
            <defs>
              <linearGradient id="tg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={zone.dot} />
                <stop offset="100%" stopColor={zone.color} />
              </linearGradient>
            </defs>

            {/* Track */}
            <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="#f3f4f6" strokeWidth="7" />

            {/* Zone segments */}
            {zones.map((z, i) => {
              const segLen = ((z.end - z.start) / 100) * CIRC - 2;
              const segOffset = (z.start / 100) * CIRC;
              return (
                <circle key={i} cx="50" cy="50" r={RADIUS} fill="none"
                  stroke={z.color} strokeWidth="7"
                  strokeDasharray={`${segLen} ${CIRC - segLen}`}
                  strokeDashoffset={CIRC / 4 - segOffset}
                  opacity="0.15"
                />
              );
            })}

            {/* Progress */}
            <circle cx="50" cy="50" r={RADIUS} fill="none"
              stroke="url(#tg-grad)" strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${CIRC - dash}`}
              strokeDashoffset={CIRC / 4}
              style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.34,1.56,0.64,1)' }}
            />

            {/* Center */}
            <text x="50" y="44" textAnchor="middle" fontSize="15" fontWeight="700"
              fill={zone.color} fontFamily="'DM Mono', monospace">
              {temp.toFixed(1)}
            </text>
            <text x="50" y="54" textAnchor="middle" fontSize="8" fontWeight="600"
              fill={zone.color} fontFamily="'DM Mono', monospace" opacity="0.7">
              °C
            </text>
            <text x="50" y="63" textAnchor="middle" fontSize="5"
              fill="#9ca3af" fontFamily="sans-serif" letterSpacing="0.8">
              TEMP
            </text>
          </svg>

          <div style={s.gaugeFooter}>
            <span style={{ ...s.gaugeFooterLabel, color: '#2563eb' }}>-10°</span>
            <span style={{ fontSize: 10, color: '#d1d5db' }}>──</span>
            <span style={{ ...s.gaugeFooterLabel, color: '#dc2626' }}>40°</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── Styles ─────────────────────────────────────────── */
const s: Record<string, React.CSSProperties> = {
  card: {
    background: 'rgba(255,255,255,0.85)',
    backdropFilter: 'blur(12px)',
    borderRadius: 18,
    border: '1px solid rgba(0,0,0,0.07)',
    padding: '22px 24px',
    fontFamily: "'DM Sans','Segoe UI',sans-serif",
    color: '#111827',
  },
  header: {
    display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
  },
  iconWrap: {
    width: 36, height: 36, borderRadius: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  title: { fontSize: 14, fontWeight: 700, color: '#111827', letterSpacing: '-0.1px' },
  subtitle: { fontSize: 11, color: '#6b7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' },
  statusPill: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 11, fontWeight: 600, padding: '4px 10px',
    borderRadius: 99, whiteSpace: 'nowrap' as const, letterSpacing: '0.02em',
  },
  statusDot: { width: 6, height: 6, borderRadius: '50%', flexShrink: 0 },
  body: { display: 'flex', gap: 20, alignItems: 'center' },
  left: { flex: 1, minWidth: 0 },
  bigWrap: { display: 'flex', alignItems: 'flex-end', gap: 2, lineHeight: 1, marginBottom: 6 },
  bigNum: { fontSize: 52, fontWeight: 800, fontFamily: "'DM Mono','Fira Code',monospace", letterSpacing: '-2px', transition: 'color 0.3s' },
  bigUnit: { fontSize: 22, fontWeight: 700, fontFamily: "'DM Mono',monospace", paddingBottom: 6, transition: 'color 0.3s' },
  zoneBadge: {
    display: 'inline-block', fontSize: 11, fontWeight: 700,
    padding: '3px 10px', borderRadius: 99,
    letterSpacing: '0.06em', textTransform: 'uppercase' as const, marginBottom: 16,
  },
  barWrap: { position: 'relative', marginBottom: 6 },
  barTrack: { display: 'flex', height: 6, borderRadius: 99, overflow: 'hidden', gap: 2 },
  barDot: {
    position: 'absolute', top: -3, width: 12, height: 12,
    borderRadius: '50%', border: '2px solid white',
    boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
    transition: 'left 0.9s cubic-bezier(0.34,1.56,0.64,1)',
  },
  barLabels: { display: 'flex', justifyContent: 'space-between', marginTop: 4 },
  barLabel: { fontSize: 9, fontWeight: 600, letterSpacing: '0.03em' },
  statsRow: {
    display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
    gap: 8, marginTop: 16,
    paddingTop: 14, borderTop: '1px solid #f3f4f6',
  },
  stat: { textAlign: 'center' as const },
  statLabel: { fontSize: 10, color: '#9ca3af', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 2 },
  statVal: { fontSize: 12, fontWeight: 700, fontFamily: "'DM Mono',monospace" },
  gaugeWrap: { flexShrink: 0, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 6 },
  gaugeSvg: { width: 150, height: 150 },
  gaugeFooter: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 10 },
  gaugeFooterLabel: { fontWeight: 700, fontFamily: "'DM Mono',monospace" },
  loader: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', height: 200, gap: 10 },
  loaderDot: { width: 28, height: 28, borderRadius: '50%' },
  loaderText: { fontSize: 12, color: '#9ca3af', letterSpacing: '0.05em' },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;700;800&display=swap');
  @keyframes tg-blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
  .tg-blink { animation: tg-blink 2s ease-in-out infinite; }
  @keyframes tg-warn { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.3)} }
  .tg-warn { animation: tg-warn 1s ease-in-out infinite; }
  @keyframes tg-pulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.2);opacity:0.6} }
  .tg-pulse { animation: tg-pulse 1.4s ease-in-out infinite; }
`;

export default TemperatureGauge;