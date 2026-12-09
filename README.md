# Hierarchical Agentic AI System for ICU Monitoring

An end-to-end **Clinical Decision Support System (CDSS)** for Intensive Care Unit (ICU) patient monitoring. The platform combines a **LangGraph hierarchical multi-agent workflow** powered by **BioMistral-7B** (via Ollama) and deterministic critical-care rule engines with a **FastAPI** backend and an enterprise-grade **React + Vite** clinical dashboard.

> **Clinical Disclaimer:** This software is a clinical decision-support prototype and research system. All AI-generated forecasts, risk predictions, and treatment/ventilator recommendations require verification by qualified ICU clinicians prior to any clinical intervention.

---

## 1. Project Overview

ICU clinicians continuously evaluate high-dimensional physiological signals, arterial blood gases, neurological status, ventilator mechanics, and active organ support across rapidly changing patient trajectories. This system ingests paired patient snapshots separated by one hour—**Prior (`T-1h`)** and **Current (`T=0`)**—and executes a 12-node hierarchical LangGraph pipeline to generate:

- Next-interval physiological vital sign forecasts (`T+1h`)
- Clinical outcome predictions (discharge, ICU exit, mortality risk, sepsis, length of stay)
- A structured four-paragraph physician clinical summary
- Deterministic severity scores and ICU syndrome detections
- Guideline-informed protocol selections, weaning evaluations, escalation decisions, and target ventilator settings

---

## 2. Problem Statement

Conventional ICU dashboards display raw telemetry in isolation without synthesizing temporal deterioration trends (`T-1h` → `T=0`), forecasting near-term instability, or mapping multi-system organ dysfunction to standardized bedside protocols (such as ARDSNet lung-protective ventilation, SCCM/ATS extubation readiness, SSC 2021 vasopressor weaning, and KDIGO CRRT criteria). Conversely, pure LLM outputs without deterministic clinical guardrails risk inconsistent treatment logic.

---

## 3. Project Objectives

1. **Temporal Physiological Synthesis:** Evaluate 1-hour patient trajectories (`T-1h` vs `T=0`) across vitals, ABG labs, GCS/SOFA, ventilator settings, and organ support.
2. **Hierarchical Hybrid AI Architecture:** Combine LLM-based clinical reasoning (**BioMistral-7B-GGUF**) for forecasting, outcome prediction, and summarization with deterministic rule-based agents for severity scoring, syndrome detection, escalation, weaning, and ventilator calculations.
3. **Clinician-Centered Decision Support UI:** Present forecasts, actual-vs-predicted trends, hemodynamic indices, ventilator risk gauges, and multi-agent pipeline outputs in a clean, accessible healthcare SaaS interface.
4. **Strict Separation of Concerns:** Maintain a clean REST API contract (`POST /api/analyze`, `GET /health`) between the FastAPI/LangGraph backend and the React frontend.

---

## 4. System Architecture

```mermaid
flowchart LR
    UI["React + Vite Clinical Dashboard (frontend/)"] -->|"GET /health"| API["FastAPI Server (api.py)"]
    UI -->|"POST /api/analyze (ICURequest JSON)"| API
    API -->|"graph.invoke(OverallState)"| LG["LangGraph Compiled StateGraph (graph.py)"]
    LG -->|"Structured Output & Synthesis"| OLL["Ollama Runtime (BioMistral-7B-GGUF)"]
    LG -->|"Deterministic Clinical Rules"| RULES["Severity, Syndrome, Protocol, Weaning & ARDSNet Agents"]
    LG -->|"Final State"| API
    API -->|"ICUResponse JSON"| UI
```

---

## 5. Multi-Agent Architecture

The orchestration layer in [`graph.py`](graph.py) implements a **12-node `StateGraph(OverallState)`** organized into hierarchical stages with parallel fan-out and fan-in synchronization:

