"use client";

import { Banknote, Bike, Building2, ShoppingBag, Store, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cloneElement, useEffect, useState } from "react";
import { restaurant } from "@/config/restaurant";
import { useCart } from "@/lib/cart";
import { formatNaira, isValidNigerianPhone } from "@/lib/format";
import { useMenu, useNow } from "@/lib/hooks";
import { openStatus } from "@/lib/hours";
import { rememberOrder } from "@/lib/myOrders";
import { notify } from "@/lib/notify";
import { backend } from "@/lib/store";
import type { MenuItem, OrderType, PaymentMethod } from "@/lib/types";
import { PageBar } from "./PageBar";
import { FoodImage, Spinner, Stepper } from "./ui";

const TYPE_ICONS = { dine_in: UtensilsCrossed, pickup: Store, delivery: Bike } as const;
const PROFILE_KEY = "amh.customer.v1";

export function Checkout() {
  const cart = useCart();
  const router = useRouter();
  const { data } = useMenu();
  const now = useNow(60000);
  const hours = now ? openStatus(now) : null;

  const [orderType, setOrderType] = useState<OrderType>("pickup");
  const [payment, setPayment] = useState<PaymentMethod>("transfer");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [table, setTable] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Prefill from a table QR code and from the customer's last order.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const savedTable = sessionStorage.getItem("amh.table");
    if (savedTable) {
      setTable(savedTable);
      setOrderType("dine_in");
    }
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null");
      if (p) {
        setName(p.name ?? "");
        setPhone(p.phone ?? "");
        setAddress(p.address ?? "");
      }
    } catch {
      /* ignore */
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const lines = cart.lines
    .map((l) => ({ ...l, item: data?.items.find((i) => i.id === l.item_id) }))
    .filter((l): l is typeof l & { item: MenuItem } => Boolean(l.item));
  const subtotal = lines.reduce((s, l) => s + l.item.price * l.quantity, 0);
  const deliveryFee = orderType === "delivery" ? restaurant.deliveryFee : 0;
  const total = subtotal + deliveryFee;

  function validate() {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Enter your name so we can call it out.";
    if (!isValidNigerianPhone(phone)) e.phone = "Enter a Nigerian phone number, like 0803 123 4567.";
    if (orderType === "dine_in" && !table.trim()) e.table = "Enter your table number. It's on the QR card on your table.";
    if (orderType === "delivery" && address.trim().length < 8) e.address = "Enter a full delivery address with a landmark.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function placeOrder(ev: React.FormEvent) {
    ev.preventDefault();
    setSubmitError(null);
    if (!validate()) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const order = await backend.placeOrder({
        customer_name: name,
        customer_phone: phone,
        order_type: orderType,
        table_number: table,
        delivery_address: address,
        notes,
        payment_method: payment,
        items: lines.map((l) => ({ item_id: l.item_id, quantity: l.quantity })),
      });
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, phone, address }));
      rememberOrder(order.code);
      void notify("order.created", order.code);
      cart.clear();
      router.push(`/order/${order.code}?placed=1`);
    } catch (e) {
      setSubmitError((e as Error).message);
      setSubmitting(false);
    }
  }

  if (cart.ready && data && lines.length === 0 && !submitting) {
    return (
      <>
        <PageBar />
        <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
          <ShoppingBag className="size-12 text-palm-200" />
          <h1 className="font-display mt-4 text-3xl font-bold text-palm-800">Your order is empty</h1>
          <p className="mt-2 text-ink-soft">Pick a few meals from the menu, then come back here to place your order.</p>
          <Link href="/#menu" className="btn mt-8 bg-palm-800 text-milk hover:bg-palm-700">
            Browse the menu
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <PageBar />
      <main className="mx-auto max-w-5xl px-5 pt-10 pb-24 sm:px-8">
        <h1 className="font-display text-4xl font-bold tracking-tight text-palm-800 sm:text-5xl">Checkout</h1>
        {hours && !hours.open && (
          <p className="mt-4 animate-rise rounded-2xl bg-honey-100 px-4 py-3 text-sm text-palm-900">
            <strong>We&apos;re closed right now.</strong> {hours.label.replace("Closed, opens", "We open")}. You can still place your
            order and we&apos;ll confirm it as soon as we open.
          </p>
        )}

        <form onSubmit={placeOrder} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
          <div className="space-y-6">
            <Panel title="How would you like it?">
              <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Order type">
                {(Object.keys(restaurant.orderTypes) as OrderType[]).map((t) => {
                  const Icon = TYPE_ICONS[t];
                  const active = orderType === t;
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      key={t}
                      onClick={() => setOrderType(t)}
                      className={`flex items-center gap-4 rounded-2xl p-4 text-left transition sm:block ${
                        active ? "bg-palm-800 text-milk" : "bg-milk-200/60 text-ink ring-1 ring-milk-300 hover:ring-palm-600"
                      }`}
                    >
                      <Icon className={`size-5 shrink-0 ${active ? "text-honey-400" : "text-palm-700"}`} />
                      <span className="block">
                        <span className="block font-semibold sm:mt-3">{restaurant.orderTypes[t].label}</span>
                        <span className={`block text-sm ${active ? "text-palm-100" : "text-ink-soft"}`}>
                          {t === "delivery" ? `${restaurant.orderTypes[t].hint}, ${formatNaira(restaurant.deliveryFee)}` : restaurant.orderTypes[t].hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {orderType === "dine_in" && (
                <Field label="Table number" error={errors.table} className="mt-5 max-w-40">
                  <input className="field tabular" inputMode="numeric" value={table} onChange={(e) => setTable(e.target.value)} />
                </Field>
              )}
              {orderType === "delivery" && (
                <Field label="Delivery address" hint="Street, area and a nearby landmark" error={errors.address} className="mt-5">
                  <textarea className="field min-h-24" value={address} onChange={(e) => setAddress(e.target.value)} />
                </Field>
              )}
            </Panel>

            <Panel title="Your details">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" error={errors.name}>
                  <input className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Phone number" hint="We'll send order updates here on WhatsApp" error={errors.phone}>
                  <input
                    className="field tabular"
                    type="tel"
                    autoComplete="tel"
                    placeholder="0803 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Note for the kitchen" hint="Optional, e.g. no onions, extra pepper" className="mt-5">
                <input className="field" value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            </Panel>

            <Panel title="Payment">
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                <PayOption
                  active={payment === "transfer"}
                  onClick={() => setPayment("transfer")}
                  icon={<Building2 className="size-5" />}
                  title="Bank transfer"
                  body="You'll see our account details after you place the order."
                />
                <PayOption
                  active={payment === "cash"}
                  onClick={() => setPayment("cash")}
                  icon={<Banknote className="size-5" />}
                  title={orderType === "delivery" ? "Pay on delivery" : "Pay at the counter"}
                  body={orderType === "delivery" ? "Cash or transfer to the rider." : "Cash, card or transfer when you collect."}
                />
              </div>
            </Panel>
          </div>

          <aside className="rounded-[1.75rem] bg-white p-6 shadow-lift ring-1 ring-milk-300/60 lg:sticky lg:top-6">
            <h2 className="font-display text-xl font-bold text-palm-800">Order summary</h2>
            <ul className="mt-4 space-y-4">
              {lines.map(({ item, quantity }) => (
                <li key={item.id} className="flex items-center gap-3">
                  <FoodImage src={item.image_url} alt="" className="size-12 shrink-0 rounded-xl" sizes="48px" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="tabular text-sm text-ink-soft">{formatNaira(item.price * quantity)}</p>
                  </div>
                  <Stepper size="sm" tone="light" value={quantity} onChange={(v) => cart.setQuantity(item.id, v)} label={item.name} />
                </li>
              ))}
            </ul>
            <dl className="tabular mt-6 space-y-2 border-t border-milk-300 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd>{formatNaira(subtotal)}</dd>
              </div>
              {orderType === "delivery" && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Delivery</dt>
                  <dd>{formatNaira(deliveryFee)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-2">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-2xl font-bold text-palm-800">{formatNaira(total)}</dd>
              </div>
            </dl>
            {submitError && (
              <p role="alert" className="mt-4 rounded-xl bg-danger/10 p-3 text-sm text-danger">
                {submitError}
              </p>
            )}
            <button type="submit" disabled={submitting || !lines.length} className="btn mt-5 w-full bg-honey-500 py-4 text-palm-950 hover:bg-honey-400">
              {submitting ? (
                <>
                  <Spinner /> Placing your order
                </>
              ) : (
                `Place order, ${formatNaira(total)}`
              )}
            </button>
            <p className="mt-3 text-center text-xs text-ink-soft">Next, you can send the order to us on WhatsApp and track it live.</p>
          </aside>
        </form>
      </main>
    </>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[1.75rem] bg-white p-6 ring-1 ring-milk-300/60 sm:p-7">
      <h2 className="font-display mb-5 text-xl font-bold text-palm-800">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  error,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactElement<React.InputHTMLAttributes<HTMLInputElement>>;
}) {
  const id = label.toLowerCase().replace(/\W+/g, "-");
  const child = cloneElement(children, {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-err` : hint ? `${id}-hint` : undefined,
  });
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {child}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function PayOption({
  active,
  onClick,
  icon,
  title,
  body,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex gap-3 rounded-2xl p-4 text-left transition ${
        active ? "bg-palm-50 ring-2 ring-palm-700" : "ring-1 ring-milk-300 hover:ring-palm-600"
      }`}
    >
      <span className={`mt-0.5 ${active ? "text-palm-700" : "text-ink-soft"}`}>{icon}</span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-ink-soft">{body}</span>
      </span>
    </button>
  );
}
