import { formatMetric, getSeverity } from "../constants/clinical";
import {
  AlarmBanner,
  DataRow,
  EmptyState,
  MetricTile,
  SectionCard,
  StatusBadge,
} from "../components/ClinicalCards";

export function OverviewPage({
  activeRecord,
  records,
  alarms,
  healthState,
  onSelectRecord,
  onNavigate,
  onLoadOfflinePreview,
}) {
  if (!activeRecord) {
    return (
      <EmptyState
        title="No Patient Analysis Loaded"
        description="Submit a patient snapshot (T-1h and T=0 readings) to the FastAPI LangGraph backend, or preview the repository's reference clinical output to explore the dashboard."
        primaryAction={
          <button
            type="button"
            onClick={() => onNavigate("analysis")}
            style={{
              background: "var(--brand-blue)",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Submit Patient for AI Analysis
          </button>
        }
        secondaryAction={
          <button
            type="button"
            onClick={onLoadOfflinePreview}
            style={{
              background: "var(--bg-surface-muted)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
              borderRadius: 8,
              padding: "10px 20px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Preview Offline Reference Sample
          </button>
        }
      />
    );
  }

  const data = activeRecord.response;
  const req = activeRecord.request;
  const fv = data?.forecasted_vitals || {};
  const curV = req?.vitals || {};
  const po = data?.predicted_outcomes || {};
  const ss = data?.severity_scores || {};
  const ds = data?.detected_syndromes || {};
  const st = req?.static || null;

  const shockIndex =
    typeof ss.shock_index === "number"
      ? ss.shock_index
      : fv.heart_rate && fv.sbp
      ? fv.heart_rate / fv.sbp
      : null;
  const pulsePressure = fv.sbp && fv.dbp ? fv.sbp - fv.dbp : null;
  const activeSyndromeCount = Object.values(ds).filter(Boolean).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <AlarmBanner alarms={alarms} />

      {/* Executive KPI Strip */}
      <div className="grid-kpi">
        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: "14px 16px",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
            Monitored Analyses (Session)
          </div>
          <div className="mono" style={{ fontSize: 26, fontWeight: 700, marginTop: 6, color: "var(--text-primary)" }}>
            {records.length}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
            Active: {activeRecord.source === "live" ? "Live FastAPI Pipeline" : "Offline Reference Preview"}
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: "14px 16px",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
            Active Threshold Alerts
          </div>
          <div
            className="mono"
            style={{
              fontSize: 26,
              fontWeight: 700,
              marginTop: 6,
              color: alarms.length > 0 ? "var(--status-crit)" : "var(--status-normal)",
            }}
          >
            {alarms.length}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
            Evaluated across forecasted vitals & SOFA
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: "14px 16px",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
            Detected Syndromes
          </div>
          <div
            className="mono"
            style={{
              fontSize: 26,
              fontWeight: 700,
              marginTop: 6,
              color: activeSyndromeCount > 0 ? "var(--status-warn)" : "var(--status-normal)",
            }}
          >
            {activeSyndromeCount} / {Object.keys(ds).length || 5}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
            Syndrome Detection Agent output
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: "14px 16px",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
            AI Pipeline & Backend Status
          </div>
          <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <StatusBadge tone={healthState.status === "online" ? "normal" : "warning"}>
              {healthState.status === "online" ? "API Connected" : "API Offline"}
            </StatusBadge>
            <StatusBadge tone={activeRecord.source === "live" ? "info" : "neutral"}>
              {activeRecord.source === "live" ? "Live Result" : "Sample Preview"}
            </StatusBadge>
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
            Analyzed at {activeRecord.timestamp}
          </div>
        </div>
      </div>

      {/* Patient Demographics Strip */}
      <SectionCard
        title="Active Patient Context"
        subtitle="Static admission attributes submitted with the request"
        badge={
          <StatusBadge tone={activeRecord.source === "live" ? "info" : "warning"}>
            {activeRecord.source === "live" ? "Live API Payload" : "Offline Reference Sample"}
          </StatusBadge>
        }
        action={
          <button
            type="button"
            onClick={() => onNavigate("monitoring")}
            style={{
              background: "var(--bg-surface-muted)",
              border: "1px solid var(--border-strong)",
              borderRadius: 7,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--text-primary)",
              cursor: "pointer",
            }}
          >
            Open Patient Monitoring →
          </button>
        }
      >
        {st ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 12,
            }}
          >
            {[
              ["Care Unit", st.first_careunit || "--"],
              ["Age / Gender", `${st.anchor_age || "--"} yrs / ${st.gender || "--"}`],
              ["Predicted Body Wt", st.pbw_kg ? `${st.pbw_kg} kg` : "--"],
              ["Elixhauser Score", st.elixhauser_vanwalraven || "--"],
              ["Insurance", st.insurance || "--"],
              ["Admission Time", st.intime || "--"],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  background: "var(--bg-surface-muted)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 8,
                  padding: "10px 12px",
                }}
              >
                <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>{k}</div>
                <div className="mono" style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginTop: 2 }}>
                  {v}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Static patient demographics are not included in response-only previews. Submit an analysis on the{" "}
            <button
              type="button"
              onClick={() => onNavigate("analysis")}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                color: "var(--brand-blue)",
                fontWeight: 600,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              AI Clinical Analysis
            </button>{" "}
            page to attach full patient context.
          </div>
        )}
      </SectionCard>

      {/* Main Forecasted Vitals + Clinical Summary */}
      <div className="grid-asymmetric">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SectionCard
            title="Forecasted Key Vitals (T+1h)"
            subtitle="Generated by forecast_agent (BioMistral-7B structured output)"
            action={
              <button
                type="button"
                onClick={() => onNavigate("forecasting")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--brand-blue)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                View Trend Charts →
              </button>
            }
          >
            <div className="grid-2" style={{ gap: 12 }}>
              <MetricTile
                label="Heart Rate"
                threshKey="heart_rate"
                value={fv.heart_rate}
                currentValue={curV.heart_rate}
                unit="bpm"
                dec={1}
                target="50 – 120 bpm"
              />
              <MetricTile
                label="Oxygen Saturation (SpO₂)"
                threshKey="spO2"
                value={fv.spO2}
                currentValue={curV.spO2}
                unit="%"
                dec={1}
                target="≥ 92%"
              />
              <MetricTile
                label="Mean Arterial Pressure"
                threshKey="mbp"
                value={fv.mbp}
                currentValue={curV.mbp}
                unit="mmHg"
                dec={1}
                target="≥ 65 mmHg"
              />
              <MetricTile
                label="SOFA Score (24h)"
                threshKey="sofa_24_hours"
                value={fv.sofa_24_hours}
                currentValue={req?.gcs?.sofa_24_hours}
                unit="/ 24"
                dec={1}
                target="< 6"
              />
            </div>
          </SectionCard>

          <SectionCard
            title="AI Clinical Summary"
            subtitle="Synthesized by summarization_agent after forecast & prediction fan-in"
          >
            <div
              style={{
                fontSize: 13.5,
                lineHeight: 1.75,
                color: "var(--text-secondary)",
                whiteSpace: "pre-line",
              }}
            >
              {data?.clinical_summary || "No clinical summary returned."}
            </div>
          </SectionCard>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SectionCard
            title="Predicted Clinical Outcomes"
            subtitle="Generated by prediction_agent"
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              {[
                { label: "Discharge Outcome", val: po.discharge_outcome, positiveIsTrue: true },
                { label: "ICU Exit Likely", val: po.icuouttime_outcome, positiveIsTrue: true },
                { label: "Mortality Risk", val: po.death_outcome, positiveIsTrue: false },
                { label: "Sepsis Outcome", val: po.sepsis_outcome, positiveIsTrue: false },
              ].map((item) => {
                const isBool = typeof item.val === "boolean";
                const favorable = isBool ? item.val === item.positiveIsTrue : null;
                return (
                  <div
                    key={item.label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "9px 0",
                      borderBottom: "1px solid var(--border-subtle)",
                    }}
                  >
                    <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{item.label}</span>
                    <StatusBadge
                      tone={!isBool ? "neutral" : favorable ? "normal" : "critical"}
                    >
                      {!isBool ? "--" : item.val ? "YES" : "NO"}
                    </StatusBadge>
                  </div>
                );
              })}
              <DataRow
                label="Estimated Length of Stay (LOS)"
                threshKey="los_outcome"
                value={po.los_outcome}
                unit="hrs"
                dec={1}
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Severity & Syndrome Risk Profile"
            subtitle="Computed by severity_scoring_agent & syndrome_detection_agent"
          >
            <div style={{ marginBottom: 14 }}>
              <DataRow label="Shock Index (HR / SBP)" threshKey="shock_index" value={shockIndex} dec={2} />
              <DataRow label="Pulse Pressure (SBP − DBP)" value={pulsePressure} unit="mmHg" dec={0} />
              <DataRow label="Temperature (Forecast)" threshKey="temperature" value={fv.temperature} unit="°C" dec={1} />
              <DataRow label="Glucose (Forecast)" threshKey="glucose" value={fv.glucose} unit="mg/dL" dec={0} />
            </div>

            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
              Detected Syndromes
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
              {Object.entries(ds).map(([k, v]) => (
                <StatusBadge key={k} tone={v ? "critical" : "normal"}>
                  {k.replace(/_/g, " ")}: {v ? "DETECTED" : "CLEAR"}
                </StatusBadge>
              ))}
            </div>

            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
              Severity Flags
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {Object.entries(ss)
                .filter(([, v]) => typeof v === "boolean")
                .map(([k, v]) => (
                  <StatusBadge key={k} tone={v ? "warning" : "neutral"}>
                    {k.replace(/_/g, " ")}: {v ? "TRUE" : "FALSE"}
                  </StatusBadge>
                ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Session Analyses History */}
      <SectionCard
        title="Recent Patient Analyses (Current Session)"
        subtitle="Only actual analyses submitted or loaded during this browser session are listed"
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)", textAlign: "left", color: "var(--text-muted)", fontSize: 12 }}>
                <th style={{ padding: "8px 10px" }}>Record</th>
                <th style={{ padding: "8px 10px" }}>Source</th>
                <th style={{ padding: "8px 10px" }}>HR / SpO₂ / MBP</th>
                <th style={{ padding: "8px 10px" }}>Death Risk</th>
                <th style={{ padding: "8px 10px" }}>Timestamp</th>
                <th style={{ padding: "8px 10px" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const rfv = rec.response?.forecasted_vitals || {};
                const rpo = rec.response?.predicted_outcomes || {};
                const isActive = rec.id === activeRecord.id;
                const hrSev = getSeverity("heart_rate", rfv.heart_rate);
                return (
                  <tr
                    key={rec.id}
                    style={{
                      borderBottom: "1px solid var(--border-subtle)",
                      background: isActive ? "var(--brand-blue-soft)" : "transparent",
                    }}
                  >
                    <td style={{ padding: "10px", fontWeight: 600 }}>{rec.label}</td>
                    <td style={{ padding: "10px" }}>
                      <StatusBadge tone={rec.source === "live" ? "info" : "neutral"}>
                        {rec.source === "live" ? "Live API" : "Offline Preview"}
                      </StatusBadge>
                    </td>
                    <td className="mono" style={{ padding: "10px", color: hrSev === "critical" ? "var(--status-crit)" : "var(--text-primary)" }}>
                      {formatMetric(rfv.heart_rate, 0)} bpm · {formatMetric(rfv.spO2, 1)}% · {formatMetric(rfv.mbp, 0)} mmHg
                    </td>
                    <td style={{ padding: "10px" }}>
                      <StatusBadge tone={rpo.death_outcome ? "critical" : "normal"}>
                        {rpo.death_outcome ? "HIGH RISK" : "LOW RISK"}
                      </StatusBadge>
                    </td>
                    <td className="mono" style={{ padding: "10px", fontSize: 12, color: "var(--text-muted)" }}>
                      {rec.timestamp}
                    </td>
                    <td style={{ padding: "10px" }}>
                      <button
                        type="button"
                        onClick={() => onSelectRecord(rec.id)}
                        style={{
                          background: isActive ? "var(--brand-blue)" : "var(--bg-surface-muted)",
                          color: isActive ? "#ffffff" : "var(--text-primary)",
                          border: "1px solid var(--border-subtle)",
                          borderRadius: 6,
                          padding: "5px 10px",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {isActive ? "Active" : "Inspect"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
