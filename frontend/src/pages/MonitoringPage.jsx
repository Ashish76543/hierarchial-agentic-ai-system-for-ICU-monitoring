import { useState } from "react";
import {
  AlarmBanner,
  DataRow,
  EmptyState,
  MetricTile,
  SectionCard,
  StatusBadge,
} from "../components/ClinicalCards";
import { ThresholdGaugeBar, TrendLineChart } from "../components/Charts";

export function MonitoringPage({ activeRecord, alarms, onNavigate, onLoadOfflinePreview }) {
  const [section, setSection] = useState("all");

  if (!activeRecord) {
    return (
      <EmptyState
        title="No Patient Monitoring Data Available"
        description="Run an analysis on the AI Clinical Analysis page or load the offline reference preview to inspect hemodynamic, respiratory, and ventilator parameters."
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
            Go to AI Clinical Analysis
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
  const rv = data?.recommended_ventilator_changes || {};

  const priorV = req?.prior_vitals || {};
  const curV = req?.vitals || {};
  const curLabs = req?.labs || {};
  const priorLabs = req?.prior_labs || {};
  const curGcs = req?.gcs || {};
  const curVent = req?.ventilator || {};

  const shockIndex = fv.heart_rate && fv.sbp ? fv.heart_rate / fv.sbp : null;
  const pulsePressure = fv.sbp && fv.dbp ? fv.sbp - fv.dbp : null;
  const respRate = rv.set_rr1 ?? rv.rr ?? curVent.set_rr1 ?? curVent.rr ?? null;

  const filterTabs = [
    { id: "all", label: "All Systems" },
    { id: "hemodynamics", label: "Hemodynamics" },
    { id: "respiratory", label: "Respiratory & Ventilator" },
    { id: "labs", label: "Labs & Neuro (Input)" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <AlarmBanner alarms={alarms} />

      {/* Sub-navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {filterTabs.map((t) => {
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: active ? "1px solid var(--brand-blue)" : "1px solid var(--border-subtle)",
                  background: active ? "var(--brand-blue-soft)" : "var(--bg-surface)",
                  color: active ? "var(--brand-blue)" : "var(--text-secondary)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
          Timestamp: {activeRecord.timestamp}
        </span>
      </div>

      {/* Primary Vital Cards */}
      <div className="grid-kpi">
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
          label="Blood Pressure (SBP / DBP)"
          threshKey="sbp"
          value={fv.sbp}
          currentValue={curV.sbp}
          unit={`/ ${typeof fv.dbp === "number" ? fv.dbp.toFixed(0) : "--"} mmHg`}
          dec={0}
          target="SBP 90 – 180 mmHg"
        />
        <MetricTile
          label="Respiratory Rate (Vent)"
          threshKey="set_rr1"
          value={respRate}
          currentValue={curVent.set_rr1}
          unit="breaths/min"
          dec={0}
          target="10 – 25 /min"
          tag={respRate == null ? "Not Reported" : undefined}
        />
      </div>

      {/* Historical vs Forecast Trend Charts */}
      {(section === "all" || section === "hemodynamics") && (
        <SectionCard
          title="Vital Trajectory: Actual (T-1h → T=0) vs AI Forecast (T+1h)"
          subtitle="Solid blue shows actual clinical inputs; dashed teal shows BioMistral forecasted values"
        >
          <div className="grid-2">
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
              title="Mean Arterial Pressure (MBP)"
              unit="mmHg"
              priorVal={priorV.mbp}
              currentVal={curV.mbp}
              forecastVal={fv.mbp}
              normalRange={[65, 110]}
              dec={1}
            />
            <TrendLineChart
              title="Systolic Blood Pressure (SBP)"
              unit="mmHg"
              priorVal={priorV.sbp}
              currentVal={curV.sbp}
              forecastVal={fv.sbp}
              normalRange={[90, 180]}
              dec={1}
            />
          </div>
        </SectionCard>
      )}

      {/* Hemodynamics Detailed Section */}
      {(section === "all" || section === "hemodynamics") && (
        <div className="grid-3">
          <SectionCard title="Invasive Arterial Line" subtitle="Forecasted hemodynamic pressures">
            <div className="grid-2" style={{ gap: 10 }}>
              <MetricTile label="Heart Rate" threshKey="heart_rate" value={fv.heart_rate} currentValue={curV.heart_rate} unit="bpm" dec={1} target="50–120" />
              <MetricTile label="SBP (Inv)" threshKey="sbp" value={fv.sbp} currentValue={curV.sbp} unit="mmHg" dec={1} target="90–180" />
              <MetricTile label="DBP (Inv)" threshKey="dbp" value={fv.dbp} currentValue={curV.dbp} unit="mmHg" dec={1} target="60–110" />
              <MetricTile label="MBP (Inv)" threshKey="mbp" value={fv.mbp} currentValue={curV.mbp} unit="mmHg" dec={1} target="≥ 65" />
            </div>
          </SectionCard>

          <SectionCard title="Non-Invasive BP (NIBP)" subtitle="Cuff-measured forecast & cuff/art delta">
            <DataRow label="SBP-NI" threshKey="sbp_ni" value={fv.sbp_ni} unit="mmHg" dec={1} />
            <DataRow label="DBP-NI" threshKey="dbp_ni" value={fv.dbp_ni} unit="mmHg" dec={1} />
            <DataRow label="MBP-NI" threshKey="mbp_ni" value={fv.mbp_ni} unit="mmHg" dec={1} />
            <div style={{ marginTop: 14, fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
              Invasive vs NIBP Delta
            </div>
            {[
              ["SBP Delta", fv.sbp, fv.sbp_ni],
              ["DBP Delta", fv.dbp, fv.dbp_ni],
              ["MBP Delta", fv.mbp, fv.mbp_ni],
            ].map(([label, inv, ni]) => {
              const delta = inv != null && ni != null ? inv - ni : null;
              const highDiff = delta != null && Math.abs(delta) > 15;
              return (
                <DataRow
                  key={label}
                  label={label}
                  rawDisplay={delta != null ? `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}` : "--"}
                  unit={highDiff ? "mmHg (>15)" : "mmHg"}
                />
              );
            })}
          </SectionCard>

          <SectionCard title="Derived & Metabolic Indices" subtitle="Hemodynamic & metabolic parameters">
            <DataRow label="Shock Index (HR ÷ SBP)" threshKey="shock_index" value={shockIndex} dec={2} />
            <DataRow label="Pulse Pressure (SBP − DBP)" value={pulsePressure} unit="mmHg" dec={0} />
            <DataRow label="Core Temperature" threshKey="temperature" value={fv.temperature} unit="°C" dec={1} />
            <DataRow label="Blood Glucose" threshKey="glucose" value={fv.glucose} unit="mg/dL" dec={0} />
            <DataRow label="SOFA Score (24h)" threshKey="sofa_24_hours" value={fv.sofa_24_hours} unit="/ 24" dec={1} />
          </SectionCard>
        </div>
      )}

      {/* Respiratory & Ventilator Section */}
      {(section === "all" || section === "respiratory") && (
        <div className="grid-3">
          <SectionCard
            title="Ventilator Risk Gauges"
            subtitle="Recommended ventilator stress levels"
            badge={<StatusBadge tone={rv.mode ? "info" : "neutral"}>{rv.mode || "NO CHANGE"}</StatusBadge>}
          >
            {data?.recommended_ventilator_changes == null ? (
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                No ventilator changes recommended (`recommended_ventilator_changes` is null — patient may not require active respiratory support escalation).
              </div>
            ) : (
              <>
                <ThresholdGaugeBar label="FiO₂ Set" value={rv.set_fio21} max={100} unit="%" warn={60} crit={80} />
                <ThresholdGaugeBar label="PEEP" value={rv.set_peep1} max={25} unit="cmH₂O" warn={10} crit={16} />
                <ThresholdGaugeBar label="Respiratory Rate" value={rv.set_rr1} max={40} unit="/min" warn={25} crit={32} />
                <ThresholdGaugeBar label="Peak Pressure (Ppeak)" value={rv.ppeak} max={50} unit="cmH₂O" warn={30} crit={40} />
                <ThresholdGaugeBar label="Insp. Pressure (PC)" value={rv.set_pc1} max={45} unit="cmH₂O" warn={25} crit={35} />
              </>
            )}
          </SectionCard>

          <SectionCard title="Recommended Set Parameters" subtitle="ARDSNet / NIV / HFNC output from ventilator_setting_agent">
            <DataRow label="Mode" rawDisplay={rv.mode ?? "--"} />
            <DataRow label="FiO₂ (set_fio21)" threshKey="set_fio21" value={rv.set_fio21} unit="%" dec={0} />
            <DataRow label="HFNC Flow Rate" value={rv.hfnc_flow_rate} unit="L/min" dec={0} />
            <DataRow label="PEEP (set_peep1)" threshKey="set_peep1" value={rv.set_peep1} unit="cmH₂O" dec={0} />
            <DataRow label="Total PEEP" threshKey="set_peep1" value={rv.total_peep} unit="cmH₂O" dec={0} />
            <DataRow label="Pressure Support" value={rv.pressure_support} unit="cmH₂O" dec={0} />
            <DataRow label="Resp Rate (set_rr1)" threshKey="set_rr1" value={rv.set_rr1} unit="/min" dec={0} />
            <DataRow label="Total RR" threshKey="set_rr1" value={rv.total_rr} unit="/min" dec={0} />
            <DataRow label="Tidal Volume (set_tv1)" threshKey="set_tv1" value={rv.set_tv1} unit="mL" dec={0} />
            <DataRow label="Total TV" threshKey="set_tv1" value={rv.total_tv} unit="mL" dec={0} />
            <DataRow label="I:E Ratio" rawDisplay={rv.set_ie_ratio1 ? `1:${rv.set_ie_ratio1}` : "--"} />
          </SectionCard>

          <SectionCard title="Pressure & Vendor Aliases" subtitle="Draeger / Hamilton pressure parameters">
            <DataRow label="PC Level (set_pc1)" threshKey="set_pc1" value={rv.set_pc1} unit="cmH₂O" dec={0} />
            <DataRow label="Pinsp Draeger (_pinsp_draeger2)" threshKey="set_pc1" value={rv._pinsp_draeger2} unit="cmH₂O" dec={0} />
            <DataRow label="Pinsp Hamilton (_pinsp_hamilton2)" threshKey="set_pc1" value={rv._pinsp_hamilton2} unit="cmH₂O" dec={0} />
            <DataRow label="PCV Level (_pcv_level2)" threshKey="set_pc1" value={rv._pcv_level2} unit="cmH₂O" dec={0} />
            <DataRow label="PC Draeger (_set_pc_draeger)" threshKey="set_pc1" value={rv._set_pc_draeger} unit="cmH₂O" dec={0} />
            <DataRow label="Peak Pressure (ppeak)" threshKey="ppeak" value={rv.ppeak} unit="cmH₂O" dec={0} />
            <DataRow label="RR (rr)" threshKey="set_rr1" value={rv.rr} unit="/min" dec={0} />
          </SectionCard>
        </div>
      )}

      {/* Labs & Neuro Input Section */}
      {(section === "all" || section === "labs") && (
        <SectionCard
          title="Arterial Blood Gas, Neurological (GCS) & Current Ventilator Inputs"
          subtitle="Source T-1h and T=0 inputs when submitted via AI Clinical Analysis"
        >
          {req ? (
            <div className="grid-2">
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 8 }}>
                  ABG & Labs (Prior T-1h → Current T=0)
                </div>
                <DataRow label="Arterial pH" rawDisplay={`${priorLabs.pH ?? "--"} → ${curLabs.pH ?? "--"}`} />
                <DataRow label="pCO₂" rawDisplay={`${priorLabs.pCO2 ?? "--"} → ${curLabs.pCO2 ?? "--"}`} unit="mmHg" />
                <DataRow label="pO₂" rawDisplay={`${priorLabs.pO2 ?? "--"} → ${curLabs.pO2 ?? "--"}`} unit="mmHg" />
                <DataRow
                  label="Calculated Bicarbonate"
                  rawDisplay={`${priorLabs.calculated_bicarbonate ?? "--"} → ${curLabs.calculated_bicarbonate ?? "--"}`}
                  unit="mEq/L"
                />
                <DataRow label="sO₂" rawDisplay={`${priorLabs.so2 ?? "--"} → ${curLabs.so2 ?? "--"}`} unit="%" />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 8 }}>
                  Neurological (GCS) & Baseline Ventilator (T=0)
                </div>
                <DataRow label="Total GCS" value={curGcs.gcs} unit="/ 15" dec={0} />
                <DataRow
                  label="GCS Subscores (E / V / M)"
                  rawDisplay={`${curGcs.gcs_eyes ?? "--"} / ${curGcs.gcs_verbal ?? "--"} / ${curGcs.gcs_motor ?? "--"}`}
                />
                <DataRow label="Current SOFA (24h)" threshKey="sofa_24_hours" value={curGcs.sofa_24_hours} unit="/ 24" dec={0} />
                <DataRow label="Baseline FiO₂ (T=0)" threshKey="set_fio21" value={curVent.set_fio21} unit="%" dec={0} />
                <DataRow label="Baseline PEEP (T=0)" threshKey="set_peep1" value={curVent.set_peep1} unit="cmH₂O" dec={0} />
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
              Input lab/GCS/baseline ventilator snapshots are not available because the current record was loaded as an output-only preview. Submit a patient payload on the AI Clinical Analysis page to inspect T-1h and T=0 lab and neuro telemetry.
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
