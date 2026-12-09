// Physiological thresholds preserved from original ICUDashboard.jsx
// Format: [critLow, warnLow, warnHigh, critHigh]
export const THRESH = {
  heart_rate:     [40,   50,   120,  150],
  sbp:            [60,   90,   180,  220],
  dbp:            [40,   60,   110,  130],
  mbp:            [50,   65,   110,  130],
  sbp_ni:         [60,   90,   180,  220],
  dbp_ni:         [40,   60,   110,  130],
  mbp_ni:         [50,   65,   110,  130],
  spO2:           [85,   92,   null, null],
  temperature:    [35,   36,   38.3, 39.5],
  glucose:        [50,   70,   180,  250],
  sofa_24_hours:  [null, null, 6,    10],
  set_fio21:      [null, null, 60,   80],
  set_peep1:      [null, null, 10,   16],
  set_rr1:        [null, null, 25,   32],
  set_pc1:        [null, null, 25,   35],
  ppeak:          [null, null, 30,   40],
  set_tv1:        [null, null, 550,  700],
  los_outcome:    [null, null, 24,   72],
  shock_index:    [null, null, 0.9,  1.0],
  pulse_pressure: [null, null, null, null],
};

export const VITAL_META = {
  heart_rate:    { label: "Heart Rate", unit: "bpm", target: "50 – 120 bpm", dec: 1 },
  spO2:          { label: "Oxygen Saturation (SpO2)", unit: "%", target: ">= 92%", dec: 1 },
  sbp:           { label: "Systolic BP (Invasive)", unit: "mmHg", target: "90 – 180 mmHg", dec: 1 },
  dbp:           { label: "Diastolic BP (Invasive)", unit: "mmHg", target: "60 – 110 mmHg", dec: 1 },
  mbp:           { label: "Mean Arterial Pressure", unit: "mmHg", target: ">= 65 mmHg", dec: 1 },
  sbp_ni:        { label: "Systolic BP (NIBP)", unit: "mmHg", target: "90 – 180 mmHg", dec: 1 },
  dbp_ni:        { label: "Diastolic BP (NIBP)", unit: "mmHg", target: "60 – 110 mmHg", dec: 1 },
  mbp_ni:        { label: "MAP (NIBP)", unit: "mmHg", target: ">= 65 mmHg", dec: 1 },
  temperature:   { label: "Core Temperature", unit: "°C", target: "36.0 – 38.3 °C", dec: 1 },
  glucose:       { label: "Blood Glucose", unit: "mg/dL", target: "70 – 180 mg/dL", dec: 0 },
  sofa_24_hours: { label: "SOFA Score (24h)", unit: "/ 24", target: "< 6", dec: 1 },
};

/**
 * Returns semantic severity level: "critical" | "warning" | "normal" | "neutral"
 */
export function getSeverity(key, value) {
  if (typeof value !== "number" || Number.isNaN(value)) return "neutral";
  const t = THRESH[key];
  if (!t) return "neutral";
  const [cL, wL, wH, cH] = t;
  if ((cL !== null && value <= cL) || (cH !== null && value >= cH)) return "critical";
  if ((wL !== null && value <= wL) || (wH !== null && value >= wH)) return "warning";
  return "normal";
}

export function isAlarm(key, value) {
  const sev = getSeverity(key, value);
  return sev === "critical" || sev === "warning";
}

export function formatMetric(value, dec = 1) {
  if (typeof value !== "number" || Number.isNaN(value)) return "--";
  return value.toFixed(dec);
}

export function severityToColor(sev) {
  switch (sev) {
    case "critical":
      return "var(--status-crit)";
    case "warning":
      return "var(--status-warn)";
    case "normal":
      return "var(--status-normal)";
    default:
      return "var(--text-primary)";
  }
}

/**
 * Exact 12-node LangGraph workflow matching graph.py lines 432-468.
 */
