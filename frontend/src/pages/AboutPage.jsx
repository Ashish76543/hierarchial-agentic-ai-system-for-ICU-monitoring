import { SectionCard, StatusBadge } from "../components/ClinicalCards";

export function AboutPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <SectionCard
        title="Hierarchical Agentic AI System for ICU Monitoring"
        subtitle="Clinical Decision Support Platform combining LangGraph multi-agent orchestration, BioMistral-7B, and evidence-based ICU protocols"
        badge={<StatusBadge tone="info">v1.0.0 API</StatusBadge>}
      >
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: "var(--text-secondary)" }}>
          This application provides clinical decision support for Intensive Care Unit (ICU) patient monitoring.
          It accepts two temporal patient snapshots separated by one hour — <strong>Prior (T-1h)</strong> and{" "}
          <strong>Current (T=0)</strong> — and runs a 12-node LangGraph workflow combining LLM-based physiological
          forecasting, outcome prediction, and clinical summarization with deterministic rule-based severity scoring,
          syndrome detection, protocol selection, weaning evaluation, and ventilator parameterization.
        </p>
      </SectionCard>

      <div className="grid-2">
        <SectionCard title="Technology Stack" subtitle="Verified components from repository implementation">
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.85, color: "var(--text-secondary)" }}>
            <li>
              <strong>Frontend:</strong> React 19, Vite 7, modular CSS design tokens, and custom SVG clinical charts.
            </li>
            <li>
              <strong>Backend API:</strong> FastAPI + Uvicorn (<code className="mono">api.py</code>) exposing{" "}
              <code className="mono">POST /api/analyze</code> and <code className="mono">GET /health</code>.
            </li>
            <li>
              <strong>Agent Orchestration:</strong> LangGraph <code className="mono">StateGraph(OverallState)</code> in{" "}
              <code className="mono">graph.py</code>.
            </li>
            <li>
              <strong>Clinical LLM:</strong> Ollama <code className="mono">ChatOllama</code> running{" "}
              <code className="mono">hf.co/BioMistral/BioMistral-7B-GGUF:latest</code> with Pydantic structured outputs.
            </li>
          </ul>
        </SectionCard>

        <SectionCard title="Clinical Protocols & Dataset Schema" subtitle="Rule logic and input schema foundations">
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.85, color: "var(--text-secondary)" }}>
            <li>
              <strong>Input Feature Schema:</strong> Structured around MIMIC-IV style ICU records (
              <code className="mono">anchor_age</code>, <code className="mono">first_careunit</code>,{" "}
              <code className="mono">elixhauser_vanwalraven</code>, <code className="mono">pbw_kg</code>,{" "}
              <code className="mono">sofa_24_hours</code>, ABG labs, GCS, and Draeger/Hamilton ventilator fields).
            </li>
            <li>
              <strong>Ventilation Logic:</strong> ARDSNet lung-protective tidal volume (6 mL/kg PBW) and FiO₂/PEEP tables, plus NIV and HFNC modes.
            </li>
            <li>
              <strong>Weaning Criteria:</strong> Incorporates SCCM/ATS extubation readiness, SSC 2021 vasopressor weaning, and KDIGO CRRT discontinuation checks.
            </li>
          </ul>
        </SectionCard>
      </div>

      <SectionCard title="Known Scope & Clinical Limitations" subtitle="Important operational boundaries">
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.85, color: "var(--text-secondary)" }}>
          <li>
            <strong>Synchronous Execution:</strong> <code className="mono">POST /api/analyze</code> runs the full LangGraph pipeline synchronously and returns the final state in a single response; intermediate node-by-node streaming is not exposed by the backend.
          </li>
          <li>
            <strong>Session-Only History:</strong> The backend is stateless and does not persist patient cohorts in a database; patient session history in the UI reflects analyses executed in the current browser session.
          </li>
          <li>
            <strong>Local LLM Dependency:</strong> Live inference requires a running Ollama daemon with <code className="mono">hf.co/BioMistral/BioMistral-7B-GGUF:latest</code> pulled locally alongside the FastAPI server.
          </li>
          <li>
            <strong>Clinical Oversight Mandatory:</strong> All forecasted vitals, outcome risks, and ventilator recommendations are decision-support aids and must be validated by qualified ICU clinicians before any clinical action.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}
