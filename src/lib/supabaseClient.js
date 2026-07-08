/**
 * supabaseClient.js
 *
 * Supabase is optional. If VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not
 * set the app falls back to Express JWT auth (see AuthPage.jsx and backendApi.js).
 */

// Try to import supabase — it may not be installed in all setups
let createClient;
try {
  ({ createClient } = await import("@supabase/supabase-js"));
} catch {
  createClient = null;
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== "https://your-project.supabase.co" &&
  supabaseUrl.startsWith("https://") &&
  createClient,
);

export const supabase =
  isSupabaseConfigured && createClient
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;

// ── Auth cache (used by Express JWT flow) ─────────────────────
const TOKEN_KEY   = "campusshield-token";
const USER_KEY    = "campusshield-user";
const AUTH_FLAG   = "campusshield-auth";
const USER_ID_KEY = "campusshield-user-id";
const USER_EMAIL  = "campusshield-user-email";
const USER_NAME   = "campusshield-user-name";

export function cacheAuthenticatedUser(user) {
  if (!user) return;
  localStorage.setItem(AUTH_FLAG, "true");
  if (user.id || user._id) localStorage.setItem(USER_ID_KEY, user.id || user._id);
  if (user.email) localStorage.setItem(USER_EMAIL, user.email);
  if (user.name) localStorage.setItem(USER_NAME, user.name);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearCachedAuth() {
  [AUTH_FLAG, USER_ID_KEY, USER_EMAIL, USER_NAME, TOKEN_KEY, USER_KEY].forEach((k) =>
    localStorage.removeItem(k),
  );
}

export function getCachedUserId() {
  return localStorage.getItem(USER_ID_KEY) || "";
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

/** Returns JWT token for authenticated requests */
export async function getAccessToken() {
  // Prefer Supabase token if configured
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.access_token) return data.session.access_token;
  }
  // Fall back to Express JWT stored in localStorage
  return localStorage.getItem(TOKEN_KEY) || null;
}

export async function refreshAccessToken() {
  if (supabase) {
    const { data } = await supabase.auth.refreshSession();
    if (data?.session?.access_token) return data.session.access_token;
  }
  return localStorage.getItem(TOKEN_KEY) || null;
}
