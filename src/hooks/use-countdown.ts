import { useCallback, useEffect, useRef, useState } from 'react';

export type CountdownStatus = 'idle' | 'running' | 'paused' | 'done';

/**
 * Wall-clock based countdown, so it stays accurate even if the JS thread is briefly busy.
 * Returns the remaining time in milliseconds plus simple controls.
 */
export function useCountdown(durationMs: number) {
  const [status, setStatus] = useState<CountdownStatus>('idle');
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const endAtRef = useRef(0);

  // A new duration resets the timer (adjusting state during render, as React recommends,
  // rather than in an effect).
  const [trackedDuration, setTrackedDuration] = useState(durationMs);
  if (trackedDuration !== durationMs) {
    setTrackedDuration(durationMs);
    setStatus('idle');
    setRemainingMs(durationMs);
  }

  useEffect(() => {
    if (status !== 'running') return;
    const id = setInterval(() => {
      const left = Math.max(0, endAtRef.current - Date.now());
      setRemainingMs(left);
      if (left === 0) setStatus('done');
    }, 250);
    return () => clearInterval(id);
  }, [status]);

  const start = useCallback(() => {
    const from = status === 'paused' ? remainingMs : durationMs;
    endAtRef.current = Date.now() + from;
    setRemainingMs(from);
    setStatus('running');
  }, [status, remainingMs, durationMs]);

  const pause = useCallback(() => {
    setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    setStatus('paused');
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setRemainingMs(durationMs);
  }, [durationMs]);

  return { status, remainingMs, start, pause, reset };
}
