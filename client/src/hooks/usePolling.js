// Like useApi, but asks the server again every "intervalMs" (2 s for the live quiz).
// We use polling instead of WebSockets: simple, works everywhere, enough for a quiz.
// A new request is not sent while the previous one is still waiting.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";

export function usePolling(path, intervalMs = 2000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  // How far the phone's clock is from the server's clock (in ms).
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
    return () => clearInterval(timer); // stop asking when we leave the page
  }, [refresh, intervalMs]);

  return { data, error, refresh, clockOffset };
}

// Seconds left until "closesAt", using the SERVER's time (the phone's clock may be wrong).
// Re-renders 4 times a second so the countdown moves.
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