```mermaid
flowchart TD
    START(["START"]) --> SA["start_agent (Entry Orchestrator)"]
    SA -->|"Parallel Fan-Out"| FA["forecast_agent (BioMistral-7B)"]
    SA -->|"Parallel Fan-Out"| PA["prediction_agent (BioMistral-7B)"]

    FA -->|"Fan-In"| SUM["summarization_agent (BioMistral-7B)"]
    PA -->|"Fan-In"| SUM

    SUM --> AA["action_agent (Coordinator)"]
    AA --> SEV["severity_scoring_agent (Rule Engine)"]
    SEV --> SYN["syndrome_detection_agent (Rule Engine)"]

    SYN -->|"Parallel Fan-Out"| PRO["protocol_selection_agent (Rule Engine)"]
    SYN -->|"Parallel Fan-Out"| WEAN["weaning_agent (Rule Engine)"]

    PRO -->|"Fan-In"| ESC["escalation_agent (Rule Engine)"]
    WEAN -->|"Fan-In"| ESC

    ESC --> TRT["treatment_agent (Rule Engine)"]
    TRT --> VENT["ventilator_setting_agent (Rule Engine)"]
    VENT --> END(["END"])
```

### Individual Agent Descriptions

| # | Node ID | Type | Responsibility | State Outputs |
|---|---|---|---|---|
| 1 | `start_agent` | Orchestration | Entry pass-through node routing `T-1h` and `T=0` patient state to parallel LLM agents. | Pass-through |
| 2 | `forecast_agent` | LLM (`BioMistral-7B`) | Compares `prior_*` (`T-1h`) and `original_*` (`T=0`) snapshots via Pydantic structured output (`ForecastOutput`) to forecast 11 physiological parameters. | `forecasted_vitals`, `previous_forecasted_vitals` |
| 3 | `prediction_agent` | LLM (`BioMistral-7B`) | Evaluates patient trend and clinical context via Pydantic structured output (`OutcomeOutput`) to predict discharge, ICU exit, death risk, sepsis, and LOS. | `outcomes`, `previous_outcomes` |
| 4 | `summarization_agent` | LLM (`BioMistral-7B`) | Fans in after both `forecast_agent` and `prediction_agent` complete; writes a 4-paragraph clinical summary (Trend, Current Status, Forecast, Outcomes). | `clinical_summary`, `previous_clinical_summary` |
| 5 | `action_agent` | Orchestration | Bridges LLM synthesis into the deterministic critical-care rule pipeline. | Pass-through |
| 6 | `severity_scoring_agent` | Deterministic Rule | Computes `shock_index` (`HR / SBP`) and 9 binary flags (`hypotension`, `hypoxia`, `severe_hypoxia`, `acidosis`, `hypercapnia`, `hypoxemia_lab`, `neurological_impairment`, `high_fio2`, `high_peep`). | `severity_scores` |
| 7 | `syndrome_detection_agent` | Deterministic Rule | Detects 5 syndromes (`respiratory_failure`, `severe_respiratory_failure`, `circulatory_shock`, `neurological_failure`, `sepsis`) using severity scores and predicted sepsis outcome. | `detected_syndromes` |
| 8 | `protocol_selection_agent` | Deterministic Rule | Selects `oxygen_protocol` (`invasive` / `noninvasive`), `circulation_protocol` (`vasopressor`), and `renal_protocol` (`crrt` if sepsis + circulatory shock). | `selected_protocols` |
| 9 | `weaning_agent` | Deterministic Rule | Evaluates active organ support against SCCM/ATS extubation readiness, NIV-to-HFNC, HFNC-to-room-air, SSC 2021 vasopressor weaning, and KDIGO CRRT discontinuation criteria. | `weaning_recommendation` |
| 10 | `escalation_agent` | Deterministic Rule | Fans in after `protocol_selection_agent` and `weaning_agent` to determine binary escalation flags (`invasive`, `noninvasive`, `highflow`, `vasopressor`, `crrt`). | `escalation_decision` |
| 11 | `treatment_agent` | Deterministic Rule | Reconciles current interventions with weaning step-downs, overrides with escalation decisions, and enforces mutual exclusivity across `invasive`, `noninvasive`, and `highflow`. | `recommended_interventions` |
| 12 | `ventilator_setting_agent` | Deterministic Rule | Calculates target parameters for `HFNC`, `NIV`, or `INVASIVE` ventilation (ARDSNet `6 mL/kg` PBW tidal volume, FiO2/PEEP table, RR, pressure control, and ventilator vendor aliases). | `recommended_ventilator_changes` |

