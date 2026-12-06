import { createClient } from "@supabase/supabase-js";
import { restaurant } from "@/config/restaurant";
import { formatNaira, toInternationalPhone } from "@/lib/format";
import { customerUpdateMessage } from "@/lib/status";
import type { Order } from "@/lib/types";
import { orderMessage } from "@/lib/whatsapp";

/**
 * POST /api/notify  { event: "order.created" | "order.status_changed", code }
 *
 * Sends WhatsApp notifications without any extra automation service:
 *   - order.created         → staff numbers in WHATSAPP_STAFF_NUMBERS
 *   - order.status_changed  → the customer (staff sign-in required)
 *
 * Delivery channels (use either or both):
 *   1. WhatsApp Cloud API directly  — WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID
 *   2. Any webhook (n8n, Make, Zapier, Pipedream) — NOTIFY_WEBHOOK_URL
 *
 * The message is always built here from the stored order, so this endpoint
 * cannot be used to send arbitrary text.
 */

type Event = "order.created" | "order.status_changed";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function sendWhatsAppText(to: string, body: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return { channel: "whatsapp", skipped: "not configured" };
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body, preview_url: false } }),
  });
  return { channel: "whatsapp", to, ok: res.ok, status: res.status };
}

async function sendWebhook(payload: unknown) {
  const url = process.env.NOTIFY_WEBHOOK_URL;
  if (!url) return { channel: "webhook", skipped: "not configured" };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { channel: "webhook", ok: res.ok, status: res.status };
}

export async function POST(req: Request) {
  if (!SUPABASE_URL || !SUPABASE_ANON) {
    return Response.json({ sent: false, reason: "Demo mode: notifications are shown in the dashboard only." });
  }

  let body: { event?: Event; code?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send JSON with event and code." }, { status: 400 });
  }
  const { event, code } = body;
  if (!code || (event !== "order.created" && event !== "order.status_changed")) {
    return Response.json({ error: "Send event and code." }, { status: 400 });
  }

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    auth: { persistSession: false },
  });

  if (event === "order.status_changed") {
    const { data } = token ? await supabase.auth.getUser(token) : { data: { user: null } };
    if (!data.user) return Response.json({ error: "Staff sign-in required." }, { status: 401 });
  }

  const { data: order } = await supabase.rpc("get_order", { p_code: code });
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  const o = order as Order;

  const results: unknown[] = [];

  if (event === "order.created") {
    // Only alert once, for fresh orders, so the endpoint can't be used to spam staff.
    const ageMs = Date.now() - new Date(o.created_at).getTime();
    if (o.status !== "pending" || ageMs > 5 * 60 * 1000) {
      return Response.json({ sent: false, reason: "Order is not new." });
    }
    const text = `${orderMessage(o)}\n\nOpen the dashboard to confirm. Total ${formatNaira(o.total)}.`;
    const staff = (process.env.WHATSAPP_STAFF_NUMBERS ?? restaurant.whatsappNumber)
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean);
    for (const to of staff) results.push(await sendWhatsAppText(to, text));
    results.push(await sendWebhook({ event, order: o, message: text }));
  } else {
    const text = customerUpdateMessage(o.status, o.order_type, o.code, o.customer_name);
    results.push(await sendWhatsAppText(toInternationalPhone(o.customer_phone), text));
    results.push(await sendWebhook({ event, order: o, message: text }));
  }

  return Response.json({ sent: true, results });
}