export const AGENT_STAGES = [
  {
    id: "stage-0",
    title: "1. Patient Data Ingestion",
    subtitle: "Entry State Routing",
    mode: "Orchestration",
  },
  {
    id: "stage-1",
    title: "2. Parallel LLM Forecasting & Prediction",
    subtitle: "BioMistral-7B-GGUF via Ollama (Structured Output)",
    mode: "LLM Inference",
  },
  {
    id: "stage-2",
    title: "3. Clinical Summarization (Fan-In)",
    subtitle: "BioMistral-7B-GGUF Synthesis",
    mode: "LLM Inference",
  },
  {
    id: "stage-3",
    title: "4. Action Pipeline Coordinator",
    subtitle: "Clinical Rule Activation",
    mode: "Orchestration",
  },
  {
    id: "stage-4",
    title: "5. Severity & Syndrome Detection",
    subtitle: "Deterministic Physiological Rule Evaluation",
    mode: "Rule Engine",
  },
  {
    id: "stage-5",
    title: "6. Parallel Protocol & Weaning Evaluation",
    subtitle: "ARDSNet, SCCM/ATS, SSC 2021, KDIGO Logic",
    mode: "Rule Engine",
  },
  {
    id: "stage-6",
    title: "7. Escalation, Treatment & Ventilator Plan",
    subtitle: "Reconciliation & Final Output",
    mode: "Rule Engine",
  },
];