---

## 6. Agent Communication Workflow

All agents communicate through a shared typed state dictionary (`OverallState` in `graph.py`), ensuring type safety and deterministic synchronization:

1. **Input Ingestion:** `api.py` maps the incoming `ICURequest` into `OverallState` (`original_static`, `original_*` for `T=0`, and `prior_*` for `T-1h`).
2. **Parallel Inference & Fan-In:** `forecast_agent` and `prediction_agent` execute after `start_agent`. LangGraph waits for both branches to populate `forecasted_vitals` and `outcomes` before triggering `summarization_agent`.
3. **Rule Cascade & Reconciliation:** `severity_scoring_agent` and `syndrome_detection_agent` transform forecasted vitals, labs, GCS, ventilator settings, and sepsis outcomes into clinical syndromes, which branch into `protocol_selection_agent` and `weaning_agent` before converging at `escalation_agent` → `treatment_agent` → `ventilator_setting_agent`.

---

## 7. Frontend / Backend Communication

```mermaid
sequenceDiagram
    participant Clinician as Clinician / Browser UI
    participant Frontend as React Frontend (frontend/src)
    participant API as FastAPI (api.py)
    participant Graph as LangGraph Pipeline (graph.py)
    participant Ollama as Ollama (BioMistral-7B-GGUF)

    Clinician->>Frontend: Open Dashboard
    Frontend->>API: GET /health
    API-->>Frontend: 200 OK {"status": "ok"}

    Clinician->>Frontend: Submit T-1h & T=0 Patient Snapshot
    Frontend->>API: POST /api/analyze (ICURequest)
    API->>Graph: graph.invoke(state)
    Graph->>Ollama: Forecast + Prediction + Summary Prompts
    Ollama-->>Graph: Structured Outputs + 4-Paragraph Summary
    Graph->>Graph: Severity -> Syndrome -> Protocol/Weaning -> Escalation -> Treatment -> Ventilator
    Graph-->>API: Final OverallState
    API-->>Frontend: 200 OK (ICUResponse JSON)
    Frontend-->>Clinician: Render Overview, Monitoring, Workflow & Forecast Views
```

---

## 8. AI / LLM Integrations

- **Primary Inference Model:** `ChatOllama(model="hf.co/BioMistral/BioMistral-7B-GGUF:latest")` via `langchain-ollama`.
- **Structured Output Enforcement:** `forecast_model = llm.with_structured_output(ForecastOutput)` and `outcome_model = llm.with_structured_output(OutcomeOutput)` with Pydantic `extra="forbid"` schemas (`ForecastSt`, `OutcomesSt`) to prevent hallucinated keys.
- **Prompt Design:** `summarization_agent` uses a compact, flat prompt structure explicitly commented in `graph.py` to avoid throttling `BioMistral-7B-GGUF`.
- **Exploratory Notebooks:** The repository also includes Jupyter notebooks (`main.ipynb`–`main4.ipynb`) documenting iterative graph development and an experimental exploration of `amazon/chronos-t5-small` in `main4.ipynb` (not wired into `api.py` / `graph.py`).

---

## 9. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `^19.2.0`, Vite `^7.3.1`, CSS Custom Properties (Light-first design tokens + Dark toggle), Custom SVG Charts & Icons |
| **Backend API** | FastAPI, Uvicorn (`uvicorn[standard]`), Pydantic |
| **Agent Orchestration** | LangGraph (`StateGraph`), LangChain Core (`langchain-core`) |
| **LLM Runtime** | Ollama + `langchain-ollama` (`hf.co/BioMistral/BioMistral-7B-GGUF:latest`) |
| **Linting & Build** | ESLint `^9.39.1`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, Vite Bundler |

---

## 10. Frontend & Backend Architecture

