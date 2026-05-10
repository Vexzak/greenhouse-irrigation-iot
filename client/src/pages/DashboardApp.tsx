import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMQTT } from "@/contexts/MQTTContext";
import { TemperatureGauge } from "@/components/TemperatureGauge";
import { HumidityGauge } from "@/components/HumidityGauge";
import { SystemStatus } from "@/components/SystemStatus";
import { EnvironmentChart } from "@/components/EnvironmentChart";
import { ActivityLog } from "@/components/ActivityLog";
import { BrokerConnection } from "@/components/BrokerConnection";
import {
  Menu,
  Leaf,
  LineChart,
  NotebookText,
  Settings,
  Wifi,
  FlaskConical,
  Bell,
  X,
  Zap,
  ZapOff,
  Thermometer,
  Droplets,
  AlertTriangle,
  CheckCircle,
  Info,
  Users,
  UserPlus,
  Trash2,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import clsx from "clsx";

// ─── Thresholds ───────────────────────────────────────────────────────────────
const THRESHOLDS = {
  temperature: { min: 15, targetLow: 22, targetHigh: 26, max: 30 },
  humidity:    { min: 40, max: 80 },
};

// ─── Types ────────────────────────────────────────────────────────────────────
type TabKey = "hardware" | "trends" | "activity" | "settings" | "members";

interface Toast {
  id: string;
  message: string;
  type: "info" | "warning" | "error" | "success";
}

interface AppSettings {
  tempMin: number;
  tempMax: number;
  tempTargetLow: number;
  tempTargetHigh: number;
  humidityMin: number;
  humidityMax: number;
  alertsEnabled: boolean;
}

interface Member {
  id: string;
  name: string;
  role: "Owner" | "Admin" | "Viewer";
}

const DEFAULT_SETTINGS: AppSettings = {
  tempMin:        THRESHOLDS.temperature.min,
  tempMax:        THRESHOLDS.temperature.max,
  tempTargetLow:  THRESHOLDS.temperature.targetLow,
  tempTargetHigh: THRESHOLDS.temperature.targetHigh,
  humidityMin:    THRESHOLDS.humidity.min,
  humidityMax:    THRESHOLDS.humidity.max,
  alertsEnabled:  true,
};

const DEFAULT_MEMBERS: Member[] = [
  { id: "1", name: "Essak Santy M. Baligod", role: "Owner" },
];

function getMockSystemStatus(
  temp: number,
  humidity: number,
  s: AppSettings,
  autoMode: boolean
) {
  let ledColor: "RED" | "GREEN" | "YELLOW" = "GREEN";
  if (temp > s.tempMax || temp < s.tempMin || humidity < s.humidityMin || humidity > s.humidityMax) {
    ledColor = "RED";
  } else if (temp < s.tempTargetLow || temp > s.tempTargetHigh || humidity < s.humidityMin + 10) {
    ledColor = "YELLOW";
  }
  const pumpStatus: "ON" | "OFF" = autoMode && humidity < s.humidityMin ? "ON" : "OFF";
  return { pumpStatus, ledColor, lastUpdate: Date.now() };
}

// ─── Avatar initials helper ───────────────────────────────────────────────────
function getInitials(name: string) {
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = [
  { bg: "linear-gradient(135deg,#7c3aed,#a78bfa)", shadow: "rgba(124,58,237,0.3)" },
  { bg: "linear-gradient(135deg,#0369a1,#38bdf8)", shadow: "rgba(3,105,161,0.3)"  },
  { bg: "linear-gradient(135deg,#b45309,#fbbf24)", shadow: "rgba(180,83,9,0.3)"   },
  { bg: "linear-gradient(135deg,#be123c,#fb7185)", shadow: "rgba(190,18,60,0.3)"  },
  { bg: "linear-gradient(135deg,#065f46,#34d399)", shadow: "rgba(6,95,70,0.3)"    },
];

function avatarStyle(index: number) {
  const c = AVATAR_COLORS[index % AVATAR_COLORS.length];
  return { background: c.bg, boxShadow: `0 2px 8px ${c.shadow}` };
}

const ROLE_BADGE: Record<Member["role"], { bg: string; border: string; color: string }> = {
  Owner:  { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" },
  Admin:  { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" },
  Viewer: { bg: "#fafafa", border: "#e5e7eb", color: "#6b7280" },
};

// ─── DashboardApp ─────────────────────────────────────────────────────────────
export default function DashboardApp() {
  const {
    connected,
    sensorData,
    systemStatus: mqttSystemStatus,
    activityLogs,
    temperatureHistory,
    humidityHistory,
    togglePump,
    clearLogs,
    brokerUrl,
    setBrokerUrl,
    addMockLog,
  } = useMQTT();

  const [tab, setTab]           = useState<TabKey>("hardware");
  const [mockData, setMockData] = useState(false);
  const [pulseHeader, setPulseHeader] = useState(false);
  const [toasts, setToasts]     = useState<Toast[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [autoMode, setAutoMode] = useState(false);
  const [members, setMembers]   = useState<Member[]>(DEFAULT_MEMBERS);
  const [editMode, setEditMode] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [newName, setNewName]   = useState("");
  const [newRole, setNewRole]   = useState<Member["role"]>("Viewer");
  const prevHumidityRef         = useRef<number | null>(null);
  const alertedRef              = useRef({ tempHigh: false, tempLow: false, humidLow: false, humidHigh: false });

  useEffect(() => {
    setPulseHeader(true);
    const t = setTimeout(() => setPulseHeader(false), 1200);
    return () => clearTimeout(t);
  }, [connected]);

  const addToast = useCallback((message: string, type: Toast["type"] = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (!settings.alertsEnabled) return;
    const temp     = mockData ? MOCK_TEMPERATURE : sensorData?.temperature ?? null;
    const humidity = mockData ? MOCK_HUMIDITY    : sensorData?.humidity    ?? null;
    if (temp === null || humidity === null) return;

    if (temp > settings.tempMax && !alertedRef.current.tempHigh) {
      alertedRef.current.tempHigh = true;
      addToast(`🌡️ Temperature too high: ${temp}°C (max ${settings.tempMax}°C)`, "error");
      addMockLog(`Temperature alert: ${temp}°C exceeds max ${settings.tempMax}°C`, "error");
    } else if (temp <= settings.tempMax) { alertedRef.current.tempHigh = false; }

    if (temp < settings.tempMin && !alertedRef.current.tempLow) {
      alertedRef.current.tempLow = true;
      addToast(`🌡️ Temperature too low: ${temp}°C (min ${settings.tempMin}°C)`, "warning");
      addMockLog(`Temperature alert: ${temp}°C below min ${settings.tempMin}°C`, "warning");
    } else if (temp >= settings.tempMin) { alertedRef.current.tempLow = false; }

    if (humidity < settings.humidityMin && !alertedRef.current.humidLow) {
      alertedRef.current.humidLow = true;
      addToast(`💧 Humidity critically low: ${humidity}% (min ${settings.humidityMin}%)`, "error");
      addMockLog(`Humidity alert: ${humidity}% below min ${settings.humidityMin}%`, "error");
    } else if (humidity >= settings.humidityMin) { alertedRef.current.humidLow = false; }

    if (humidity > settings.humidityMax && !alertedRef.current.humidHigh) {
      alertedRef.current.humidHigh = true;
      addToast(`💧 Humidity too high: ${humidity}% (max ${settings.humidityMax}%)`, "warning");
      addMockLog(`Humidity alert: ${humidity}% exceeds max ${settings.humidityMax}%`, "warning");
    } else if (humidity <= settings.humidityMax) { alertedRef.current.humidHigh = false; }
  }, [sensorData, mockData, settings, addToast, addMockLog]);

  useEffect(() => {
    if (!autoMode) return;
    const humidity = mockData ? MOCK_HUMIDITY : sensorData?.humidity ?? null;
    if (humidity === null) return;
    const prev = prevHumidityRef.current;
    const wasAbove = prev === null || prev >= settings.humidityMin;
    const nowBelow = humidity < settings.humidityMin;
    if (wasAbove && nowBelow) {
      togglePump("ON");
      addToast(`🚿 Auto-pump ON — humidity at ${humidity}%`, "info");
      addMockLog(`Auto-pump activated at humidity ${humidity}%`, "warning");
    } else if (!nowBelow && prev !== null && prev < settings.humidityMin) {
      togglePump("OFF");
      addToast(`✅ Auto-pump OFF — humidity recovered to ${humidity}%`, "success");
      addMockLog(`Auto-pump deactivated, humidity recovered to ${humidity}%`, "info");
    }
    prevHumidityRef.current = humidity;
  }, [sensorData?.humidity, autoMode, mockData, settings.humidityMin, togglePump, addToast, addMockLog]);

  const MOCK_TEMPERATURE = 26.5;
  const MOCK_HUMIDITY    = 62;

  const mockTemperatureHistory = useMemo(
    () => Array.from({ length: 60 }, (_, i) => Number((25 + i * 0.03 + Math.sin(i / 4) * 0.6).toFixed(1))),
    []
  );
  const mockHumidityHistory = useMemo(
    () => Array.from({ length: 60 }, (_, i) => Number((65 - i * 0.04 + Math.cos(i / 5) * 1.2).toFixed(1))),
    []
  );

  const systemStatus = useMemo(() => {
    if (mockData) return getMockSystemStatus(MOCK_TEMPERATURE, MOCK_HUMIDITY, settings, autoMode);
    return mqttSystemStatus;
  }, [mockData, mqttSystemStatus, settings, autoMode]);

  const navItems = useMemo(() => [
    { key: "hardware"  as const, label: "Hardware",           icon: Settings  },
    { key: "activity"  as const, label: "Activity Logs",      icon: NotebookText },
    { key: "trends"    as const, label: "Environment Trends", icon: LineChart  },
    { key: "settings"  as const, label: "Settings",           icon: Settings  },
    { key: "members"   as const, label: "Members",            icon: Users     },
  ], []);

  const warningCount = activityLogs.filter((l) => l.type === "warning" || l.type === "error").length;

  const handleAutoModeToggle = useCallback((next: boolean) => {
    setAutoMode(next);
    addToast(next ? "Auto-pump mode enabled" : "Auto-pump mode disabled", next ? "success" : "info");
    addMockLog(next ? "Auto-pump mode enabled" : "Auto-pump mode disabled", "info");
  }, [addToast, addMockLog]);

  // ── Members handlers ──
  const handleAddMember = useCallback(() => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setMembers((prev) => [...prev, { id: `${Date.now()}`, name: trimmed, role: newRole }]);
    addToast(`${trimmed} added as ${newRole}`, "success");
    setNewName("");
    setNewRole("Viewer");
    setAddingMember(false);
  }, [newName, newRole, addToast]);

  const handleDeleteMember = useCallback((id: string) => {
    setMembers((prev) => {
      const member = prev.find((m) => m.id === id);
      if (member?.role === "Owner") { addToast("Cannot remove the Owner", "error"); return prev; }
      addToast(`${member?.name} removed`, "info");
      return prev.filter((m) => m.id !== id);
    });
  }, [addToast]);

  const renderContent = () => {
    const effectiveTemp     = mockData ? MOCK_TEMPERATURE       : sensorData?.temperature ?? null;
    const effectiveHumidity = mockData ? MOCK_HUMIDITY          : sensorData?.humidity    ?? null;
    const effectiveTempHist = mockData ? mockTemperatureHistory : temperatureHistory;
    const effectiveHumHist  = mockData ? mockHumidityHistory    : humidityHistory;

    if (tab === "trends") return (
      <div className="space-y-6 animate-fadeIn">
        <SectionLabel icon={<LineChart className="w-4 h-4" />} title="Environment Trends" />
        <EnvironmentChart temperatureHistory={effectiveTempHist} humidityHistory={effectiveHumHist} />
      </div>
    );

    if (tab === "activity") return (
      <div className="animate-fadeIn">
        <SectionLabel icon={<NotebookText className="w-4 h-4" />} title="Activity Logs" />
        <ActivityLog logs={activityLogs} onClearLogs={clearLogs} />
      </div>
    );

    if (tab === "settings") return (
      <div className="space-y-6 animate-fadeIn">
        <SectionLabel icon={<Settings className="w-4 h-4" />} title="Configuration" />
        <div className="gh-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-orange-500" />
            <h3 style={{ fontWeight: 600, fontSize: 14, color: "var(--gh-text)", margin: 0 }}>Temperature Thresholds</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <SettingField label="Min Safe (°C)"    value={settings.tempMin}        onChange={(v) => setSettings((s) => ({ ...s, tempMin: v }))}        />
            <SettingField label="Max Safe (°C)"    value={settings.tempMax}        onChange={(v) => setSettings((s) => ({ ...s, tempMax: v }))}        />
            <SettingField label="Target Low (°C)"  value={settings.tempTargetLow}  onChange={(v) => setSettings((s) => ({ ...s, tempTargetLow: v }))}  />
            <SettingField label="Target High (°C)" value={settings.tempTargetHigh} onChange={(v) => setSettings((s) => ({ ...s, tempTargetHigh: v }))} />
          </div>
        </div>
        <div className="gh-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-blue-500" />
            <h3 style={{ fontWeight: 600, fontSize: 14, color: "var(--gh-text)", margin: 0 }}>Humidity Thresholds</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <SettingField label="Min Safe (%)" value={settings.humidityMin} onChange={(v) => setSettings((s) => ({ ...s, humidityMin: v }))} />
            <SettingField label="Max Safe (%)" value={settings.humidityMax} onChange={(v) => setSettings((s) => ({ ...s, humidityMax: v }))} />
          </div>
        </div>
        <div className="gh-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-500" />
            <h3 style={{ fontWeight: 600, fontSize: 14, color: "var(--gh-text)", margin: 0 }}>Automation & Alerts</h3>
          </div>
          <ToggleRow
            label="Auto-Pump Mode"
            sublabel={`Pump activates automatically when humidity drops below ${settings.humidityMin}%`}
            value={autoMode}
            onChange={handleAutoModeToggle}
          />
          <ToggleRow
            label="Alert Notifications"
            sublabel="Show toast alerts when sensor values go out of range"
            value={settings.alertsEnabled}
            onChange={(v) => setSettings((s) => ({ ...s, alertsEnabled: v }))}
          />
        </div>
        <button
          onClick={() => { setSettings(DEFAULT_SETTINGS); setAutoMode(false); addToast("Settings reset to defaults", "info"); }}
          style={{ padding: "8px 18px", borderRadius: 10, border: "1px solid var(--gh-border)", background: "white", color: "var(--gh-muted)", fontSize: 13, cursor: "pointer", fontFamily: "var(--font-body)" }}
        >
          Reset to defaults
        </button>
      </div>
    );

    // ── Members tab ──
    if (tab === "members") return (
      <div className="space-y-6 animate-fadeIn">
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <SectionLabel icon={<Users className="w-4 h-4" />} title="Members" />
          <button
            onClick={() => { setEditMode((v) => !v); setAddingMember(false); }}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "6px 14px", borderRadius: 99,
              border: `1px solid ${editMode ? "#7c3aed44" : "var(--gh-border)"}`,
              background: editMode ? "#f5f3ff" : "white",
              color: editMode ? "#7c3aed" : "var(--gh-muted)",
              fontSize: 12, fontWeight: 500, cursor: "pointer",
              fontFamily: "var(--font-body)", transition: "all 0.2s",
            }}
          >
            <Pencil style={{ width: 13, height: 13 }} />
            {editMode ? "Done editing" : "Edit members"}
          </button>
        </div>

        {/* Member count pill */}
        <p style={{ margin: 0, fontSize: 13, color: "var(--gh-muted)" }}>
          {members.length} {members.length === 1 ? "member" : "members"} with access to this greenhouse.
        </p>

        {/* Members list */}
        <div className="gh-card" style={{ overflow: "hidden" }}>
          {members.map((member, idx) => {
            const badge = ROLE_BADGE[member.role];
            return (
              <div
                key={member.id}
                style={{
                  display: "flex", alignItems: "center", gap: 14,
                  padding: "14px 20px",
                  borderBottom: idx < members.length - 1 ? "1px solid var(--gh-border)" : "none",
                  transition: "background 0.15s",
                }}
              >
                {/* Avatar */}
                <div style={{
                  width: 40, height: 40, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: 14, color: "#fff", flexShrink: 0,
                  ...avatarStyle(idx),
                }}>
                  {getInitials(member.name)}
                </div>

                {/* Name + role */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--gh-text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {member.name}
                    {member.role === "Owner" && (
                      <ShieldCheck style={{ display: "inline", width: 14, height: 14, marginLeft: 6, color: "#15803d", verticalAlign: "middle" }} />
                    )}
                  </p>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--gh-muted)" }}>
                    {member.role === "Owner" ? "Full access · cannot be removed" : member.role}
                  </p>
                </div>

                {/* Role badge */}
                <span style={{
                  flexShrink: 0, padding: "3px 10px", borderRadius: 99,
                  background: badge.bg, border: `1px solid ${badge.border}`,
                  fontSize: 11, fontWeight: 600, color: badge.color,
                }}>
                  {member.role}
                </span>

                {/* Delete button (edit mode only, not for Owner) */}
                {editMode && member.role !== "Owner" && (
                  <button
                    onClick={() => handleDeleteMember(member.id)}
                    style={{
                      flexShrink: 0, width: 30, height: 30, borderRadius: 8,
                      border: "1px solid #fecdd3", background: "#fff1f2",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", transition: "all 0.15s",
                    }}
                    aria-label={`Remove ${member.name}`}
                  >
                    <Trash2 style={{ width: 14, height: 14, color: "#be123c" }} />
                  </button>
                )}

                {/* Spacer when Owner row in edit mode (keeps alignment) */}
                {editMode && member.role === "Owner" && (
                  <div style={{ width: 30, flexShrink: 0 }} />
                )}
              </div>
            );
          })}

          {/* Add member row (edit mode) */}
          {editMode && (
            <div style={{ borderTop: "1px solid var(--gh-border)", padding: "14px 20px" }}>
              {!addingMember ? (
                <button
                  onClick={() => setAddingMember(true)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 16px", borderRadius: 10,
                    border: "1px dashed var(--gh-border)", background: "transparent",
                    color: "var(--gh-muted)", fontSize: 13, fontWeight: 500,
                    cursor: "pointer", width: "100%", justifyContent: "center",
                    fontFamily: "var(--font-body)", transition: "all 0.15s",
                  }}
                >
                  <UserPlus style={{ width: 15, height: 15 }} />
                  Add member
                </button>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "var(--gh-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>New member</p>
                  <input
                    autoFocus
                    type="text"
                    placeholder="Full name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleAddMember(); if (e.key === "Escape") { setAddingMember(false); setNewName(""); } }}
                    style={{
                      padding: "9px 13px", borderRadius: 10,
                      border: "1px solid var(--gh-border)", background: "white",
                      fontSize: 14, color: "var(--gh-text)", fontFamily: "var(--font-body)",
                      outline: "none", width: "100%", boxSizing: "border-box",
                    }}
                  />
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as Member["role"])}
                      style={{
                        padding: "8px 12px", borderRadius: 10, border: "1px solid var(--gh-border)",
                        background: "white", fontSize: 13, color: "var(--gh-text)",
                        fontFamily: "var(--font-body)", cursor: "pointer", outline: "none", flex: 1,
                      }}
                    >
                      <option value="Admin">Admin</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                    <button
                      onClick={handleAddMember}
                      disabled={!newName.trim()}
                      style={{
                        padding: "8px 18px", borderRadius: 10,
                        border: "none", background: newName.trim() ? "#16a34a" : "#d1d5db",
                        color: "white", fontSize: 13, fontWeight: 600,
                        cursor: newName.trim() ? "pointer" : "not-allowed",
                        fontFamily: "var(--font-body)", transition: "background 0.2s",
                      }}
                    >
                      Add
                    </button>
                    <button
                      onClick={() => { setAddingMember(false); setNewName(""); setNewRole("Viewer"); }}
                      style={{
                        padding: "8px 14px", borderRadius: 10,
                        border: "1px solid var(--gh-border)", background: "white",
                        color: "var(--gh-muted)", fontSize: 13, cursor: "pointer",
                        fontFamily: "var(--font-body)",
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );

    // ── Hardware tab ──
    return (
      <div className="space-y-6 animate-fadeIn">
        <SectionLabel icon={<Wifi className="w-4 h-4" />} title="Broker Connection" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <BrokerConnection brokerUrl={brokerUrl} onBrokerUrlChange={setBrokerUrl} isConnected={connected} />
          </div>
          <div className="hidden lg:flex flex-col gap-3">
            <QuickStatCard label="MQTT Status" value={connected ? "Online" : "Offline"} accent={connected ? "#16a34a" : "#dc2626"} bg={connected ? "#f0fdf4" : "#fff1f2"} />
            <QuickStatCard label="Data Mode"   value={mockData ? "Mock" : "Live"}       accent={mockData ? "#d97706" : "#2563eb"}  bg={mockData ? "#fffbeb" : "#eff6ff"}  />
          </div>
        </div>

        <SectionLabel icon={<Settings className="w-4 h-4" />} title="Sensor Readings" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TemperatureGauge temperature={effectiveTemp} />
          <HumidityGauge    humidity={effectiveHumidity} />
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <SectionLabel icon={<Leaf className="w-4 h-4" />} title="System Control" />
          <button
            onClick={() => handleAutoModeToggle(!autoMode)}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "5px 12px", borderRadius: 99,
              border: `1px solid ${autoMode ? "#16a34a44" : "var(--gh-border)"}`,
              background: autoMode ? "#f0fdf4" : "white",
              color: autoMode ? "#16a34a" : "var(--gh-muted)",
              fontSize: 12, fontWeight: 500, cursor: "pointer",
              fontFamily: "var(--font-body)", transition: "all 0.2s",
            }}
          >
            {autoMode ? <Zap style={{ width: 13, height: 13 }} /> : <ZapOff style={{ width: 13, height: 13 }} />}
            Auto-pump {autoMode ? "ON" : "OFF"}
          </button>
        </div>

        <SystemStatus
          pumpStatus={systemStatus?.pumpStatus ?? null}
          ledColor={systemStatus?.ledColor ?? null}
          onTogglePump={togglePump}
          isConnected={connected}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--gh-bg)" }}>
      <style>{`
        :root {
          --gh-bg: #f0f7f2;
          --gh-surface: rgba(255,255,255,0.85);
          --gh-border: rgba(0,0,0,0.07);
          --gh-green: #16a34a;
          --gh-green-light: #dcfce7;
          --gh-green-dark: #14532d;
          --gh-text: #111827;
          --gh-muted: #6b7280;
          --gh-sidebar-w: 220px;
          --gh-header-h: 64px;
          --font-display: 'DM Sans', 'Segoe UI', sans-serif;
          --font-body: 'DM Sans', 'Segoe UI', sans-serif;
        }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');
        body { font-family: var(--font-body); color: var(--gh-text); }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.35s ease both; }
        @keyframes pulse-ring { 0%{box-shadow:0 0 0 0 rgba(22,163,74,0.4);} 70%{box-shadow:0 0 0 8px rgba(22,163,74,0);} 100%{box-shadow:0 0 0 0 rgba(22,163,74,0);} }
        .pulse-connected { animation: pulse-ring 1.2s ease-out; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .dot-blink { animation: blink 2s ease-in-out infinite; }
        @keyframes slideIn { from{opacity:0;transform:translateX(40px);} to{opacity:1;transform:translateX(0);} }
        .toast-enter { animation: slideIn 0.25s ease both; }
        .nav-btn { display:flex; align-items:center; gap:10px; width:100%; padding:10px 14px; border-radius:12px; font-size:14px; font-weight:500; color:var(--gh-muted); transition:all 0.18s; cursor:pointer; border:none; background:transparent; }
        .nav-btn:hover { background:rgba(22,163,74,0.08); color:var(--gh-green); }
        .nav-btn.active { background:var(--gh-green); color:#fff; box-shadow:0 4px 12px rgba(22,163,74,0.3); }
        .nav-btn.active svg { stroke:#fff; }
       .section-label { display:flex; align-items:center; gap:8px; font-size:11px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:var(--gh-muted); margin-bottom:8px; }
        .gh-card { background:var(--gh-surface); border:1px solid var(--gh-border); border-radius:18px; backdrop-filter:blur(12px); }
        ::-webkit-scrollbar { width:5px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:rgba(0,0,0,0.12); border-radius:99px; }
      `}</style>

      {/* Toasts */}
      <div style={{ position:"fixed", top:80, right:20, zIndex:100, display:"flex", flexDirection:"column", gap:8, pointerEvents:"none" }}>
        {toasts.map((toast) => <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />)}
      </div>

      {/* Header */}
      <header
        className={pulseHeader ? "pulse-connected" : ""}
        style={{ position:"sticky", top:0, zIndex:50, height:"var(--gh-header-h)", background:"rgba(255,255,255,0.8)", backdropFilter:"blur(16px)", borderBottom:"1px solid var(--gh-border)", display:"flex", alignItems:"center", padding:"0 24px" }}
      >
        <div style={{ display:"flex", alignItems:"center", gap:12, flex:1 }}>
          <div style={{ width:38, height:38, borderRadius:10, background:"linear-gradient(135deg,#16a34a 0%,#4ade80 100%)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, boxShadow:"0 2px 8px rgba(22,163,74,0.35)" }}>
            <Leaf style={{ width:18, height:18, stroke:"#fff", fill:"none" }} />
          </div>
          <div>
            <h1 style={{ margin:0, fontSize:17, fontWeight:700, color:"var(--gh-text)", lineHeight:1.1, letterSpacing:"-0.3px" }}>Greenhouse Monitor</h1>
            <p style={{ margin:0, fontSize:11, color:"var(--gh-muted)" }}>IoT Environmental Control System</p>
          </div>
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div className="lg:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button style={{ width:36, height:36, borderRadius:9, border:"1px solid var(--gh-border)", background:"white", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }} aria-label="Open navigation">
                  <Menu style={{ width:18, height:18 }} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {navItems.map(({ key, label, icon: Icon }) => (
                  <DropdownMenuItem key={key} onClick={() => setTab(key)} className="gap-2"><Icon className="w-4 h-4" />{label}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <button
            onClick={() => setTab("activity")}
            style={{ position:"relative", width:36, height:36, borderRadius:9, border:"1px solid var(--gh-border)", background:"white", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}
            aria-label="View activity logs"
          >
            <Bell style={{ width:16, height:16, color:"var(--gh-muted)" }} />
            {warningCount > 0 && (
              <span style={{ position:"absolute", top:6, right:6, width:8, height:8, borderRadius:"50%", background:"#ef4444", border:"2px solid white" }} />
            )}
          </button>

          <button
            onClick={() => setMockData((v) => { const next = !v; addMockLog(next ? "Mock data enabled" : "Mock data disabled", next ? "info" : "warning"); return next; })}
            style={{ display:"flex", alignItems:"center", gap:6, padding:"6px 14px", borderRadius:99, border:"1px solid", borderColor:mockData ? "#d97706" : "var(--gh-border)", background:mockData ? "#fffbeb" : "white", color:mockData ? "#92400e" : "var(--gh-muted)", fontSize:13, fontWeight:500, cursor:"pointer", transition:"all 0.2s", fontFamily:"var(--font-body)" }}
          >
            <FlaskConical style={{ width:14, height:14 }} />
            {mockData ? "Mock on" : "Mock off"}
          </button>

          <div style={{ display:"flex", alignItems:"center", gap:7, padding:"6px 14px", borderRadius:99, background:connected ? "#f0fdf4" : "#fff1f2", border:`1px solid ${connected ? "#bbf7d0" : "#fecdd3"}`, fontSize:13, fontWeight:600, color:connected ? "#15803d" : "#be123c", transition:"all 0.5s" }}>
            <span className={connected ? "dot-blink" : ""} style={{ width:7, height:7, borderRadius:"50%", background:connected ? "#16a34a" : "#e11d48", display:"inline-block", flexShrink:0 }} />
            {connected ? "Connected" : "Disconnected"}
          </div>
        </div>
      </header>

      {/* Body */}
      <div style={{ display:"flex", minHeight:"calc(100vh - var(--gh-header-h))" }}>
        {/* Sidebar */}
        <aside className="hidden lg:block" style={{ width:"var(--gh-sidebar-w)", flexShrink:0, padding:"24px 16px", position:"sticky", top:"var(--gh-header-h)", height:"calc(100vh - var(--gh-header-h))", borderRight:"1px solid var(--gh-border)", background:"rgba(255,255,255,0.6)", backdropFilter:"blur(12px)" }}>
          <p style={{ fontSize:10, fontWeight:700, letterSpacing:"0.12em", textTransform:"uppercase", color:"var(--gh-muted)", padding:"0 4px", marginBottom:12 }}>Navigation</p>
          <nav style={{ display:"flex", flexDirection:"column", gap:4 }}>
            {navItems.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setTab(key)} className={clsx("nav-btn", tab === key && "active")}>
                <Icon style={{ width:16, height:16, flexShrink:0 }} />{label}
              </button>
            ))}
          </nav>

          {autoMode && (
            <div style={{ marginTop:16, padding:"10px 12px", borderRadius:10, background:"#f0fdf4", border:"1px solid #bbf7d0" }}>
              <p style={{ margin:0, fontSize:11, fontWeight:600, color:"#15803d", display:"flex", alignItems:"center", gap:6 }}>
                <Zap style={{ width:12, height:12 }} /> Auto-pump ON
              </p>
              <p style={{ margin:"2px 0 0", fontSize:10, color:"var(--gh-muted)" }}>Triggers at &lt;{settings.humidityMin}% humidity</p>
            </div>
          )}

          <div style={{ position:"absolute", bottom:20, left:16, right:16, padding:"12px 14px", borderRadius:12, background:connected ? "#f0fdf4" : "#fff1f2", border:`1px solid ${connected ? "#bbf7d0" : "#fecdd3"}` }}>
            <p style={{ margin:0, fontSize:11, fontWeight:600, color:connected ? "#15803d" : "#be123c" }}>{connected ? "🟢 Broker online" : "🔴 Broker offline"}</p>
            <p style={{ margin:"2px 0 0", fontSize:10, color:"var(--gh-muted)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{brokerUrl}</p>
          </div>
        </aside>

        <main style={{ flex:1, padding:"28px 28px 100px", minWidth:0 }}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ icon, title }: { icon: React.ReactNode; title: string }) {
  return <div className="section-label">{icon}{title}</div>;
}

function QuickStatCard({ label, value, accent, bg }: { label: string; value: string; accent: string; bg: string }) {
  return (
    <div style={{ background:bg, borderRadius:14, padding:"14px 16px", border:`1px solid ${accent}22`, flex:1 }}>
      <p style={{ margin:0, fontSize:10, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.08em", color:accent, opacity:0.7 }}>{label}</p>
      <p style={{ margin:"4px 0 0", fontSize:18, fontWeight:700, color:accent }}>{value}</p>
    </div>
  );
}

function SettingField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label style={{ display:"block", fontSize:11, fontWeight:500, color:"var(--gh-muted)", marginBottom:6 }}>{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width:"100%", padding:"8px 12px", borderRadius:10, border:"1px solid var(--gh-border)", background:"white", fontSize:14, fontWeight:500, color:"var(--gh-text)", fontFamily:"var(--font-body)", outline:"none" }}
      />
    </div>
  );
}

function ToggleRow({ label, sublabel, value, onChange }: { label: string; sublabel: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:16 }}>
      <div>
        <p style={{ margin:0, fontSize:13, fontWeight:500, color:"var(--gh-text)" }}>{label}</p>
        <p style={{ margin:"2px 0 0", fontSize:11, color:"var(--gh-muted)" }}>{sublabel}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        role="switch" aria-checked={value}
        style={{ flexShrink:0, width:44, height:24, borderRadius:99, border:"none", cursor:"pointer", transition:"background 0.2s", background:value ? "#16a34a" : "#d1d5db", position:"relative" }}
      >
        <span style={{ position:"absolute", top:2, left:value ? 22 : 2, width:20, height:20, borderRadius:"50%", background:"white", transition:"left 0.2s", boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }} />
      </button>
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const colors = {
    info:    { bg:"#eff6ff", border:"#bfdbfe", text:"#1d4ed8", icon:<Info          style={{ width:14, height:14 }} /> },
    warning: { bg:"#fffbeb", border:"#fde68a", text:"#92400e", icon:<AlertTriangle  style={{ width:14, height:14 }} /> },
    error:   { bg:"#fff1f2", border:"#fecdd3", text:"#be123c", icon:<AlertTriangle  style={{ width:14, height:14 }} /> },
    success: { bg:"#f0fdf4", border:"#bbf7d0", text:"#15803d", icon:<CheckCircle    style={{ width:14, height:14 }} /> },
  };
  const c = colors[toast.type];
  return (
    <div className="toast-enter" style={{ pointerEvents:"all", display:"flex", alignItems:"flex-start", gap:8, padding:"10px 14px", borderRadius:12, maxWidth:320, background:c.bg, border:`1px solid ${c.border}`, boxShadow:"0 4px 16px rgba(0,0,0,0.08)" }}>
      <span style={{ color:c.text, marginTop:1, flexShrink:0 }}>{c.icon}</span>
      <p style={{ margin:0, fontSize:12, fontWeight:500, color:c.text, flex:1, lineHeight:1.4 }}>{toast.message}</p>
      <button onClick={() => onDismiss(toast.id)} style={{ background:"none", border:"none", cursor:"pointer", color:c.text, opacity:0.6, padding:0, flexShrink:0 }}>
        <X style={{ width:13, height:13 }} />
      </button>
    </div>
  );
}