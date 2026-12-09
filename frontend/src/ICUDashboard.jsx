import { useCallback, useEffect, useState } from "react";
import { getSeverity, isAlarm } from "./constants/clinical";
import { OFFLINE_SAMPLE_RESPONSE } from "./constants/samplePayloads";
import {
  DEFAULT_API_BASE_URL,
  analyzePatientData,
  checkBackendHealth,
  getHealthEndpoint,
} from "./services/icuApi";
import { Layout } from "./components/Layout";
import { OverviewPage } from "./pages/OverviewPage";
import { MonitoringPage } from "./pages/MonitoringPage";
import { AnalysisPage } from "./pages/AnalysisPage";
import { WorkflowPage } from "./pages/WorkflowPage";
import { ForecastingPage } from "./pages/ForecastingPage";
import { AboutPage } from "./pages/AboutPage";

const VALID_PAGES = new Set([
  "overview",
  "monitoring",
  "analysis",
  "workflow",
  "forecasting",
  "about",
]);

function getInitialPage() {
  const hash = window.location.hash.replace(/^#/, "");
  return VALID_PAGES.has(hash) ? hash : "overview";
}

function buildRecordLabel(req, source, index) {
  const age = req?.static?.anchor_age;
  const gender = req?.static?.gender;
  const unit = req?.static?.first_careunit;
  if (unit || age) {
    return `${unit || "ICU"} · ${age || "?"}${gender || ""} (#${index})`;
  }
  return source === "offline"
    ? `Reference Preview (#${index})`
    : `Imported Response (#${index})`;
}

export default function ICUDashboard() {
  const [page, setPage] = useState(getInitialPage);
  const [theme, setTheme] = useState("light");
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);
  const [records, setRecords] = useState([]);
  const [activeRecordId, setActiveRecordId] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [healthState, setHealthState] = useState({
    status: "checking",
    checking: false,
    endpoint: getHealthEndpoint(DEFAULT_API_BASE_URL),
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (VALID_PAGES.has(hash)) setPage(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (nextPage) => {
    if (!VALID_PAGES.has(nextPage)) return;
    setPage(nextPage);
    if (window.location.hash !== `#${nextPage}`) {
      window.location.hash = nextPage;
    }
  };

  const refreshHealth = useCallback(async () => {
    const endpoint = getHealthEndpoint(apiBaseUrl);
    setHealthState((prev) => ({ ...prev, checking: true, endpoint }));
    const res = await checkBackendHealth(apiBaseUrl);
    setHealthState({
      status: res.ok ? "online" : "offline",
      checking: false,
      endpoint,
    });
  }, [apiBaseUrl]);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const activeRecord =
    records.find((r) => r.id === activeRecordId) || records[0] || null;

  const addRecord = (requestPayload, responsePayload, source) => {
    const nextIdx = records.length + 1;
    const id = `rec-${Date.now()}-${nextIdx}`;
    const newRec = {
      id,
      label: buildRecordLabel(requestPayload, source, nextIdx),
      source,
      timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
      request: requestPayload,
      response: responsePayload,
    };
    setRecords((prev) => [newRec, ...prev]);
    setActiveRecordId(id);
  };

  const handleRunAnalysis = async (payload) => {
    setAnalysisError("");
    setIsAnalyzing(true);
    try {
      const response = await analyzePatientData(payload, apiBaseUrl);
      addRecord(payload, response, "live");
      setHealthState((prev) => ({ ...prev, status: "online" }));
    } catch (err) {
      setAnalysisError(
        `Could not complete analysis via ${apiBaseUrl}: ${err.message}. Ensure FastAPI (uvicorn api:app --port 8000) and Ollama (BioMistral-7B) are running.`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImportResponseJson = (parsedResponse) => {
    setAnalysisError("");
    addRecord(null, parsedResponse, "imported");
    navigate("overview");
  };

  const handleLoadOfflinePreview = () => {
    setAnalysisError("");
    addRecord(null, OFFLINE_SAMPLE_RESPONSE, "offline");
  };

  const fv = activeRecord?.response?.forecasted_vitals || {};
  const alarms = activeRecord
    ? [
        { label: "HR", key: "heart_rate", val: fv.heart_rate, dec: 0, unit: "bpm" },
        { label: "SpO₂", key: "spO2", val: fv.spO2, dec: 1, unit: "%" },
        { label: "MBP", key: "mbp", val: fv.mbp, dec: 1, unit: "mmHg" },
        { label: "SBP", key: "sbp", val: fv.sbp, dec: 1, unit: "mmHg" },
        { label: "SOFA", key: "sofa_24_hours", val: fv.sofa_24_hours, dec: 1, unit: "" },
        { label: "Temp", key: "temperature", val: fv.temperature, dec: 1, unit: "°C" },
        { label: "Glucose", key: "glucose", val: fv.glucose, dec: 0, unit: "mg/dL" },
      ]
        .filter((a) => isAlarm(a.key, a.val))
        .map((a) => ({
          label: a.label,
          val: typeof a.val === "number" ? a.val.toFixed(a.dec) : "--",
          unit: a.unit,
          severity: getSeverity(a.key, a.val),
        }))
    : [];

  return (
    <Layout
      activePage={page}
      onNavigate={navigate}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
      healthState={healthState}
      onCheckHealth={refreshHealth}
      alarmCount={alarms.length}
      records={records}
      activeRecordId={activeRecord?.id || ""}
      onSelectRecord={setActiveRecordId}
      onOpenNewAnalysis={() => navigate("analysis")}
    >
      {page === "overview" && (
        <OverviewPage
          activeRecord={activeRecord}
          records={records}
          alarms={alarms}
          healthState={healthState}
          onSelectRecord={setActiveRecordId}
          onNavigate={navigate}
          onLoadOfflinePreview={handleLoadOfflinePreview}
        />
      )}
      {page === "monitoring" && (
        <MonitoringPage
          activeRecord={activeRecord}
          alarms={alarms}
          onNavigate={navigate}
          onLoadOfflinePreview={handleLoadOfflinePreview}
        />
      )}
      {page === "analysis" && (
        <AnalysisPage
          apiBaseUrl={apiBaseUrl}
          onChangeApiBaseUrl={setApiBaseUrl}
          activeRecord={activeRecord}
          isAnalyzing={isAnalyzing}
          analysisError={analysisError}
          onRunAnalysis={handleRunAnalysis}
          onImportResponseJson={handleImportResponseJson}
          onLoadOfflinePreview={handleLoadOfflinePreview}
        />
      )}
      {page === "workflow" && (
        <WorkflowPage activeRecord={activeRecord} isAnalyzing={isAnalyzing} />
      )}
      {page === "forecasting" && (
        <ForecastingPage
          activeRecord={activeRecord}
          onNavigate={navigate}
          onLoadOfflinePreview={handleLoadOfflinePreview}
        />
      )}
      {page === "about" && <AboutPage />}
    </Layout>
  );
}
