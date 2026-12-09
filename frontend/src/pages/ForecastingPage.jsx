import { VITAL_META, getSeverity } from "../constants/clinical";
import { DataRow, EmptyState, SectionCard, StatusBadge } from "../components/ClinicalCards";
import { TrendLineChart } from "../components/Charts";

export function ForecastingPage({ activeRecord, onNavigate, onLoadOfflinePreview }) {
  if (!activeRecord) {
    return (
      <EmptyState
        title="No Forecast Analytics Loaded"
        description="Submit a patient analysis to compare T-1h and T=0 actual readings against BioMistral-7B T+1h forecasted vitals and clinical outcomes."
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
            Run AI Clinical Analysis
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
  const po = data?.predicted_outcomes || {};
  const curV = req?.vitals || {};
  const priorV = req?.prior_vitals || {};
  const curGcs = req?.gcs || {};
  const priorGcs = req?.prior_gcs || {};

  const comparisonKeys = [
    { key: "heart_rate", prior: priorV.heart_rate, cur: curV.heart_rate, fc: fv.heart_rate },
    { key: "spO2", prior: priorV.spO2, cur: curV.spO2, fc: fv.spO2 },
    { key: "sbp", prior: priorV.sbp, cur: curV.sbp, fc: fv.sbp },
    { key: "dbp", prior: priorV.dbp, cur: curV.dbp, fc: fv.dbp },
    { key: "mbp", prior: priorV.mbp, cur: curV.mbp, fc: fv.mbp },
    { key: "temperature", prior: priorV.temperature, cur: curV.temperature, fc: fv.temperature },
    { key: "glucose", prior: priorV.glucose, cur: curV.glucose, fc: fv.glucose },
    { key: "sofa_24_hours", prior: priorGcs.sofa_24_hours, cur: curGcs.sofa_24_hours, fc: fv.sofa_24_hours },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <SectionCard
        title="Actual vs AI-Predicted Physiological Trajectories"
        subtitle="Solid blue lines represent actual T-1h → T=0 readings; dashed teal lines represent BioMistral-7B T+1h forecasts"
        badge={
          <StatusBadge tone={activeRecord.source === "live" ? "info" : "warning"}>
            {activeRecord.source === "live" ? "Live API Forecast" : "Offline Reference Sample"}
          </StatusBadge>
        }
      >
        <div className="grid-3">
          <TrendLineChart
            title="Heart Rate"
            unit="bpm"
            priorVal={priorV.heart_rate}
            currentVal={curV.heart_rate}
            forecastVal={fv.heart_rate}
            normalRange={[50, 120]}
            dec={1}
          />
          <TrendLineChart
            title="Oxygen Saturation (SpO₂)"
            unit="%"
            priorVal={priorV.spO2}
            currentVal={curV.spO2}
            forecastVal={fv.spO2}
            normalRange={[92, 100]}
            dec={1}
          />
          <TrendLineChart
            title="Mean Arterial Pressure"
            unit="mmHg"
            priorVal={priorV.mbp}
            currentVal={curV.mbp}
            forecastVal={fv.mbp}
            normalRange={[65, 110]}
            dec={1}
          />
          <TrendLineChart
            title="Core Temperature"
            unit="°C"
            priorVal={priorV.temperature}
            currentVal={curV.temperature}
            forecastVal={fv.temperature}
            normalRange={[36, 38.3]}
            dec={1}
          />
          <TrendLineChart
            title="Blood Glucose"
            unit="mg/dL"
            priorVal={priorV.glucose}
            currentVal={curV.glucose}
            forecastVal={fv.glucose}
            normalRange={[70, 180]}
            dec={0}
          />
          <TrendLineChart
            title="SOFA Score (24h)"
            unit="pts"
            priorVal={priorGcs.sofa_24_hours}
            currentVal={curGcs.sofa_24_hours}
            forecastVal={fv.sofa_24_hours}
            normalRange={[0, 6]}
            dec={1}
          />
        </div>
      </SectionCard>

      {/* Actual vs Forecast Comparison Table */}
      <SectionCard
        title="Actual vs Forecasted Comparison Matrix"
        subtitle="Explicitly separates measured inputs (T-1h, T=0) from AI-predicted next-interval values (T+1h)"
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)", textAlign: "left", color: "var(--text-muted)", fontSize: 12 }}>
                <th style={{ padding: "8px 10px" }}>Parameter</th>
                <th style={{ padding: "8px 10px" }}>Actual (T-1h)</th>
                <th style={{ padding: "8px 10px" }}>Actual (T=0)</th>
                <th style={{ padding: "8px 10px" }}>AI Forecast (T+1h)</th>
                <th style={{ padding: "8px 10px" }}>Δ (Forecast − T=0)</th>
                <th style={{ padding: "8px 10px" }}>Forecast Status</th>
              </tr>
            </thead>
            <tbody>
              {comparisonKeys.map(({ key, prior, cur, fc }) => {
                const meta = VITAL_META[key] || { label: key, unit: "", dec: 1 };
                const sev = getSeverity(key, fc);
                const hasDelta = typeof fc === "number" && typeof cur === "number";
                const delta = hasDelta ? fc - cur : null;
                return (
                  <tr key={key} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <td style={{ padding: "10px", fontWeight: 600 }}>
                      {meta.label}{" "}
                      <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 400 }}>
                        ({meta.unit.trim()})
                      </span>
                    </td>
                    <td className="mono" style={{ padding: "10px", color: "var(--text-secondary)" }}>
                      {typeof prior === "number" ? prior.toFixed(meta.dec) : "--"}
                    </td>
                    <td className="mono" style={{ padding: "10px", color: "var(--brand-blue)", fontWeight: 600 }}>
                      {typeof cur === "number" ? cur.toFixed(meta.dec) : "--"}
                    </td>
                    <td className="mono" style={{ padding: "10px", color: "var(--brand-teal)", fontWeight: 700 }}>
                      {typeof fc === "number" ? fc.toFixed(meta.dec) : "--"}
                    </td>
                    <td className="mono" style={{ padding: "10px", color: "var(--text-secondary)" }}>
                      {delta != null ? `${delta >= 0 ? "+" : ""}${delta.toFixed(meta.dec)}` : "--"}
                    </td>
                    <td style={{ padding: "10px" }}>
                      <StatusBadge
                        tone={
                          sev === "critical"
                            ? "critical"
                            : sev === "warning"
                            ? "warning"
                            : sev === "normal"
                            ? "normal"
                            : "neutral"
                        }
                      >
                        {sev === "critical"
                          ? "Critical"
                          : sev === "warning"
                          ? "Warning"
                          : sev === "normal"
                          ? "In Range"
                          : "N/A"}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Outcomes + Complete Forecasted Vitals Reference */}
      <div className="grid-2">
        <SectionCard title="Predicted Outcomes Breakdown" subtitle="prediction_agent structured boolean & LOS predictions">
          <DataRow
            label="Hospital Discharge Likely"
            rawDisplay={typeof po.discharge_outcome === "boolean" ? (po.discharge_outcome ? "YES" : "NO") : "--"}
          />
          <DataRow
            label="ICU Exit Expected"
            rawDisplay={typeof po.icuouttime_outcome === "boolean" ? (po.icuouttime_outcome ? "YES" : "NO") : "--"}
          />
          <DataRow
            label="Mortality Risk"
            rawDisplay={typeof po.death_outcome === "boolean" ? (po.death_outcome ? "ELEVATED (TRUE)" : "LOW (FALSE)") : "--"}
          />
          <DataRow
            label="Sepsis Prediction"
            rawDisplay={typeof po.sepsis_outcome === "boolean" ? (po.sepsis_outcome ? "POSITIVE (TRUE)" : "NEGATIVE (FALSE)") : "--"}
          />
          <DataRow label="Estimated Remaining LOS" threshKey="los_outcome" value={po.los_outcome} unit="hours" dec={2} />
        </SectionCard>

        <SectionCard title="Complete Forecasted Vitals Reference" subtitle="Exact numeric payload returned in forecasted_vitals">
          {Object.entries(fv).map(([k, v]) => (
            <DataRow
              key={k}
              label={k.replace(/_/g, " ")}
              threshKey={k}
              value={v}
              dec={4}
            />
          ))}
        </SectionCard>
      </div>
    </div>
  );
}
