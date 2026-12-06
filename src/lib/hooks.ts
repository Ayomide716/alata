"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { backend } from "./store";
import type { MenuData, Order } from "./types";

type Loadable<T> = { data: T | null; error: string | null; loading: boolean; reload: () => void };

function useLive<T>(load: () => Promise<T>, subscribe: (cb: () => void) => () => void, key: string): Loadable<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fns = useRef({ load, subscribe });
  useEffect(() => {
    fns.current = { load, subscribe };
  });

  const reload = useCallback(() => {
    fns.current
      .load()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
    return fns.current.subscribe(reload);
  }, [reload, key]);

  return { data, error, loading, reload };
}

export function useMenu() {
  return useLive<MenuData>(() => backend.getMenu(), (cb) => backend.onMenuChange(cb), "menu");
}

export function useOrders() {
  return useLive<Order[]>(() => backend.listOrders(), (cb) => backend.onOrdersChange(cb), "orders");
}

export function useOrder(code: string) {
  return useLive<Order | null>(() => backend.getOrder(code), (cb) => backend.onOrderChange(code, cb), code);
}

/** Current time, refreshed on an interval. Starts at 0 so server and client renders match. */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Plays a short two-note chime with the Web Audio API (no audio file needed). */
export function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {
    /* sound is optional */
  }
}
