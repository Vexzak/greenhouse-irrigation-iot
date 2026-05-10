import { useLocation } from "wouter";
import { useCallback, useState } from "react";
import PlantModel from "@/components/PlantModel";

export default function Intro() {
  const [, setLocation] = useLocation();
  const [showButton, setShowButton] = useState(false);

  const handleAnimationDone = useCallback(() => {
    setTimeout(() => setShowButton(true), 700);
  }, []);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        background: "#ffffff",
        overflow: "hidden",
        position: "relative",
        isolation: "isolate",
        fontFamily: "'Georgia', 'Times New Roman', serif",
      }}
    >
      {/* ── Subtle grain texture overlay ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.025'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "128px",
          pointerEvents: "none",
        }}
      />

      {/* ── LAYER 1: HERO TEXT ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          opacity: 1,
        }}
      >
        {/* "Greenhouse" */}
        <div
          style={{
            fontSize: "clamp(5rem, 13vw, 14rem)",
            fontWeight: "700",
            color: "transparent",
            backgroundImage: "linear-gradient(135deg, #166534 0%, #16a34a 50%, #15803d 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            lineHeight: 0.92,
            letterSpacing: "-0.04em",
            textAlign: "center",
            userSelect: "none",
            whiteSpace: "nowrap",
            transform: "translateY(-0.08em)",
          }}
        >
          Greenhouse
        </div>

        {/* "MONITOR" */}
        <div
          style={{
            fontSize: "clamp(4rem, 10.5vw, 11rem)",
            fontWeight: "300",
            color: "transparent",
            backgroundImage: "linear-gradient(135deg, rgba(22,101,52,0.35) 0%, rgba(22,163,74,0.5) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            lineHeight: 0.95,
            letterSpacing: "0.12em",
            textAlign: "center",
            userSelect: "none",
            whiteSpace: "nowrap",
            marginLeft: "8vw",
            transform: "translateY(0.04em)",
          }}
        >
          MONITOR
        </div>

        {/* Subtitle */}
        <div
          style={{
            marginTop: "2.5rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            opacity: 1,
          }}
        >
          <div style={{ width: "2.5rem", height: "1px", background: "rgba(22,101,52,0.25)" }} />
          <span
            style={{
              fontSize: "0.75rem",
              letterSpacing: "0.22em",
              color: "rgba(22,101,52,0.55)",
              textTransform: "uppercase",
              fontFamily: "Georgia, serif",
            }}
          >
            IoT Environmental Control System
          </span>
          <span style={{ color: "rgba(22,101,52,0.3)", fontSize: "0.6rem" }}>◆</span>
          <span
            style={{
              fontSize: "0.75rem",
              letterSpacing: "0.22em",
              color: "rgba(22,101,52,0.55)",
              textTransform: "uppercase",
              fontFamily: "Georgia, serif",
            }}
          >
            Real-time MQTT Dashboard
          </span>
          <div style={{ width: "2.5rem", height: "1px", background: "rgba(22,101,52,0.25)" }} />
        </div>
      </div>

      {/* ── LAYER 2: 3D canvas ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          transform: "translateZ(0)",
          willChange: "transform",
        }}
      >
        <PlantModel onAnimationDone={handleAnimationDone} />
      </div>

      {/* ── LAYER 3: removed glow — white bg needs no tint overlay ── */}

      {/* ── LAYER 4: Top-left badge ── */}
      <div
        style={{
          position: "absolute",
          top: "3.5vh",
          left: "4vw",
          zIndex: 10,
          opacity: 1,
          display: "flex",
          alignItems: "center",
          gap: "0.6rem",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: "#16a34a",
            boxShadow: "0 0 0 3px rgba(22,163,74,0.2)",
            animation: "pulse 2s infinite",
          }}
        />
        <span
          style={{
            fontSize: "0.7rem",
            letterSpacing: "0.18em",
            color: "rgba(22,101,52,0.7)",
            textTransform: "uppercase",
            fontFamily: "Georgia, serif",
          }}
        >
          System Online
        </span>
      </div>

      {/* ── LAYER 5: Bottom-left version tag ── */}
      <div
        style={{
          position: "absolute",
          bottom: "4vh",
          left: "4vw",
          zIndex: 10,
          opacity: 1,
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            fontSize: "0.65rem",
            letterSpacing: "0.14em",
            color: "rgba(22,101,52,0.35)",
            textTransform: "uppercase",
            fontFamily: "Georgia, serif",
          }}
        >
        </span>
      </div>

      {/* ── LAYER 6: CTA Button ── */}
      <div
        style={{
          position: "absolute",
          bottom: "5.5vh",
          right: "5vw",
          zIndex: 10,
          opacity: showButton ? 1 : 0,
          transition: "opacity 0.7s ease",
          pointerEvents: showButton ? "auto" : "none",
        }}
      >
        <button
          onClick={() => setLocation("/dashboard")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.85rem 2.4rem",
            background: "#16a34a",
            border: "none",
            borderRadius: "6px",
            color: "#ffffff",
            fontSize: "0.78rem",
            fontWeight: "600",
            letterSpacing: "0.12em",
            cursor: "pointer",
            transition: "all 0.3s ease",
            fontFamily: "Georgia, serif",
            textTransform: "uppercase",
            boxShadow: "0 4px 20px rgba(22,163,74,0.35)",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget;
            btn.style.background = "#15803d";
            btn.style.boxShadow = "0 6px 28px rgba(22,163,74,0.5)";
            btn.style.transform = "translateY(-1px)";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget;
            btn.style.background = "#16a34a";
            btn.style.boxShadow = "0 4px 20px rgba(22,163,74,0.35)";
            btn.style.transform = "translateY(0)";
          }}
        >
          Enter Dashboard
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 7H12M12 7L8 3M12 7L8 11" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 3px rgba(22,163,74,0.2); }
          50% { box-shadow: 0 0 0 6px rgba(22,163,74,0.06); }
        }
      `}</style>
    </div>
  );
}