export const AGENT_NODES = [
  {
    id: "start_agent",
    name: "Start Agent",
    stageId: "stage-0",
    kind: "orchestration",
    role: "Entry State Orchestrator",
    description:
      "Initializes graph execution from START and fans out current (T=0) and prior (T-1h) patient snapshots to the parallel forecasting and prediction agents.",
    reads: ["original_static", "original_vitals", "prior_vitals", "original_labs", "prior_labs", "original_gcs", "original_ventilator", "original_interventions"],
    writes: [],
    outputKey: null,
    upstream: ["START"],
    downstream: ["forecast_agent", "prediction_agent"],
  },
  {
    id: "forecast_agent",
    name: "Forecasting Agent",
    stageId: "stage-1",
    kind: "llm",
    model: "hf.co/BioMistral/BioMistral-7B-GGUF:latest",
    role: "Physiological Vital Forecasting",
    description:
      "Compares T-1h and T=0 vitals, labs, GCS, ventilator settings, and interventions using BioMistral-7B structured output (ForecastOutput) to forecast 11 physiological parameters.",
    reads: ["original_static", "prior_*", "original_*"],
    writes: ["forecasted_vitals", "previous_forecasted_vitals"],
    outputKey: "forecasted_vitals",
    upstream: ["start_agent"],
    downstream: ["summarization_agent"],
  },
  {
    id: "prediction_agent",
    name: "Prediction Agent",
    stageId: "stage-1",
    kind: "llm",
    model: "hf.co/BioMistral/BioMistral-7B-GGUF:latest",
    role: "Clinical Outcome Prediction",
    description:
      "Analyzes temporal deterioration or recovery trends via BioMistral-7B structured output (OutcomeOutput) to predict discharge, ICU exit, mortality risk, sepsis, and length of stay.",
    reads: ["original_static", "prior_*", "original_*"],
    writes: ["outcomes", "previous_outcomes"],
    outputKey: "predicted_outcomes",
    upstream: ["start_agent"],
    downstream: ["summarization_agent"],
  },
  {
    id: "summarization_agent",
    name: "Summarization Agent",
    stageId: "stage-2",
    kind: "llm",
    model: "hf.co/BioMistral/BioMistral-7B-GGUF:latest",
    role: "Fan-In Physician Summary",
    description:
      "Synchronizes outputs from both forecast_agent and prediction_agent to synthesize a four-paragraph narrative covering Trend, Current Status, Forecast, and Outcomes.",
    reads: ["original_*", "prior_*", "forecasted_vitals", "outcomes"],
    writes: ["clinical_summary", "previous_clinical_summary"],
    outputKey: "clinical_summary",
    upstream: ["forecast_agent", "prediction_agent"],
    downstream: ["action_agent"],
  },
  {
    id: "action_agent",
    name: "Action Agent",
    stageId: "stage-3",
    kind: "orchestration",
    role: "Decision Support Synchronization",
    description:
      "Transitions the pipeline from LLM synthesis into deterministic clinical scoring, syndrome detection, and intervention planning.",
    reads: ["clinical_summary", "forecasted_vitals", "outcomes"],
    writes: [],
    outputKey: null,
    upstream: ["summarization_agent"],
    downstream: ["severity_scoring_agent"],
  },
  {
    id: "severity_scoring_agent",
    name: "Severity Scoring Agent",
    stageId: "stage-4",
    kind: "rule",
    role: "Physiological Threshold Scoring",
    description:
      "Computes Shock Index (HR / SBP) and evaluates 9 binary physiological flags: hypotension (MBP < 65), hypoxia (SpO2 < 92), severe hypoxia (< 88), acidosis (pH < 7.35), hypercapnia (pCO2 > 45), hypoxemia lab (pO2 < 80), neurological impairment (GCS < 13), high FiO2 (> 40%), and high PEEP (> 8).",
    reads: ["forecasted_vitals", "original_labs", "original_gcs", "original_ventilator"],
    writes: ["severity_scores"],
    outputKey: "severity_scores",
    upstream: ["action_agent"],
    downstream: ["syndrome_detection_agent"],
  },
  {
    id: "syndrome_detection_agent",
    name: "Syndrome Detection Agent",
    stageId: "stage-4",
    kind: "rule",
    role: "Clinical Syndrome Classification",
    description:
      "Aggregates severity flags and sepsis prediction into 5 clinical syndromes: respiratory failure, severe respiratory failure, circulatory shock (hypotension or Shock Index > 0.9), neurological failure, and sepsis.",
    reads: ["severity_scores", "outcomes"],
    writes: ["detected_syndromes"],
    outputKey: "detected_syndromes",
    upstream: ["severity_scoring_agent"],
    downstream: ["protocol_selection_agent", "weaning_agent"],
  },
  {
    id: "protocol_selection_agent",
    name: "Protocol Selection Agent",
    stageId: "stage-5",
    kind: "rule",
    role: "Clinical Protocol Mapping",
    description:
      "Selects oxygen (invasive vs noninvasive), circulation (vasopressor), and renal (CRRT when sepsis + circulatory shock co-occur) protocols based on detected syndromes.",
    reads: ["detected_syndromes"],
    writes: ["selected_protocols"],
    outputKey: "selected_protocols",
    upstream: ["syndrome_detection_agent"],
    downstream: ["escalation_agent"],
  },
  {
    id: "weaning_agent",
    name: "Weaning Agent",
    stageId: "stage-5",
    kind: "rule",
    role: "Step-Down & De-escalation Check",
    description:
      "Evaluates active organ support against SCCM/ATS extubation readiness, NIV-to-HFNC, HFNC-to-room-air, SSC 2021 vasopressor weaning, and KDIGO CRRT discontinuation criteria.",
    reads: ["forecasted_vitals", "original_labs", "original_gcs", "original_ventilator", "original_interventions", "severity_scores", "outcomes"],
    writes: ["weaning_recommendation"],
    outputKey: "weaning_recommendation",
    upstream: ["syndrome_detection_agent"],
    downstream: ["escalation_agent"],
  },
  {
    id: "escalation_agent",
    name: "Escalation Agent",
    stageId: "stage-6",
    kind: "rule",
    role: "Support Escalation Decision",
    description:
      "Synchronizes protocol selection and weaning evaluation to output binary escalation flags across invasive, noninvasive, highflow, vasopressor, and CRRT support.",
    reads: ["selected_protocols", "original_interventions"],
    writes: ["escalation_decision"],
    outputKey: "escalation_decision",
    upstream: ["protocol_selection_agent", "weaning_agent"],
    downstream: ["treatment_agent"],
  },
  {
    id: "treatment_agent",
    name: "Treatment Agent",
    stageId: "stage-6",
    kind: "rule",
    role: "Intervention Reconciliation",
    description:
      "Starts from current interventions, applies weaning step-downs, overrides with escalation decisions, and enforces mutual exclusivity among invasive, NIV, and HFNC modes.",
    reads: ["escalation_decision", "weaning_recommendation", "original_interventions"],
    writes: ["recommended_interventions"],
    outputKey: "recommended_interventions",
    upstream: ["escalation_agent"],
    downstream: ["ventilator_setting_agent"],
  },
  {
    id: "ventilator_setting_agent",
    name: "Ventilator Setting Agent",
    stageId: "stage-6",
    kind: "rule",
    role: "ARDSNet / NIV / HFNC Parameterization",
    description:
      "Computes target respiratory settings (tidal volume at 6 mL/kg PBW, ARDSNet FiO2/PEEP table, RR, pressure control, and ventilator vendor aliases) based on the active recommended respiratory mode.",
    reads: ["original_static", "original_labs", "forecasted_vitals", "original_ventilator", "recommended_interventions"],
    writes: ["recommended_ventilator_changes"],
    outputKey: "recommended_ventilator_changes",
    upstream: ["treatment_agent"],
    downstream: ["END"],
  },
];
