import React, { useEffect, useState } from 'react';
import { Droplets } from 'lucide-react';

interface HumidityGaugeProps {
  humidity: number | null;
  isLoading?: boolean;
}

export const HumidityGauge: React.FC<HumidityGaugeProps> = ({ humidity, isLoading = false }) => {
  const [animated, setAnimated] = useState(0);

  const hum = humidity ?? 0;
  const percentage = Math.min(Math.max(hum, 0), 100);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(percentage), 150);
    return () => clearTimeout(t);
  }, [percentage]);

  const getZone = (h: number) => {
    if (h < 30) return { label: 'Critically Dry', status: 'Irrigation Required', color: '#ea580c', light: '#fff7ed', border: '#fed7aa', dot: '#f97316', warn: true };
    if (h < 40) return { label: 'Dry',            status: 'Irrigation Needed',   color: '#d97706', light: '#fffbeb', border: '#fde68a', dot: '#f59e0b', warn: true };
    if (h < 60) return { label: 'Optimal',         status: 'Good Conditions',     color: '#16a34a', light: '#f0fdf4', border: '#bbf7d0', dot: '#22c55e', warn: false };
    if (h < 80) return { label: 'Humid',            status: 'Monitor Closely',     color: '#0284c7', light: '#eff6ff', border: '#bae6fd', dot: '#38bdf8', warn: false };
    return       { label: 'Saturated',              status: 'Reduce Watering',     color: '#7c3aed', light: '#f5f3ff', border: '#ddd6fe', dot: '#a78bfa', warn: true };
  };

  const zone = getZone(hum);

  const RADIUS = 42;
  const CIRC = 2 * Math.PI * RADIUS;
  const dash = (animated / 100) * CIRC;

  const zones = [
    { start: 0,  end: 30,  color: '#f97316' },
    { start: 30, end: 60,  color: '#16a34a' },
    { start: 60, end: 80,  color: '#0284c7' },
    { start: 80, end: 100, color: '#7c3aed' },
  ];

  if (isLoading) {
    return (
      <div style={s.card}>
        <style>{css}</style>
        <div style={s.loader}>
          <div style={{ ...s.loaderDot, background: '#dcfce7', border: '2px solid #16a34a' }} className="hg-pulse" />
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
          <Droplets size={16} color={zone.color} strokeWidth={2.2} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={s.title}>Soil Humidity</div>
          <div style={s.subtitle}>Live sensor reading</div>
        </div>
        <div style={{ ...s.statusPill, background: zone.light, border: `1px solid ${zone.border}`, color: zone.color }}>
          <span style={{ ...s.statusDot, background: zone.dot }} className={zone.warn ? '' : 'hg-blink'} />
          {zone.status}
        </div>
      </div>

      {/* Body: left = numbers + bar, right = circular gauge */}
      <div style={s.body}>

        {/* Left */}
        <div style={s.left}>
          <div style={s.bigWrap}>
            <span style={{ ...s.bigNum, color: zone.color }}>{hum.toFixed(1)}</span>
            <span style={{ ...s.bigUnit, color: zone.color }}>%</span>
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
                  opacity: hum >= z.start && hum < z.end ? 1 : 0.15,
                  transition: 'opacity 0.4s ease',
                  borderRadius: i === 0 ? '99px 0 0 99px' : i === zones.length - 1 ? '0 99px 99px 0' : '0',
                }} />
              ))}
            </div>
            <div style={{ ...s.barDot, left: `calc(${Math.min(percentage, 97)}% - 6px)`, background: zone.color }} />
          </div>

          <div style={s.barLabels}>
            {['Dry', 'Good', 'Humid', 'Wet'].map((l, i) => (
              <span key={l} style={{ ...s.barLabel, color: zones[i].color }}>{l}</span>
            ))}
          </div>

          {/* Stats */}
          <div style={s.statsRow}>
            {[
              { label: 'Min Safe', val: '40%' },
              { label: 'Max Safe', val: '80%' },
              { label: 'Range',    val: '40–80%' },
            ].map(({ label, val }) => (
              <div key={label} style={s.stat}>
                <div style={s.statLabel}>{label}</div>
                <div style={{ ...s.statVal, color: zone.color }}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: gauge */}
        <div style={s.gaugeWrap}>
          <svg viewBox="0 0 100 100" style={s.gaugeSvg}>
            <defs>
              <linearGradient id="hg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={zone.dot} />
                <stop offset="100%" stopColor={zone.color} />
              </linearGradient>
            </defs>

            {/* Background track */}
            <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="#f3f4f6" strokeWidth="7" />

            {/* Zone color segments (faint) */}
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

            {/* Progress arc */}
            <circle cx="50" cy="50" r={RADIUS} fill="none"
              stroke="url(#hg-grad)" strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${CIRC - dash}`}
              strokeDashoffset={CIRC / 4}
              style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.34,1.56,0.64,1)' }}
            />

            {/* Center text */}
            <text x="50" y="46" textAnchor="middle" fontSize="17" fontWeight="700"
              fill={zone.color} fontFamily="'DM Mono', monospace">
              {percentage.toFixed(0)}%
            </text>
            <text x="50" y="57" textAnchor="middle" fontSize="5"
              fill="#9ca3af" fontFamily="sans-serif" letterSpacing="0.8">
              HUMIDITY
            </text>
          </svg>

          <div style={s.gaugeFooter}>
            <span style={{ ...s.gaugeFooterLabel, color: '#f97316' }}>0%</span>
            <span style={{ fontSize: 10, color: '#d1d5db' }}>──</span>
            <span style={{ ...s.gaugeFooterLabel, color: '#7c3aed' }}>100%</span>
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
  barLabel: { fontSize: 10, fontWeight: 600, letterSpacing: '0.04em' },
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
  @keyframes hg-blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
  .hg-blink { animation: hg-blink 2s ease-in-out infinite; }
  @keyframes hg-pulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.2);opacity:0.6} }
  .hg-pulse { animation: hg-pulse 1.4s ease-in-out infinite; }
`;

export default HumidityGauge;