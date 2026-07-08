/**
 * api.js — Centralized Axios instance for the Express/Node backend
 *
 * Features:
 *   - Base URL from VITE_API_URL environment variable
 *   - Automatic JWT Bearer token injection
 *   - Request / response interceptors
 *   - Friendly error messages
 */

import axios from "axios";

// ── Base URL ────────────────────────────────────────────────
const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

// ── Axios instance ───────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: Number(import.meta.env.VITE_BACKEND_TIMEOUT_MS || 20000),
  headers: {
    "Content-Type": "application/json",
  },
});

// ── Request interceptor — attach JWT from localStorage ───────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("campusshield-token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response interceptor — normalise errors ───────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const message =
        (typeof data === "object" ? data?.message || data?.error : data) ||
        `Request failed with status ${status}`;

      if (status === 401) {
        // Token expired or invalid — clear stored credentials
        localStorage.removeItem("campusshield-token");
        localStorage.removeItem("campusshield-user");
      }

      return Promise.reject(new Error(message));
    }

    if (error.request) {
      // Network error — no response received
      return Promise.reject(
        new Error("Cannot reach the backend. Make sure the server is running on " + BASE_URL),
      );
    }

    return Promise.reject(error);
  },
);

// ── Auth helpers ─────────────────────────────────────────────
export const authApi = {
  /** Register a new user */
  register: (name, email, password) =>
    api.post("/api/auth/register", { name, email, password }),

  /** Login and receive a JWT */
  login: (email, password) =>
    api.post("/api/auth/login", { email, password }),

  /** Get current user profile (requires auth) */
  me: () => api.get("/api/auth/me"),
};

// ── Health check ─────────────────────────────────────────────
export const checkHealth = () => api.get("/api/health");

// ── Utility: save token + user after login/register ──────────
export function saveSession(token, user) {
  localStorage.setItem("campusshield-token", token);
  localStorage.setItem("campusshield-user", JSON.stringify(user));
}

/** Clear token + user (logout) */
export function clearSession() {
  localStorage.removeItem("campusshield-token");
  localStorage.removeItem("campusshield-user");
}

/** Read current user from localStorage */
export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("campusshield-user") || "null");
  } catch {
    return null;
  }
}

/** Read current token */
export function getStoredToken() {
  return localStorage.getItem("campusshield-token") || null;
}

export default api;
