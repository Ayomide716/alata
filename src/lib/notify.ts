"use client";

import { backend } from "./store";

/** Ask the server to send WhatsApp notifications. Never blocks the UI. */
export async function notify(event: "order.created" | "order.status_changed", code: string) {
  if (backend.mode === "demo") return;
  try {
    const token = await backend.accessToken();
    await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ event, code }),
    });
  } catch {
    /* notifications are best-effort */
  }
}