### Frontend Architecture (`frontend/src/`)

- **Entry & Shell:** `main.jsx` → `App.jsx` → `ICUDashboard.jsx` manages session analysis records, active patient selection, `/health` connectivity polling, hash-synchronized view navigation, and theme state.
- **Navigation Views:**
  1. **Overview (`OverviewPage.jsx`):** Session KPIs, active threshold alerts, patient demographics, predicted outcomes, forecasted key vitals, severity/syndrome risk profile, clinical summary, and session history table.
  2. **Patient Monitoring (`MonitoringPage.jsx`):** Hemodynamic arterial/NIBP metrics, Shock Index, Pulse Pressure, Invasive-vs-NIBP deltas, respiratory & ventilator gauges (including Draeger/Hamilton pressure parameters), and ABG/GCS inputs.
  3. **AI Clinical Analysis (`AnalysisPage.jsx`):** Dual-timepoint (`T-1h` & `T=0`) structured clinical form, Raw Request JSON editor, Response JSON inspector, live execution status, and clinical decision outputs (interventions, escalation, protocols, weaning, ventilator plan).
  4. **Multi-Agent Workflow (`WorkflowPage.jsx`):** Interactive visualization of all 12 LangGraph nodes with stage grouping, state reads/writes, and live output inspection.
  5. **Forecasting & Analytics (`ForecastingPage.jsx`):** Actual (`T-1h`, `T=0`) vs Predicted (`T+1h`) SVG trend charts, comparison matrix table, predicted outcomes breakdown, and full forecasted vitals reference.
  6. **About Project (`AboutPage.jsx`):** Architecture, clinical protocol references, dataset schema notes, and operational limitations.
- **API Client (`services/icuApi.js`):** Calls `GET /health` and `POST /api/analyze`, defaulting to `VITE_API_URL` or `http://localhost:8000` while preserving exact `ICURequest` and `ICUResponse` contracts.

### Backend Architecture (`api.py` & `graph.py`)

- `api.py` defines the FastAPI application, permissive CORS middleware (`allow_origins=["*"]`), `ICURequest` / `ICUResponse` Pydantic schemas, `POST /api/analyze`, and `GET /health`.
- `graph.py` defines `OverallState`, the 12 agent functions, and `build_graph()` returning the compiled `graph`.

---

## 11. Dataset & Clinical Feature Schema

No raw patient CSV/database files are stored in this repository. Based on `graph.py` and the development notebooks (`main.ipynb`–`main4.ipynb`), the input schema is structured around **MIMIC-IV style de-identified ICU clinical variables**:

- **Static Admission Fields (`static`):** `intime`, `outtime`, `gender`, `anchor_year`, `anchor_age`, `insurance`, `language`, `marital_status`, `race`, `first_careunit`, `pbw_kg` (required by `ventilator_setting_agent`), `height_inch`, `elixhauser_vanwalraven`.
- **Vitals (`vitals` & `prior_vitals`):** `heart_rate`, `sbp`, `dbp`, `mbp`, `temperature`, `sbp_ni`, `dbp_ni`, `mbp_ni`, `spO2`, `glucose`.
- **ABG & Labs (`labs` & `prior_labs`):** `pH`, `pCO2`, `pO2`, `calculated_bicarbonate`, `so2`.
- **Neurological & Organ Scores (`gcs` & `prior_gcs`):** `gcs`, `gcs_motor`, `gcs_verbal`, `gcs_eyes`, `gcs_unable`, `sofa_24_hours`.
- **Ventilator Telemetry (`ventilator` & `prior_ventilator`):** `ppeak`, `set_peep1`, `total_peep`, `rr`, `set_rr1`, `total_rr`, `set_tv1`, `total_tv`, `set_fio21`, `set_ie_ratio1`, `set_pc1`, `_set_pc_draeger`, `_pinsp_draeger2`, `_pinsp_hamilton2`, `_pcv_level2`.
- **Active Interventions (`interventions` & `prior_interventions`):** Binary flags (`0` or `1`) for `invasive`, `noninvasive`, `highflow`, `vasopressor`, `crrt`.

