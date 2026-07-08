/**
 * BackendStatusBadge.jsx
 *
 * Displays a small pill indicating whether the Express backend is reachable.
 * Import and drop anywhere in your layout (e.g. Navbar or footer).
 *
 * Usage:
 *   import BackendStatusBadge from "../components/ui/BackendStatusBadge";
 *   <BackendStatusBadge />
 */

import { useBackendStatus } from "../../lib/useBackendStatus";

const styles = {
  checking: {
    background: "#f0f0f0",
    color: "#666",
    border: "1px solid #ccc",
  },
  connected: {
    background: "#e6faf0",
    color: "#1a7a44",
    border: "1px solid #7dd3a8",
  },
  disconnected: {
    background: "#fff0f0",
    color: "#b91c1c",
    border: "1px solid #fca5a5",
  },
};

const dots = {
  checking: "🔄",
  connected: "🟢",
  disconnected: "🔴",
};

const labels = {
  checking: "Checking backend…",
  connected: "Backend Connected",
  disconnected: "Backend Disconnected",
};

export default function BackendStatusBadge() {
  const { status, latencyMs } = useBackendStatus();

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 10px",
        borderRadius: "999px",
        fontSize: "0.78rem",
        fontWeight: 600,
        letterSpacing: "0.02em",
        ...styles[status],
      }}
    >
      {dots[status]} {labels[status]}
      {status === "connected" && latencyMs !== null && (
        <span style={{ fontWeight: 400, opacity: 0.7 }}>{latencyMs}ms</span>
      )}
    </span>
  );
}
