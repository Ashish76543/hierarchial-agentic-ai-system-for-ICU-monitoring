import { useState, useEffect } from "react";
import {
  IconActivity,
  IconAlert,
  IconBrainCircuit,
  IconClipboard,
  IconGrid,
  IconHeartPulse,
  IconInfo,
  IconMenu,
  IconMoon,
  IconRefresh,
  IconServer,
  IconSun,
  IconTrendingUp,
} from "./Icons";
import { StatusBadge } from "./ClinicalCards";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: IconGrid, hint: "Executive ICU summary" },
  { id: "monitoring", label: "Patient Monitoring", icon: IconHeartPulse, hint: "Vitals, hemodynamics & vent" },
  { id: "analysis", label: "AI Clinical Analysis", icon: IconClipboard, hint: "Submit data & clinical orders" },
  { id: "workflow", label: "Multi-Agent Workflow", icon: IconBrainCircuit, hint: "12-node LangGraph pipeline" },
  { id: "forecasting", label: "Forecasting & Analytics", icon: IconTrendingUp, hint: "Actual vs predicted trends" },
  { id: "about", label: "About Project", icon: IconInfo, hint: "Architecture & guidelines" },
];

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>
      {now.toLocaleTimeString("en-US", { hour12: false })}
    </span>
  );
}

export function Layout({
  activePage,
  onNavigate,
  theme,
  onToggleTheme,
  healthState,
  onCheckHealth,
  alarmCount,
  records,
  activeRecordId,
  onSelectRecord,
  onOpenNewAnalysis,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  const handleNav = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="icu-shell">
      <div
        className={`sidebar-backdrop ${mobileOpen ? "open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`icu-sidebar ${mobileOpen ? "open" : ""}`} aria-label="Primary Navigation">
        <div
          style={{
            padding: "18px 18px 16px",
            borderBottom: "1px solid var(--border-sidebar)",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #0ea5e9 0%, #0d9488 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              flexShrink: 0,
            }}
          >
            <IconActivity size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff", letterSpacing: "-0.01em" }}>
              ICU Decision Support
            </div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>
              Hierarchical Multi-Agent AI
            </div>
          </div>
        </div>

        <nav style={{ padding: "14px 10px", flex: 1, overflowY: "auto" }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "#64748b",
              padding: "4px 10px 10px",
            }}
          >
            Clinical Workspace
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    cursor: "pointer",
                    background: isActive ? "var(--bg-sidebar-active)" : "transparent",
                    color: isActive ? "var(--text-sidebar-active)" : "var(--text-sidebar)",
                    borderLeft: isActive ? "3px solid #38bdf8" : "3px solid transparent",
                    transition: "background 0.15s ease, color 0.15s ease",
                  }}
                >
                  <span style={{ color: isActive ? "#38bdf8" : "#94a3b8", display: "inline-flex" }}>
                    <Icon size={18} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: isActive ? 600 : 500 }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {item.hint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Backend Status Card */}
        <div
          style={{
            margin: "12px",
            padding: "12px",
            borderRadius: 10,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border-sidebar)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: "#e2e8f0" }}>
              <IconServer size={14} /> FastAPI Backend
            </span>
            <button
              type="button"
              onClick={onCheckHealth}
              title="Refresh backend /health status"
              style={{
                background: "transparent",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                padding: 2,
                display: "inline-flex",
              }}
            >
              <IconRefresh size={13} className={healthState.checking ? "spin" : ""} />
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background:
                  healthState.status === "online"
                    ? "#10b981"
                    : healthState.status === "offline"
                    ? "#f59e0b"
                    : "#64748b",
              }}
            />
            <span style={{ color: "#cbd5e1", fontWeight: 500 }}>
              {healthState.status === "online"
                ? "Connected (/health ok)"
                : healthState.status === "offline"
                ? "Backend Unreachable"
                : "Checking..."}
            </span>
          </div>
          <div className="mono" style={{ fontSize: 10, color: "#64748b", marginTop: 4, wordBreak: "break-all" }}>
            {healthState.endpoint}
          </div>
        </div>

        <div style={{ padding: "0 16px 14px", fontSize: 11, color: "#64748b", lineHeight: 1.4 }}>
          Clinical Oversight Required. Decision support only — not autonomous care.
        </div>
      </aside>

      {/* Main Content */}
      <div className="icu-main">
        <header className="icu-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              style={{
                background: "var(--bg-surface-muted)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "7px 9px",
                color: "var(--text-primary)",
                cursor: "pointer",
              }}
            >
              <IconMenu size={18} />
            </button>

            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)" }}>
                {currentNav.label}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{currentNav.hint}</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {records.length > 0 && (
              <select
                aria-label="Select patient analysis session"
                value={activeRecordId || ""}
                onChange={(e) => onSelectRecord(e.target.value)}
                style={{
                  background: "var(--bg-surface-muted)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  maxWidth: 250,
                }}
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            )}

            {alarmCount > 0 && (
              <StatusBadge tone="critical">
                <IconAlert size={13} />
                {alarmCount} Threshold Alert{alarmCount > 1 ? "s" : ""}
              </StatusBadge>
            )}

            <button
              type="button"
              onClick={onOpenNewAnalysis}
              style={{
                background: "var(--brand-blue)",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              + Run AI Analysis
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              aria-label="Toggle color theme"
              style={{
                background: "var(--bg-surface-muted)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "7px 9px",
                color: "var(--text-secondary)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              {theme === "light" ? <IconMoon size={16} /> : <IconSun size={16} />}
            </button>

            <div
              style={{
                padding: "6px 10px",
                background: "var(--bg-surface-muted)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
              }}
            >
              <LiveClock />
            </div>
          </div>
        </header>

        <main className="icu-content">{children}</main>

        <footer className="icu-footer">
          <span>
            Hierarchical Multi-Agent ICU Decision Support · LangGraph + BioMistral-7B-GGUF (Ollama)
          </span>
          <span>
            Clinical Disclaimer: AI-generated forecasts and protocol suggestions require licensed physician verification.
          </span>
        </footer>
      </div>
    </div>
  );
}