---

## 12. Features

- Enterprise light-first medical UI (with optional dark theme toggle) and responsive mobile drawer navigation
- Real-time threshold alerting across forecasted HR, SpO2, MBP, SBP, Temperature, Glucose, and SOFA-24h
- Session-scoped multi-record patient switching without fabricated patient counts
- Interactive SVG Actual (`T-1h` → `T=0`) vs Predicted (`T+1h`) trajectory charts with target range shading
- Interactive 12-node LangGraph inspector showing state reads, writes, and live output slices
- Dual-timepoint structured clinical submission form alongside raw JSON request/response modes
- Complete preservation of backend AI logic, schemas, and machine-specific Draeger/Hamilton ventilator outputs

---

## 13. Repository Structure

```text
hierarchial-agentic-ai-system-for-ICU-monitoring/
├── api.py                        # FastAPI server exposing /api/analyze and /health
├── graph.py                      # 12-node LangGraph multi-agent workflow & BioMistral-7B setup
├── Requirements.txt              # Python backend dependencies
├── main.ipynb                    # Early LangGraph prototype notebook
├── main2.ipynb                   # Dual-snapshot (T-1h / T=0) workflow notebook
├── main3.ipynb                   # Reference test_state & clinical summary notebook
├── main4.ipynb                   # Guideline-annotated prototype + Chronos experiment
├── test.py                       # Repository test script
├── README.md                     # Project documentation
└── frontend/
    ├── index.html                # Application HTML shell
    ├── package.json              # Frontend dependencies & scripts (React 19 + Vite 7)
    ├── vite.config.js            # Vite configuration
    ├── eslint.config.js          # ESLint flat configuration
    └── src/
        ├── main.jsx              # React root mount + global design tokens
        ├── App.jsx               # Root App component
        ├── ICUDashboard.jsx      # Main stateful dashboard shell & routing
        ├── styles/
        │   └── tokens.css        # Light/dark clinical theme tokens & responsive grids
        ├── constants/
        │   ├── clinical.js       # Thresholds, vital metadata & 12-node LangGraph metadata
        │   └── samplePayloads.js # Reference test_state payload & offline preview sample
        ├── services/
        │   └── icuApi.js         # FastAPI /api/analyze & /health client
        ├── components/
        │   ├── Charts.jsx        # SVG TrendLineChart & ThresholdGaugeBar
        │   ├── ClinicalCards.jsx # MetricTile, SectionCard, DataRow, StatusBadge, AlarmBanner
        │   ├── Icons.jsx         # Inline SVG medical & navigation icons
        │   └── Layout.jsx        # Sidebar, top utility bar, record switcher & footer
        └── pages/
            ├── OverviewPage.jsx
            ├── MonitoringPage.jsx
            ├── AnalysisPage.jsx
            ├── WorkflowPage.jsx
            ├── ForecastingPage.jsx
            └── AboutPage.jsx
```

---

## 14. Installation Prerequisites

- **Python** 3.10+ (with `pip` and `venv`)
- **Node.js** 18+ (tested with Node v24.13.1 and npm 11.8.0)
- **Ollama** installed and running locally with the BioMistral model pulled:
  ```bash
  ollama pull hf.co/BioMistral/BioMistral-7B-GGUF:latest
  ```

---

## 15. Setup & Running Locally

### Backend Setup

From the repository root:

```bash
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r Requirements.txt
```

Ensure Ollama is running with `hf.co/BioMistral/BioMistral-7B-GGUF:latest` available, then start the FastAPI server:

```bash
uvicorn api:app --host 0.0.0.0 --port 8000 --reload
```

FastAPI interactive OpenAPI docs will be available at `http://localhost:8000/docs`.

### Frontend Setup

In a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open the Vite URL printed in your terminal (typically `http://localhost:5173`).

### Environment Variable Configuration

- **Frontend (`frontend/.env`, optional):**
  - `VITE_API_URL` — Base URL of the FastAPI backend (defaults to `http://localhost:8000` when unset). You can also edit the FastAPI Base URL directly in the **AI Clinical Analysis** page at runtime.
