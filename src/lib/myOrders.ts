"use client";

import { useEffect, useState } from "react";
import { backend } from "./store";
import type { Order } from "./types";

/**
 * Orders this customer placed or opened on this device, so they can get back
 * to the tracking page later. Codes only; the order itself is always fetched fresh.
 */
const KEY = "amh.myorders";
const CHANGE = "amh:myorders-change";

export function getMyOrderCodes(): string[] {
  try {
    const codes = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(codes) ? codes.filter((c) => typeof c === "string") : [];
  } catch {
    return [];
  }
}

export function rememberOrder(code: string) {
  const codes = getMyOrderCodes();
  if (codes[0] === code) return;
  localStorage.setItem(KEY, JSON.stringify([code, ...codes.filter((c) => c !== code)].slice(0, 15)));
  window.dispatchEvent(new Event(CHANGE));
}

export function isActive(order: Order) {
  return order.status !== "completed" && order.status !== "cancelled";
}

/** The customer's saved orders, newest first, kept up to date. `null` while loading. */
export function useMyOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    const onStorage = (e: StorageEvent) => e.key === KEY && bump();
    window.addEventListener(CHANGE, bump);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CHANGE, bump);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const codes = getMyOrderCodes();
    const load = () =>
      Promise.all(codes.map((c) => backend.getOrder(c).catch(() => null))).then((list) => {
        if (alive) setOrders(list.filter((o): o is Order => Boolean(o)));
      });
    load();
    // Keep the most recent orders live; older ones are almost always finished.
    const unsubscribe = codes.slice(0, 3).map((c) => backend.onOrderChange(c, load));
    return () => {
      alive = false;
      unsubscribe.forEach((u) => u());
    };
  }, [version]);

  return orders;
}
