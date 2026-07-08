/**
 * useBackendStatus.js
 *
 * Pings the Express backend health endpoint on mount.
 * Returns: { status: "connected" | "disconnected" | "checking", latencyMs }
 */

import { useEffect, useState } from "react";
import { checkHealth } from "./api";

export function useBackendStatus() {
  const [status, setStatus] = useState("checking");
  const [latencyMs, setLatencyMs] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function ping() {
      const start = Date.now();
      try {
        await checkHealth();
        if (!cancelled) {
          setStatus("connected");
          setLatencyMs(Date.now() - start);
        }
      } catch {
        if (!cancelled) {
          setStatus("disconnected");
          setLatencyMs(null);
        }
      }
    }

    ping();
    // Re-check every 30 seconds
    const interval = setInterval(ping, 30_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return { status, latencyMs };
}
