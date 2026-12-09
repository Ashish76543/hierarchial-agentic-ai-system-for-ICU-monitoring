import { formatMetric, getSeverity, severityToColor } from "../constants/clinical";
import { IconAlert } from "./Icons";

export function StatusBadge({ tone = "neutral", children }) {
  const palette = {
    normal: {
      color: "var(--status-normal)",
      bg: "var(--status-normal-bg)",
      border: "var(--status-normal-border)",
    },
    warning: {
      color: "var(--status-warn)",
      bg: "var(--status-warn-bg)",
      border: "var(--status-warn-border)",
    },
    critical: {
      color: "var(--status-crit)",
      bg: "var(--status-crit-bg)",
      border: "var(--status-crit-border)",
    },
    info: {
      color: "var(--status-info)",
      bg: "var(--status-info-bg)",
      border: "var(--status-info-border)",
    },
    neutral: {
      color: "var(--text-secondary)",
      bg: "var(--bg-surface-muted)",
      border: "var(--border-subtle)",
    },
  }[tone] || {
    color: "var(--text-secondary)",
    bg: "var(--bg-surface-muted)",
    border: "var(--border-subtle)",
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 9px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.02em",
        color: palette.color,
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function SectionCard({ title, subtitle, badge, action, children, style, bodyStyle }) {
  return (
    <section
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-sm)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {(title || action || badge) && (
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            background: "var(--bg-surface)",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {title}
              </h3>
              {badge}
            </div>
            {subtitle && (
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: 12,
                  color: "var(--text-muted)",
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          {action && <div style={{ flexShrink: 0 }}>{action}</div>}
        </div>
      )}
      <div style={{ padding: "16px 18px", flex: 1, ...bodyStyle }}>{children}</div>
    </section>
  );
}

export function MetricTile({
  label,
  threshKey,
  value,
  currentValue,
  unit,
  dec = 1,
  target,
  tag,
}) {
  const sev = threshKey ? getSeverity(threshKey, value) : "neutral";
  const color = severityToColor(sev);
  const hasVal = typeof value === "number" && !Number.isNaN(value);
  const hasCurrent = typeof currentValue === "number" && !Number.isNaN(currentValue);
  const delta = hasVal && hasCurrent ? value - currentValue : null;

  const badgeTone =
    sev === "critical" ? "critical" : sev === "warning" ? "warning" : hasVal ? "normal" : "neutral";

  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border:
          sev === "critical"
            ? "1px solid var(--status-crit-border)"
            : sev === "warning"
            ? "1px solid var(--status-warn-border)"
            : "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-md)",
        padding: "14px 16px",
        boxShadow: "var(--shadow-xs)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
          {label}
        </span>
        <StatusBadge tone={badgeTone}>
          {tag ||
            (sev === "critical"
              ? "Critical"
              : sev === "warning"
              ? "Warning"
              : hasVal
              ? "In Range"
              : "Missing")}
        </StatusBadge>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span
          className="mono"
          style={{
            fontSize: 28,
            fontWeight: 700,
            lineHeight: 1.1,
            color: hasVal ? color : "var(--text-subtle)",
          }}
        >
          {formatMetric(value, dec)}
        </span>
        {unit && (
          <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>
            {unit}
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 11,
          color: "var(--text-muted)",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <span>{target ? `Target: ${target}` : "Clinical parameter"}</span>
        {delta !== null && (
          <span className="mono" style={{ color: "var(--text-secondary)", fontWeight: 600 }}>
            Δ vs T=0: {delta >= 0 ? "+" : ""}
            {delta.toFixed(dec)}
          </span>
        )}
      </div>
    </div>
  );
}

export function DataRow({ label, threshKey, value, unit, dec = 1, rawDisplay }) {
  const isNum = typeof value === "number" && !Number.isNaN(value);
  const sev = threshKey && isNum ? getSeverity(threshKey, value) : "neutral";
  const color = sev === "neutral" ? "var(--text-primary)" : severityToColor(sev);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "9px 0",
        borderBottom: "1px solid var(--border-subtle)",
        gap: 12,
      }}
    >
      <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{label}</span>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span className="mono" style={{ fontSize: 14, fontWeight: 600, color }}>
          {rawDisplay !== undefined ? rawDisplay : isNum ? value.toFixed(dec) : value ?? "--"}
        </span>
        {unit && <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{unit}</span>}
      </div>
    </div>
  );
}

export function AlarmBanner({ alarms }) {
  if (!alarms || alarms.length === 0) return null;
  return (
    <div
      role="alert"
      style={{
        background: "var(--status-crit-bg)",
        border: "1px solid var(--status-crit-border)",
        borderRadius: "var(--radius-md)",
        padding: "12px 16px",
        marginBottom: 20,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ color: "var(--status-crit)", display: "inline-flex" }}>
          <IconAlert size={18} />
        </span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--status-crit)" }}>
            {alarms.length} Clinical Threshold Alert{alarms.length > 1 ? "s" : ""} in Forecasted Output
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            Physiological parameters outside target ICU bounds require clinician review.
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {alarms.map((a) => (
          <StatusBadge key={a.label} tone={a.severity === "critical" ? "critical" : "warning"}>
            <span className="mono">
              {a.label}: {a.val} {a.unit}
            </span>
          </StatusBadge>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, description, primaryAction, secondaryAction }) {
  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border: "1px dashed var(--border-strong)",
        borderRadius: "var(--radius-lg)",
        padding: "48px 24px",
        textAlign: "center",
        maxWidth: 680,
        margin: "32px auto",
      }}
    >
      <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: "var(--text-primary)" }}>
        {title}
      </h2>
      <p style={{ margin: "0 auto 24px", maxWidth: 520, fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6 }}>
        {description}
      </p>
      <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
        {primaryAction}
        {secondaryAction}
      </div>
    </div>
  );
}
