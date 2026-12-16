import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";

export function usePolling(path, intervalMs = 2000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [clockOffset, setClockOffset] = useState(0);
  const waiting = useRef(false);

  const refresh = useCallback(async () => {
    if (waiting.current) return;
    waiting.current = true;
    try {
      const result = await api(path);
      if (result.serverNow) setClockOffset(new Date(result.serverNow).getTime() - Date.now());
      setData(result);
      setError(null);
    } catch (apiError) {
      setError(apiError);
    } finally {
      waiting.current = false;
    }
  }, [path]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, intervalMs);
    return () => clearInterval(timer);
  }, [refresh, intervalMs]);

  return { data, error, refresh, clockOffset };
}

export function useSecondsLeft(closesAt, clockOffset) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!closesAt) return undefined;
    const timer = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, [closesAt]);
  if (!closesAt) return 0;
  return Math.max(0, Math.ceil((new Date(closesAt).getTime() - (Date.now() + clockOffset)) / 1000));
}
