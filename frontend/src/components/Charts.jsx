import { useState } from "react";

/**
 * Pure SVG time-series chart plotting Prior (T-1h) -> Current (T=0) as solid Actual
 * and Current (T=0) -> Forecasted (T+1h) as dashed AI Forecast.
 * Never fabricates missing actual readings; handles forecast-only gracefully.
 */
export function TrendLineChart({
  title,
  unit = "",
  priorVal,
  currentVal,
  forecastVal,
  normalRange,
  dec = 1,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const points = [
    { label: "Prior (T-1h)", short: "T-1h", value: priorVal, kind: "actual" },
    { label: "Current (T=0)", short: "T=0", value: currentVal, kind: "actual" },
    { label: "AI Forecast (T+1h)", short: "T+1h", value: forecastVal, kind: "forecast" },
  ];

  const validVals = points
    .map((p) => p.value)
    .filter((v) => typeof v === "number" && !Number.isNaN(v));

  if (normalRange) {
    if (typeof normalRange[0] === "number") validVals.push(normalRange[0]);
    if (typeof normalRange[1] === "number") validVals.push(normalRange[1]);
  }

  if (validVals.length === 0) {
    return (
      <div style={{ padding: 16, textAlign: "center", fontSize: 12, color: "var(--text-muted)" }}>
        No numeric readings available for {title}.
      </div>
    );
  }

  const rawMin = Math.min(...validVals);
  const rawMax = Math.max(...validVals);
  const pad = Math.max((rawMax - rawMin) * 0.22, 4);
  const yMin = rawMin - pad;
  const yMax = rawMax + pad;

  const width = 420;
  const height = 188;
  const m = { top: 18, right: 26, bottom: 32, left: 46 };
  const pw = width - m.left - m.right;
  const ph = height - m.top - m.bottom;

  const xFor = (i) => m.left + (i / 2) * pw;
  const yFor = (v) => m.top + ((yMax - v) / (yMax - yMin || 1)) * ph;

  const hasPrior = typeof priorVal === "number" && !Number.isNaN(priorVal);
  const hasCurrent = typeof currentVal === "number" && !Number.isNaN(currentVal);
  const hasForecast = typeof forecastVal === "number" && !Number.isNaN(forecastVal);

  const yTicks = [yMin, (yMin + yMax) / 2, yMax];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{title}</span>
        <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--text-muted)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 12, height: 2.5, background: "var(--brand-blue)", display: "inline-block" }} />
            Actual
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span
              style={{
                width: 12,
                height: 0,
                borderTop: "2.5px dashed var(--brand-teal)",
                display: "inline-block",
              }}
            />
            Predicted
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", overflow: "visible" }}
        role="img"
        aria-label={`${title} trend chart`}
      >
        {/* Target clinical range band */}
        {normalRange && normalRange[0] != null && normalRange[1] != null && (
          <rect
            x={m.left}
            y={yFor(normalRange[1])}
            width={pw}
            height={Math.max(2, yFor(normalRange[0]) - yFor(normalRange[1]))}
            fill="var(--status-normal)"
            opacity="0.09"
          />
        )}

        {/* Horizontal gridlines */}
        {yTicks.map((tick, idx) => {
          const y = yFor(tick);
          return (
            <g key={idx}>
              <line
                x1={m.left}
                x2={width - m.right}
                y1={y}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
              />
              <text
                x={m.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
              >
                {tick.toFixed(dec === 0 ? 0 : 1)}
              </text>
            </g>
          );
        })}

        {/* Actual segment: T-1h -> T=0 */}
        {hasPrior && hasCurrent && (
          <line
            x1={xFor(0)}
            y1={yFor(priorVal)}
            x2={xFor(1)}
            y2={yFor(currentVal)}
            stroke="var(--brand-blue)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}

        {/* Forecast segment: T=0 -> T+1h */}
        {hasCurrent && hasForecast && (
          <line
            x1={xFor(1)}
            y1={yFor(currentVal)}
            x2={xFor(2)}
            y2={yFor(forecastVal)}
            stroke="var(--brand-teal)"
            strokeWidth="2.8"
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
        )}

        {/* Data points */}
        {points.map((pt, i) => {
          const x = xFor(i);
          const hasV = typeof pt.value === "number" && !Number.isNaN(pt.value);
          const y = hasV ? yFor(pt.value) : null;
          const color = pt.kind === "forecast" ? "var(--brand-teal)" : "var(--brand-blue)";
          const active = hoverIdx === i;

          return (
            <g
              key={pt.short}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: hasV ? "pointer" : "default" }}
            >
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill={pt.kind === "forecast" ? "var(--brand-teal)" : "var(--text-secondary)"}
              >
                {pt.short}
              </text>

              {hasV ? (
                <>
                  <circle
                    cx={x}
                    cy={y}
                    r={active ? 6.5 : 5}
                    fill={pt.kind === "forecast" ? "var(--bg-surface)" : color}
                    stroke={color}
                    strokeWidth="2.5"
                  />
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.value.toFixed(dec)}
                    {unit ? ` ${unit}` : ""}
                  </text>
                </>
              ) : (
                <text
                  x={x}
                  y={m.top + ph / 2}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--text-subtle)"
                >
                  N/A
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {(!hasPrior || !hasCurrent) && (
        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
          Prior/Current input snapshots not attached — displaying AI forecasted T+1h value only.
        </div>
      )}
    </div>
  );
}

/**
 * Clean progress bar gauge with warning/critical thresholds for Ventilator settings.
 */
export function ThresholdGaugeBar({ label, value, max, unit, warn, crit }) {
  const hasVal = typeof value === "number" && !Number.isNaN(value);
  const pct = hasVal ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const barColor = !hasVal
    ? "var(--border-strong)"
    : value >= crit
    ? "var(--status-crit)"
    : value >= warn
    ? "var(--status-warn)"
    : "var(--brand-teal)";

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>{label}</span>
        <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: hasVal ? barColor : "var(--text-subtle)" }}>
          {hasVal ? `${value} ${unit}` : "--"}
        </span>
      </div>
      <div
        style={{
          height: 8,
          background: "var(--bg-surface-muted)",
          borderRadius: 999,
          border: "1px solid var(--border-subtle)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: barColor,
            borderRadius: 999,
            transition: "width 0.35s ease",
          }}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--text-muted)", marginTop: 3 }}>
        <span>0 {unit}</span>
        <span>Warn ≥ {warn} · Crit ≥ {crit}</span>
        <span>{max} {unit}</span>
      </div>
    </div>
  );
}
