export const DEFAULT_API_BASE_URL = (
  import.meta.env?.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export function getAnalyzeEndpoint(baseUrl = DEFAULT_API_BASE_URL) {
  const clean = (baseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
  if (clean.endsWith("/api/analyze")) return clean;
  return `${clean}/api/analyze`;
}

export function getHealthEndpoint(baseUrl = DEFAULT_API_BASE_URL) {
  const clean = (baseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
  const root = clean.endsWith("/api/analyze")
    ? clean.slice(0, -"/api/analyze".length)
    : clean;
  return `${root}/health`;
}

/**
 * Calls FastAPI GET /health endpoint.
 */
export async function checkBackendHealth(baseUrl = DEFAULT_API_BASE_URL) {
  const url = getHealthEndpoint(baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { method: "GET", signal: controller.signal });
    if (!res.ok) {
      return { ok: false, status: res.status, detail: `HTTP ${res.status}` };
    }
    const body = await res.json();
    return { ok: body?.status === "ok", status: res.status, body };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      detail: err.name === "AbortError" ? "Health check timed out" : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Calls FastAPI POST /api/analyze preserving exact ICURequest -> ICUResponse schema.
 */
export async function analyzePatientData(payload, baseUrl = DEFAULT_API_BASE_URL) {
  const url = getAnalyzeEndpoint(baseUrl);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`API error ${res.status}: ${detail}`);
  }

  return res.json();
}
