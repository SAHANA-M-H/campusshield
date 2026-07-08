/**
 * backendApi.js
 *
 * All API calls go to the Express backend (VITE_BACKEND_URL / port 5000).
 * Auth token is read from localStorage — set by AuthPage after login.
 */

const backendBaseUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");
const requestTimeoutMs = Number(import.meta.env.VITE_BACKEND_TIMEOUT_MS || 20000);

// ── Error class ───────────────────────────────────────────────
export class BackendApiError extends Error {
  constructor(message, status, payload = null) {
    super(message);
    this.name = "BackendApiError";
    this.status = status;
    this.payload = payload;
  }
}

function extractErrorMessage(payload, fallback) {
  if (typeof payload === "string") return payload;
  if (payload && typeof payload === "object") {
    if (typeof payload.message === "string") return payload.message;
    if (typeof payload.detail === "string") return payload.detail;
    if (payload.detail && typeof payload.detail.message === "string") return payload.detail.message;
    if (typeof payload.error === "string") return payload.error;
  }
  return fallback;
}

function buildHeaders(initHeaders, token) {
  const headers = new Headers(initHeaders || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

async function parsePayload(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// ── Read JWT from localStorage (set after login) ─────────────
function getStoredToken() {
  return localStorage.getItem("campusshield-token") || null;
}

async function doFetch(path, init, token) {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    return await fetch(`${backendBaseUrl}${path}`, {
      ...init,
      headers: buildHeaders(init.headers, token),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new BackendApiError("Request timed out — backend may be down", 0);
    }
    throw new BackendApiError("Cannot reach backend at " + backendBaseUrl, 0);
  } finally {
    clearTimeout(timeoutHandle);
  }
}

async function fetchWithAuth(path, init = {}) {
  const token = getStoredToken();
  if (!token) {
    throw new BackendApiError("Not authenticated. Please log in.", 401);
  }

  let response;
  try {
    response = await doFetch(path, init, token);
  } catch (error) {
    if (error instanceof BackendApiError) throw error;
    throw new BackendApiError("Backend connectivity issue", 0);
  }

  const payload = await parsePayload(response);

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("campusshield-token");
      throw new BackendApiError("Session expired. Please log in again.", 401, payload);
    }
    const defaultMessage = `Request failed (${response.status})`;
    throw new BackendApiError(extractErrorMessage(payload, defaultMessage), response.status, payload);
  }

  return payload;
}

async function fetchWithoutAuth(path, init = {}) {
  try {
    const response = await doFetch(path, init, null);
    const payload = await parsePayload(response);
    if (!response.ok) {
      throw new BackendApiError(
        extractErrorMessage(payload, `Request failed (${response.status})`),
        response.status,
        payload,
      );
    }
    return payload;
  } catch (error) {
    if (error instanceof BackendApiError) throw error;
    throw new BackendApiError("Backend connectivity issue", 0);
  }
}

// ── Public API ────────────────────────────────────────────────

export async function analyzeText(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) throw new BackendApiError("Text is required", 422);

  return fetchWithAuth("/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: trimmed }),
  });
}

export async function analyzeFile(file) {
  if (!file) throw new BackendApiError("File is required", 422);

  const form = new FormData();
  form.append("file", file);

  return fetchWithAuth("/ocr/extract", {
    method: "POST",
    body: form,
  });
}

export function getBackendBaseUrl() {
  return backendBaseUrl;
}

export async function checkBackendHealth() {
  const start = Date.now();
  const payload = await fetchWithoutAuth("/api/health", { method: "GET" });
  return { payload, latencyMs: Date.now() - start };
}

export async function fetchScanHistory(limit = 100) {
  const safeLimit = Math.max(1, Math.min(500, Math.round(Number.isFinite(limit) ? limit : 100)));
  return fetchWithAuth(`/api/history?limit=${safeLimit}`, { method: "GET" });
}
