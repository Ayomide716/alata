"use client";

import {
  Bell,
  BellOff,
  Bike,
  MapPin,
  MessageSquareText,
  Phone,
  Search,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { restaurant } from "@/config/restaurant";
import { formatNaira, formatTime, minutesAgo } from "@/lib/format";
import { playChime, useNow, useOrders } from "@/lib/hooks";
import { notify } from "@/lib/notify";
import {
  customerUpdateMessage,
  nextAction,
  staffStatusLabel,
} from "@/lib/status";
import { backend } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { customerWaLink } from "@/lib/whatsapp";
import { Spinner, WhatsAppIcon } from "../ui";

type Filter = "active" | "completed" | "cancelled" | "all";
const ACTIVE: OrderStatus[] = ["pending", "confirmed", "preparing", "ready"];
const TYPE_ICON = {
  dine_in: UtensilsCrossed,
  pickup: Store,
  delivery: Bike,
} as const;

export function OrdersBoard() {
  const { data: orders, loading, error } = useOrders();
  const now = useNow(30000);
  const [filter, setFilter] = useState<Filter>("active");
  const [query, setQuery] = useState("");
  const [alerts, setAlerts] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAlerts(
      typeof Notification !== "undefined" &&
        Notification.permission === "granted",
    );
  }, []);

  // Detect orders that arrived since the page opened: chime, highlight and notify.
  useEffect(() => {
    if (!orders) return;
    if (!seen.current) {
      seen.current = new Set(orders.map((o) => o.id));
      return;
    }
    const arrived = orders.filter((o) => !seen.current!.has(o.id));
    if (!arrived.length) return;
    arrived.forEach((o) => seen.current!.add(o.id));
    playChime();

    setFresh((prev) => new Set([...prev, ...arrived.map((o) => o.id)]));
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      arrived.forEach(
        (o) =>
          new Notification(`New order ${o.code}`, {
            body: `${o.customer_name}, ${restaurant.orderTypes[o.order_type].label}, ${formatNaira(o.total)}`,
            tag: o.id,
          }),
      );
    }
  }, [orders]);

  const pendingCount =
    orders?.filter((o) => o.status === "pending").length ?? 0;
  useEffect(() => {
    document.title = pendingCount ? `(${pendingCount}) New orders` : "Orders";
  }, [pendingCount]);

  const visible = useMemo(() => {
    if (!orders) return [];
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    // A search looks through every order, whatever tab is open.
    const list = q
      ? orders.filter(
          (o) =>
            o.code.toLowerCase().includes(q) ||
            o.customer_name.toLowerCase().includes(q) ||
            (digits.length >= 3 &&
              o.customer_phone.replace(/\D/g, "").includes(digits)),
        )
      : orders.filter((o) =>
          filter === "all"
            ? true
            : filter === "active"
              ? ACTIVE.includes(o.status)
              : o.status === filter,
        );
    // Active board: oldest first so the kitchen works in order; history: newest first.
    return filter === "active" && !q
      ? [...list].sort(
          (a, b) =>
            ACTIVE.indexOf(a.status) - ACTIVE.indexOf(b.status) ||
            a.created_at.localeCompare(b.created_at),
        )
      : list;
  }, [orders, filter, query]);

  const stats = useMemo(() => {
    const today = new Date(now || 0).toDateString();
    const todays = (orders ?? []).filter(
      (o) =>
        new Date(o.created_at).toDateString() === today &&
        o.status !== "cancelled",
    );
    return {
      pending: pendingCount,
      inProgress: (orders ?? []).filter((o) =>
        ["confirmed", "preparing", "ready"].includes(o.status),
      ).length,
      todayCount: todays.length,
      todaySales: todays.reduce((s, o) => s + o.total, 0),
    };
  }, [orders, now, pendingCount]);

  async function enableAlerts() {
    if (typeof Notification === "undefined") return;
    const result = await Notification.requestPermission();
    setAlerts(result === "granted");
    playChime();
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-palm-800">
            Orders
          </h1>
          <p className="mt-1 text-ink-soft">
            New orders appear here instantly, with a chime.
          </p>
        </div>
        <button
          type="button"
          onClick={enableAlerts}
          disabled={alerts}
          className={`btn px-4 py-2.5 text-sm ${alerts ? "bg-palm-50 text-palm-700 !opacity-100" : "bg-honey-500 text-palm-950 hover:bg-honey-400"}`}
        >
          {alerts ? (
            <Bell className="size-4" />
          ) : (
            <BellOff className="size-4" />
          )}
          {alerts ? "Alerts are on" : "Turn on order alerts"}
        </button>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Waiting to confirm"
          value={String(stats.pending)}
          highlight={stats.pending > 0}
        />
        <Stat
          label="In the kitchen or ready"
          value={String(stats.inProgress)}
        />
        <Stat label="Orders today" value={String(stats.todayCount)} />
        <Stat label="Sales today" value={formatNaira(stats.todaySales)} />
      </dl>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="no-scrollbar flex gap-2 overflow-x-auto"
          role="tablist"
          aria-label="Filter orders"
        >
          {(
            [
              ["active", "Active"],
              ["completed", "Completed"],
              ["cancelled", "Cancelled"],
              ["all", "All orders"],
            ] as [Filter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                filter === key
                  ? "bg-palm-800 text-milk"
                  : "bg-white text-ink-soft ring-1 ring-milk-300 hover:text-palm-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-72">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Code, name or phone"
            className="field rounded-full py-2.5 pl-10"
          />
        </label>
      </div>

      {loading && (
        <div className="grid place-items-center py-24 text-palm-700">
          <Spinner className="size-8" />
        </div>
      )}
      {error && (
        <p className="mt-6 rounded-2xl bg-danger/10 p-4 text-danger">
          Orders didn&apos;t load: {error}
        </p>
      )}

      {!loading && visible.length === 0 && (
        <div className="mt-6 rounded-[1.75rem] border-2 border-dashed border-milk-300 p-12 text-center">
          <p className="font-display text-xl font-bold text-palm-800">
            {query.trim()
              ? `No orders match “${query.trim()}”`
              : filter === "active"
                ? "No open orders right now"
                : "Nothing here yet"}
          </p>
          <p className="mt-1 text-ink-soft">
            {filter === "active"
              ? "Keep this page open. New orders will chime in as they arrive."
              : "Orders will show here as they move along."}
          </p>
        </div>
      )}

      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((o) => (
          <li key={o.id}>
            <OrderCard
              order={o}
              now={now}
              fresh={fresh.has(o.id)}
              onSeen={() =>
                setFresh((prev) => {
                  const next = new Set(prev);
                  next.delete(o.id);
                  return next;
                })
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-4 ${highlight ? "bg-honey-500 text-palm-950" : "bg-white ring-1 ring-milk-300/70"}`}
    >
      <dt
        className={`text-sm ${highlight ? "text-palm-900" : "text-ink-soft"}`}
      >
        {label}
      </dt>
      <dd className="tabular font-display mt-1 text-2xl font-bold">{value}</dd>
    </div>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-honey-500 text-palm-950",
  confirmed: "bg-palm-100 text-palm-800",
  preparing: "bg-palm-700 text-milk",
  ready: "bg-palm-900 text-honey-400",
  completed: "bg-milk-200 text-ink-soft",
  cancelled: "bg-danger/10 text-danger",
};

function OrderCard({
  order,
  now,
  fresh,
  onSeen,
}: {
  order: Order;
  now: number;
  fresh: boolean;
  onSeen: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<OrderStatus | null>(null);
  const action = nextAction(order.status, order.order_type);
  const TypeIcon = TYPE_ICON[order.order_type];

  async function move(to: OrderStatus) {
    setBusy(true);
    onSeen();
    try {
      await backend.updateOrder(order.id, { status: to });
      setLastUpdate(to);
      void notify("order.status_changed", order.code);
    } finally {
      setBusy(false);
    }
  }

  const message = customerUpdateMessage(
    lastUpdate ?? order.status,
    order.order_type,
    order.code,
    order.customer_name,
  );

  return (
    <article
      className={`flex h-full flex-col rounded-[1.5rem] bg-white p-5 ring-1 transition ${
        fresh
          ? "animate-rise ring-2 ring-honey-500 shadow-lift"
          : order.status === "pending"
            ? "ring-honey-400/60"
            : "ring-milk-300/70"
      } ${order.status === "completed" || order.status === "cancelled" ? "opacity-80" : ""}`}
      onMouseEnter={fresh ? onSeen : undefined}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="tabular font-display text-xl font-bold text-ink">
            {order.code}
          </p>
          <p className="tabular text-sm text-ink-soft">
            {formatTime(order.created_at)}
            {now > 0 && ACTIVE.includes(order.status)
              ? `, ${minutesAgo(order.created_at, now)}`
              : ""}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[order.status]}`}
        >
          {fresh ? "Just in" : staffStatusLabel(order.status)}
        </span>
      </header>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-palm-50 px-3 py-1 font-semibold text-palm-800">
          <TypeIcon className="size-3.5" />
          {restaurant.orderTypes[order.order_type].label}
          {order.table_number ? `, table ${order.table_number}` : ""}
        </span>
        <button
          type="button"
          onClick={() =>
            backend.updateOrder(order.id, {
              payment_status:
                order.payment_status === "paid" ? "unpaid" : "paid",
            })
          }
          className={`rounded-full px-3 py-1 font-semibold transition ${
            order.payment_status === "paid"
              ? "bg-palm-700 text-milk"
              : "bg-milk-200 text-ink-soft hover:bg-milk-300"
          }`}
          title="Tap to change payment status"
        >
          {order.payment_status === "paid"
            ? "Paid"
            : order.payment_method === "transfer"
              ? "Awaiting transfer"
              : "Pay on collection"}
        </button>
      </div>

      <ul className="tabular mt-4 space-y-1.5 border-t border-milk-300 pt-4 text-sm">
        {order.items.map((l) => (
          <li key={l.item_id} className="flex justify-between gap-3">
            <span>
              <span className="font-bold">{l.quantity}×</span> {l.name}
            </span>
            <span className="shrink-0 text-ink-soft">
              {formatNaira(l.unit_price * l.quantity)}
            </span>
          </li>
        ))}
        {order.delivery_fee > 0 && (
          <li className="flex justify-between text-ink-soft">
            <span>Delivery</span>
            <span>{formatNaira(order.delivery_fee)}</span>
          </li>
        )}
        <li className="flex justify-between pt-1 font-bold">
          <span>Total</span>
          <span>{formatNaira(order.total)}</span>
        </li>
      </ul>

      {order.notes && (
        <p className="mt-3 flex gap-2 rounded-xl bg-honey-100 p-3 text-sm text-palm-900">
          <MessageSquareText className="mt-0.5 size-4 shrink-0" />
          {order.notes}
        </p>
      )}

      <div className="mt-4 space-y-1 text-sm">
        <p className="font-semibold">{order.customer_name}</p>
        {order.delivery_address && (
          <p className="flex gap-1.5 text-ink-soft">
            <MapPin className="mt-0.5 size-3.5 shrink-0" />
            {order.delivery_address}
          </p>
        )}
      </div>

      <div className="mt-auto pt-5">
        {action && (
          <button
            type="button"
            disabled={busy}
            onClick={() => move(action.to)}
            className={`btn w-full py-3 ${
              order.status === "pending"
                ? "bg-honey-500 text-palm-950 hover:bg-honey-400"
                : "bg-palm-800 text-milk hover:bg-palm-700"
            }`}
          >
            {busy ? <Spinner /> : action.label}
          </button>
        )}
        <div className="mt-2 flex gap-2">
          <a
            href={customerWaLink(order, message)}
            target="_blank"
            rel="noreferrer"
            className="btn flex-1 bg-[#1f9d55]/10 px-3 py-2.5 text-sm text-[#17864a] hover:bg-[#1f9d55]/20"
            title={message}
          >
            <WhatsAppIcon className="size-4" />{" "}
            {lastUpdate ? "Send update" : "Message"}
          </a>
          <a
            href={`tel:${order.customer_phone}`}
            className="btn bg-milk-200 px-3.5 py-2.5 text-sm text-ink hover:bg-milk-300"
            aria-label={`Call ${order.customer_name}`}
          >
            <Phone className="size-4" />
          </a>
          {ACTIVE.includes(order.status) && (
            <button
              type="button"
              onClick={() =>
                confirm(`Cancel order ${order.code}?`) && move("cancelled")
              }
              className="btn bg-milk-200 px-3.5 py-2.5 text-sm text-danger hover:bg-danger/10"
              aria-label={`Cancel order ${order.code}`}
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
