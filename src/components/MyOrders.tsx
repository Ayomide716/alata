"use client";

import { ChevronRight, Receipt, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime, formatNaira } from "@/lib/format";
import { isActive, useMyOrders } from "@/lib/myOrders";
import { statusLabel } from "@/lib/status";
import { backend } from "@/lib/store";
import type { Order } from "@/lib/types";
import { PageBar } from "./PageBar";
import { Spinner } from "./ui";

export function MyOrders() {
  const orders = useMyOrders();
  const active = orders?.filter(isActive) ?? [];
  const past = orders?.filter((o) => !isActive(o)) ?? [];

  return (
    <>
      <PageBar />
      <main className="mx-auto max-w-2xl px-5 pt-10 pb-24 sm:px-8">
        <h1 className="font-display text-4xl font-bold tracking-tight text-palm-800 sm:text-5xl">My orders</h1>
        <p className="mt-2 text-ink-soft">Orders you&apos;ve placed on this phone. Tap one to see where it is.</p>

        {orders === null ? (
          <div className="grid place-items-center py-16 text-palm-700">
            <Spinner className="size-7" />
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-[1.75rem] border-2 border-dashed border-milk-300 p-10 text-center">
            <Receipt className="mx-auto size-10 text-palm-200" />
            <p className="font-display mt-3 text-xl font-bold text-palm-800">No orders on this phone yet</p>
            <p className="mt-1 text-ink-soft">Orders you place here will show up on this page.</p>
            <Link href="/#menu" className="btn mt-6 bg-palm-800 text-milk hover:bg-palm-700">
              Browse the menu
            </Link>
          </div>
        ) : (
          <>
            {active.length > 0 && <OrderList title="In progress" orders={active} live />}
            {past.length > 0 && <OrderList title="Earlier" orders={past} />}
          </>
        )}

        <FindOrder />
      </main>
    </>
  );
}

function OrderList({ title, orders, live = false }: { title: string; orders: Order[]; live?: boolean }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl font-bold text-palm-800">{title}</h2>
      <ul className="mt-3 divide-y divide-milk-300 overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-milk-300/70">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/order/${o.code}`} className="flex items-center gap-4 p-4 transition hover:bg-palm-50">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  {live && <span className="size-2 shrink-0 rounded-full bg-honey-500" aria-hidden />}
                  {statusLabel(o.status, o.order_type)}
                </p>
                <p className="tabular truncate text-sm text-ink-soft">
                  {o.code}, {formatDateTime(o.created_at)}
                </p>
                <p className="truncate text-sm text-ink-soft">{o.items.map((l) => `${l.quantity}× ${l.name}`).join(", ")}</p>
              </div>
              <span className="tabular shrink-0 font-display font-bold text-palm-800">{formatNaira(o.total)}</span>
              <ChevronRight className="size-5 shrink-0 text-ink-soft" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Look up an order by its code, e.g. one placed on another phone. */
function FindOrder() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function find(e: React.FormEvent) {
    e.preventDefault();
    let value = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!value) return setError("Enter your order code.");
    if (!value.startsWith("AMH-")) value = `AMH-${value.replace(/^AMH/, "")}`;
    setBusy(true);
    setError(null);
    const order = await backend.getOrder(value).catch(() => null);
    if (!order) {
      setError(`We can't find order ${value}. Check the code in your WhatsApp message.`);
      setBusy(false);
      return;
    }
    router.push(`/order/${order.code}`);
  }

  return (
    <section className="mt-10 rounded-[1.75rem] bg-palm-50 p-6 ring-1 ring-palm-100">
      <h2 className="font-display text-xl font-bold text-palm-800">Find an order</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Ordered on another phone? Enter the order code. It&apos;s in the WhatsApp message you sent us, like AMH-7KQ2.
      </p>
      <form onSubmit={find} className="mt-4 flex gap-2">
        <label htmlFor="order-code" className="sr-only">
          Order code
        </label>
        <input
          id="order-code"
          className="field tabular uppercase"
          placeholder="AMH-7KQ2"
          autoCapitalize="characters"
          autoComplete="off"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "order-code-error" : undefined}
        />
        <button type="submit" disabled={busy} className="btn shrink-0 bg-palm-800 text-milk hover:bg-palm-700">
          {busy ? <Spinner className="size-4" /> : <Search className="size-4" />}
          Find
        </button>
      </form>
      {error && (
        <p id="order-code-error" role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