- **Backend:** `api.py` and `graph.py` do not require environment variables; `ChatOllama` connects to the local Ollama service using its default configuration.

---

## 16. API Integration Overview

### `GET /health`

Returns `{"status": "ok"}` when the FastAPI server is running.

### `POST /api/analyze`

Accepts an `ICURequest` JSON payload containing:
- `static` (`Dict[str, str]`, including `pbw_kg`)
- Current (`T=0`): `vitals`, `labs`, `gcs`, `ventilator`, `interventions`, optional `outcomes`
- Prior (`T-1h`): `prior_vitals`, `prior_labs`, `prior_gcs`, `prior_ventilator`, `prior_interventions`

Returns `ICUResponse`:
- `forecasted_vitals` (`ForecastedVitals`)
- `predicted_outcomes` (`PredictedOutcomes`)
- `clinical_summary` (`str`)
- `severity_scores` (`Dict[str, Any]`)
- `detected_syndromes` (`Dict[str, bool]`)
- `selected_protocols` (`Dict[str, Optional[str]]`)
- `recommended_interventions` (`Dict[str, int]`)
- `recommended_ventilator_changes` (`Dict[str, Any]`)
- `weaning_recommendation` (`Optional[Dict[str, int]]`)
- `escalation_decision` (`Dict[str, int]`)

---

## 17. Application Screenshots

> Run `npm run dev` in `frontend/` (or `npm run preview` after `npm run build`) to explore all six views: **Overview**, **Patient Monitoring**, **AI Clinical Analysis**, **Multi-Agent Workflow**, **Forecasting & Analytics**, and **About Project**.

---

## 18. Testing Instructions

### Frontend Validation

```bash
cd frontend
npm run lint
npm run build
```

### End-to-End API Smoke Check

1. Start Ollama and FastAPI (`uvicorn api:app --host 0.0.0.0 --port 8000`).
2. Verify health check:
   ```bash
   curl http://localhost:8000/health
   ```
3. In the **AI Clinical Analysis** page of the frontend, keep the preloaded reference test case (`main3.ipynb` fixture) or edit patient values and click **Run ICU AI Analysis** to verify end-to-end `POST /api/analyze` execution.

---

## 19. Limitations

- **Synchronous Graph Execution:** `POST /api/analyze` invokes `graph.invoke(state)` synchronously and returns all results together; per-node streaming progress is not exposed by the backend.
- **No Persistent Database:** Patient records and session histories are held in frontend browser state for the current session only.
- **Single-Interval Forecast:** `forecast_agent` predicts the next monitoring interval (`T+1h`) from two snapshots (`T-1h` and `T=0`) rather than multi-horizon continuous waveforms.
- **Local LLM Hardware Demands:** Running `BioMistral-7B-GGUF` via Ollama requires sufficient local RAM/VRAM and introduces inference latency per request.
- **No Automated Python/Frontend Unit Test Suite:** The repository currently validates the frontend via ESLint and Vite production builds rather than an automated Jest/Vitest or pytest suite.

---

## 20. Future Enhancements

- Server-Sent Events (SSE) or WebSocket streaming from LangGraph (`graph.astream_events`) for live per-agent progress telemetry
- Persistent patient database integration (e.g., PostgreSQL / FHIR store) for longitudinal multi-hour ICU time-series storage
- Automated frontend unit/integration test suite (Vitest + React Testing Library) and backend pytest contract tests
- Clinician authentication, role-based access control, and audit logging for clinical orders

---

## 21. Contributors

- **Ashish (`Ashish76543`)** — Repository Owner; LangGraph hierarchical multi-agent architecture (`graph.py`), FastAPI backend (`api.py`), BioMistral-7B integration, clinical rule engines, and initial prototype UI.
- **Praveen S (`Praveen95-cs`)** — Repository Collaborator; complete frontend UI/UX redesign (enterprise clinical dashboard, interactive 12-node workflow visualizer, SVG actual-vs-forecast trend charts, dual-timepoint clinical analysis form) and technical documentation (`README.md`).
