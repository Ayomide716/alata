"use client";

import { Check, Copy, Phone } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { restaurant } from "@/config/restaurant";
import { formatNaira, formatTime } from "@/lib/format";
import { playChime, useOrder } from "@/lib/hooks";
import { rememberOrder } from "@/lib/myOrders";
import { STATUS_FLOW, statusLabel } from "@/lib/status";
import type { Order } from "@/lib/types";
import { restaurantWaLink, waLink } from "@/lib/whatsapp";
import { PageBar } from "./PageBar";
import { Spinner, WhatsAppIcon } from "./ui";

export function OrderTracker() {
  const { code } = useParams<{ code: string }>();
  const { data: order, loading, error } = useOrder(decodeURIComponent(code));
  const [justPlaced, setJustPlaced] = useState(false);
  const [trackUrl, setTrackUrl] = useState<string>();
  const lastStatus = useRef<string | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setJustPlaced(new URLSearchParams(window.location.search).has("placed"));
    setTrackUrl(`${window.location.origin}/order/${code}`);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [code]);

  // Remember this order on this device so the customer can find it again
  // from "My orders" or the menu, even if they arrived from a WhatsApp link.
  useEffect(() => {
    if (order) rememberOrder(order.code);
  }, [order?.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Chime when staff move the order along.
  useEffect(() => {
    if (!order) return;
    if (lastStatus.current && lastStatus.current !== order.status) {
      playChime();
       
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 2400);
      lastStatus.current = order.status;
      return () => clearTimeout(t);
    }
    lastStatus.current = order.status;
  }, [order]);

  if (loading) {
    return (
      <>
        <PageBar />
        <div className="grid place-items-center py-32 text-palm-700">
          <Spinner className="size-8" />
        </div>
      </>
    );
  }

  if (!order || error) {
    return (
      <>
        <PageBar />
        <main className="mx-auto max-w-md px-6 py-24 text-center">
          <h1 className="font-display text-3xl font-bold text-palm-800">We can&apos;t find order {code}</h1>
          <p className="mt-3 text-ink-soft">Check the code in your WhatsApp message, or call us on {restaurant.phoneDisplay}.</p>
          <Link href="/#menu" className="btn mt-8 bg-palm-800 text-milk">
            Back to the menu
          </Link>
        </main>
      </>
    );
  }

  const cancelled = order.status === "cancelled";
  const stepIndex = STATUS_FLOW.indexOf(order.status);

  return (
    <>
      <PageBar />
      <main className="mx-auto max-w-5xl px-5 pt-10 pb-24 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
          <div className="space-y-6">
            <section
              className={`overflow-hidden rounded-[1.75rem] bg-palm-800 p-7 text-milk transition sm:p-9 ${flash ? "ring-4 ring-honey-400" : ""}`}
              aria-live="polite"
            >
              <div className="flex items-start justify-between gap-6">
                <div>
                  <p className="text-palm-200">
                    {justPlaced ? "Thank you, your order is in." : `Order placed at ${formatTime(order.created_at)}`}
                  </p>
                  <h1 key={order.status} className="font-display mt-2 animate-rise text-4xl font-extrabold tracking-tight sm:text-5xl">
                    {statusLabel(order.status, order.order_type)}
                  </h1>
                  <p className="tabular mt-3 text-lg text-palm-100">
                    Order <span className="font-bold text-honey-400">{order.code}</span>
                    {order.table_number ? `, table ${order.table_number}` : ""}
                  </p>
                </div>
                {justPlaced && !cancelled && <PlacedBadge />}
              </div>

              {!cancelled && (
                <ol className="mt-8 grid grid-cols-5 gap-1.5" aria-label="Order progress">
                  {STATUS_FLOW.map((s, i) => (
                    <li key={s} className="min-w-0">
                      <div className="relative h-1.5 overflow-hidden rounded-full bg-white/15">
                        {i <= stepIndex && (
                          <span
                            className="absolute inset-0 origin-left rounded-full bg-honey-400"
                            style={{ animation: `story-fill 0.7s cubic-bezier(0.22,1,0.36,1) ${0.15 + i * 0.12}s both` }}
                          />
                        )}
                        {i === stepIndex && order.status !== "completed" && (
                          <span className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                        )}
                      </div>
                      <span className={`mt-2 block truncate text-xs ${i <= stepIndex ? "text-milk" : "text-palm-200/70"}`}>
                        {s === "pending" ? "Received" : statusLabel(s, order.order_type).replace("On its way to your table", "Ready")}
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              {order.status === "pending" && (
                <p className="mt-6 text-sm text-palm-200">
                  Usually ready in {restaurant.prepMinutes.min}–{restaurant.prepMinutes.max} minutes once confirmed. This page updates by itself.
                </p>
              )}
            </section>

            {!cancelled && order.status !== "completed" && (
              <section className="rounded-[1.75rem] bg-white p-6 ring-1 ring-milk-300/60 sm:p-7">
                <h2 className="font-display text-xl font-bold text-palm-800">Send your order on WhatsApp</h2>
                <p className="mt-1 text-ink-soft">
                  We&apos;ve received it here. Sending it on WhatsApp too lets the kitchen message you directly about your order.
                </p>
                <a
                  href={restaurantWaLink(order, trackUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn mt-5 bg-[#1f9d55] text-white hover:bg-[#17864a]"
                >
                  <WhatsAppIcon /> Send order on WhatsApp
                </a>
              </section>
            )}

            {order.payment_method === "transfer" && !cancelled && <BankDetails order={order} />}
          </div>

          <aside className="rounded-[1.75rem] bg-white p-6 shadow-lift ring-1 ring-milk-300/60 lg:sticky lg:top-6">
            <h2 className="font-display text-xl font-bold text-palm-800">Your order</h2>
            <ul className="tabular mt-4 space-y-2.5 text-sm">
              {order.items.map((l) => (
                <li key={l.item_id} className="flex justify-between gap-4">
                  <span>
                    <span className="font-semibold">{l.quantity}×</span> {l.name}
                  </span>
                  <span className="shrink-0">{formatNaira(l.unit_price * l.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="tabular mt-5 space-y-2 border-t border-milk-300 pt-4 text-sm">
              {order.delivery_fee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Delivery</dt>
                  <dd>{formatNaira(order.delivery_fee)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-2xl font-bold text-palm-800">{formatNaira(order.total)}</dd>
              </div>
            </dl>
            <dl className="mt-5 space-y-3 border-t border-milk-300 pt-4 text-sm">
              <Row label="Name" value={order.customer_name} />
              <Row label="Order type" value={restaurant.orderTypes[order.order_type].label} />
              {order.delivery_address && <Row label="Deliver to" value={order.delivery_address} />}
              <Row
                label="Payment"
                value={`${order.payment_method === "transfer" ? "Bank transfer" : "Pay on collection"}, ${
                  order.payment_status === "paid" ? "paid" : "not yet paid"
                }`}
              />
              {order.notes && <Row label="Note" value={order.notes} />}
            </dl>
            <a href={`tel:${restaurant.phoneDisplay.replace(/\s/g, "")}`} className="btn mt-6 w-full bg-milk-200 text-palm-800 hover:bg-milk-300">
              <Phone className="size-4" /> Call the restaurant
            </a>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link href="/" className="btn px-3 text-sm text-palm-700 hover:bg-palm-50">
                Order more
              </Link>
              <Link href="/orders" className="btn px-3 text-sm text-palm-700 hover:bg-palm-50">
                My orders
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}

/** A check mark that draws itself, with honey drops bursting outwards. Shown once, after ordering. */
function PlacedBadge() {
  const drops = Array.from({ length: 14 }, (_, i) => ({
    r: `${i * (360 / 14)}deg`,
    d: `${-(44 + (i % 3) * 14)}px`,
    delay: `${0.3 + (i % 4) * 0.04}s`,
    tone: ["bg-honey-400", "bg-milk", "bg-honey-500"][i % 3],
    size: i % 2 ? "size-2" : "size-2.5",
  }));
  return (
    <div className="relative size-16 shrink-0 sm:size-20" aria-hidden>
      {drops.map((p, i) => (
        <span
          key={i}
          className={`absolute top-1/2 left-1/2 rounded-full ${p.tone} ${p.size}`}
          style={
            {
              "--r": p.r,
              "--d": p.d,
              animation: `burst 0.9s cubic-bezier(0.22,1,0.36,1) ${p.delay} both`,
            } as React.CSSProperties
          }
        />
      ))}
      <svg viewBox="0 0 64 64" className="relative size-full">
        <circle cx="32" cy="32" r="30" className="animate-pop fill-honey-500" />
        <path
          d="M20 33l8 8 16-17"
          fill="none"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-palm-900"
          style={{ strokeDasharray: 40, strokeDashoffset: 40, animation: "draw 0.45s ease-out 0.35s forwards" }}
        />
      </svg>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6rem_1fr] gap-2">
      <dt className="text-ink-soft">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function BankDetails({ order }: { order: Order }) {
  const { bank } = restaurant;
  if (order.payment_status === "paid") {
    return (
      <section className="flex items-center gap-4 rounded-[1.75rem] bg-palm-50 p-6 ring-1 ring-palm-200">
        <span className="grid size-10 place-items-center rounded-full bg-palm-700 text-milk">
          <Check className="size-5" />
        </span>
        <p>
          <span className="block font-semibold text-palm-800">Payment received</span>
          <span className="text-sm text-ink-soft">Thank you. {formatNaira(order.total)} has been confirmed by the restaurant.</span>
        </p>
      </section>
    );
  }
  return (
    <section className="rounded-[1.75rem] bg-honey-100/70 p-6 ring-1 ring-honey-400/40 sm:p-7">
      <h2 className="font-display text-xl font-bold text-palm-800">Pay by bank transfer</h2>
      <p className="mt-1 text-ink-soft">
        Transfer <strong className="tabular text-ink">{formatNaira(order.total)}</strong> and use <strong className="text-ink">{order.code}</strong> as the
        narration.
      </p>
      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <CopyField label="Account number" value={bank.accountNumber} mono />
        <CopyField label="Bank" value={bank.bankName} />
        <CopyField label="Account name" value={bank.accountName} />
      </dl>
      <a
        href={waLink(restaurant.whatsappNumber, `Hello, I've paid ${formatNaira(order.total)} for order ${order.code}. Here is my receipt:`)}
        target="_blank"
        rel="noreferrer"
        className="btn mt-5 bg-white text-palm-800 ring-1 ring-milk-300 hover:bg-milk-200"
      >
        <WhatsAppIcon /> Send payment receipt
      </a>
    </section>
  );
}

function CopyField({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl bg-white p-4">
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className="mt-1 flex items-center justify-between gap-2">
        <span className={`font-semibold ${mono ? "tabular text-lg tracking-wide" : ""}`}>{value}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="grid size-8 shrink-0 place-items-center rounded-full text-palm-700 hover:bg-palm-50"
          aria-label={copied ? `${label} copied` : `Copy ${label}`}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </dd>
    </div>
  );
}
