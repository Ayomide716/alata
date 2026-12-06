"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { restaurant } from "@/config/restaurant";
import { formatNaira } from "@/lib/format";
import { useNow } from "@/lib/hooks";
import { backend } from "@/lib/store";
import type { Order, OrderType } from "@/lib/types";
import { Spinner } from "../ui";

const DAY = 86400000;

function startOfDay(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function compact(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  return n.toLocaleString("en-NG");
}

function hourLabel(h: number) {
  return `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
}

export function Insights() {
  const now = useNow(60000);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = now ? startOfDay(now) : 0;

  useEffect(() => {
    if (!today) return;
    const since = new Date(today - 13 * DAY).toISOString();
    let alive = true;
    const load = () =>
      backend
        .ordersSince(since)
        .then((o) => alive && setOrders(o))
        .catch((e: Error) => alive && setError(e.message));
    load();
    const off = backend.onOrdersChange(load);
    return () => {
      alive = false;
      off();
    };
  }, [today]);

  const stats = useMemo(() => {
    if (!orders || !today) return null;
    const valid = orders.filter((o) => o.status !== "cancelled");
    const thisWeek = valid.filter((o) => Date.parse(o.created_at) >= today - 6 * DAY);
    const lastWeek = valid.filter((o) => {
      const t = Date.parse(o.created_at);
      return t >= today - 13 * DAY && t < today - 6 * DAY;
    });
    const sum = (list: Order[]) => list.reduce((s, o) => s + o.total, 0);

    const days = Array.from({ length: 7 }, (_, i) => {
      const start = today - (6 - i) * DAY;
      const list = thisWeek.filter((o) => {
        const t = Date.parse(o.created_at);
        return t >= start && t < start + DAY;
      });
      return {
        start,
        isToday: i === 6,
        label: i === 6 ? "Today" : new Date(start).toLocaleDateString("en-NG", { weekday: "short" }),
        fullLabel: new Date(start).toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "short" }),
        sales: sum(list),
        count: list.length,
      };
    });

    const dishes = new Map<string, { name: string; qty: number; revenue: number }>();
    thisWeek.forEach((o) =>
      o.items.forEach((l) => {
        const d = dishes.get(l.item_id) ?? { name: l.name, qty: 0, revenue: 0 };
        d.qty += l.quantity;
        d.revenue += l.quantity * l.unit_price;
        dishes.set(l.item_id, d);
      }),
    );
    const best = [...dishes.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

    const types = (Object.keys(restaurant.orderTypes) as OrderType[]).map((t) => ({
      type: t,
      label: restaurant.orderTypes[t].label,
      count: thisWeek.filter((o) => o.order_type === t).length,
    }));

    const hours = new Array(24).fill(0);
    thisWeek.forEach((o) => hours[new Date(o.created_at).getHours()]++);
    const busiest = hours.indexOf(Math.max(...hours));

    const sales = sum(thisWeek);
    const prevSales = sum(lastWeek);
    return {
      days,
      best,
      types,
      busiest: thisWeek.length ? busiest : null,
      sales,
      count: thisWeek.length,
      average: thisWeek.length ? Math.round(sales / thisWeek.length) : 0,
      salesDelta: prevSales ? (sales - prevSales) / prevSales : null,
      countDelta: lastWeek.length ? (thisWeek.length - lastWeek.length) / lastWeek.length : null,
      avgDelta: lastWeek.length && thisWeek.length ? (sales / thisWeek.length) / (prevSales / lastWeek.length) - 1 : null,
    };
  }, [orders, today]);

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight text-palm-800">Insights</h1>
      <p className="mt-1 text-ink-soft">How the last 7 days went, compared with the 7 days before.</p>

      {error && <p className="mt-6 rounded-2xl bg-danger/10 p-4 text-danger">Insights didn&apos;t load: {error}</p>}
      {!stats && !error && (
        <div className="grid place-items-center py-24 text-palm-700">
          <Spinner className="size-8" />
        </div>
      )}

      {stats && (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Sales, last 7 days" value={formatNaira(stats.sales)} delta={stats.salesDelta} />
            <Tile label="Orders" value={stats.count.toLocaleString("en-NG")} delta={stats.countDelta} />
            <Tile label="Average order" value={formatNaira(stats.average)} delta={stats.avgDelta} />
            <Tile
              label="Busiest hour"
              value={stats.busiest === null ? "None yet" : `${hourLabel(stats.busiest)} to ${hourLabel(stats.busiest + 1)}`}
            />
          </dl>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Card title="Sales by day" subtitle="Cancelled orders are left out.">
              <DailyChart days={stats.days} />
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer font-semibold text-palm-700">Show the numbers</summary>
                <table className="tabular mt-3 w-full text-left">
                  <thead className="text-ink-soft">
                    <tr>
                      <th className="py-1.5 font-medium">Day</th>
                      <th className="py-1.5 text-right font-medium">Orders</th>
                      <th className="py-1.5 text-right font-medium">Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-milk-300">
                    {stats.days.map((d) => (
                      <tr key={d.start}>
                        <td className="py-1.5">{d.fullLabel}</td>
                        <td className="py-1.5 text-right">{d.count}</td>
                        <td className="py-1.5 text-right">{formatNaira(d.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </Card>

            <Card title="Best sellers" subtitle="Plates sold in the last 7 days.">
              {stats.best.length === 0 ? (
                <p className="py-8 text-center text-ink-soft">No sales yet this week.</p>
              ) : (
                <BarList rows={stats.best.map((d) => ({ label: d.name, value: d.qty, detail: `${formatNaira(d.revenue)} in sales` }))} />
              )}
            </Card>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card title="How people order" subtitle="Share of orders in the last 7 days.">
              <BarList
                percent
                rows={stats.types.map((t) => ({ label: t.label, value: t.count, detail: `${t.count} orders` }))}
              />
            </Card>
            <Card title="Worth knowing" subtitle="Read from this week's orders.">
              <ul className="space-y-3 text-[0.95rem]">
                {stats.best[0] && (
                  <li>
                    <strong>{stats.best[0].name}</strong> is the dish to keep stocked: {stats.best[0].qty} plates this week.
                  </li>
                )}
                {stats.busiest !== null && (
                  <li>
                    Most orders come in around <strong>{hourLabel(stats.busiest)}</strong>. Have extra hands in the kitchen then.
                  </li>
                )}
                {(() => {
                  const delivery = stats.types.find((t) => t.type === "delivery");
                  return delivery && stats.count ? (
                    <li>
                      <strong>{Math.round((delivery.count / stats.count) * 100)}%</strong> of orders are deliveries, worth{" "}
                      {formatNaira(delivery.count * restaurant.deliveryFee)} in delivery fees.
                    </li>
                  ) : null;
                })()}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function Tile({ label, value, delta }: { label: string; value: string; delta?: number | null }) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="animate-rise rounded-2xl bg-white p-4 ring-1 ring-milk-300">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="tabular font-display mt-1 text-2xl font-bold text-palm-800">{value}</dd>
      {delta !== undefined && delta !== null && (
        <dd className={`mt-1 flex items-center gap-1 text-sm font-semibold ${up ? "text-emerald-700" : "text-danger"}`}>
          {up ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
          {up ? "+" : "−"}
          {Math.abs(Math.round(delta * 100))}% <span className="font-normal text-ink-soft">vs last week</span>
        </dd>
      )}
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="animate-rise rounded-[1.5rem] bg-white p-5 ring-1 ring-milk-300 sm:p-6">
      <h2 className="font-display text-xl font-bold text-palm-800">{title}</h2>
      <p className="mb-5 text-sm text-ink-soft">{subtitle}</p>
      {children}
    </section>
  );
}

type Day = { start: number; isToday: boolean; label: string; fullLabel: string; sales: number; count: number };

function niceMax(v: number) {
  if (v <= 0) return 10000;
  const step = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / step / 2) * step * 2;
}

function DailyChart({ days }: { days: Day[] }) {
  const max = niceMax(Math.max(...days.map((d) => d.sales)));
  const ticks = [0, max / 2, max];
  const top = days.reduce((a, b) => (b.sales > a.sales ? b : a));

  return (
    <div className="flex gap-3">
      {/* Y axis */}
      <div className="tabular relative h-48 w-10 shrink-0 text-right text-xs text-ink-soft">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0" style={{ bottom: `${(t / max) * 100}%`, transform: "translateY(50%)" }}>
            {compact(t)}
          </span>
        ))}
      </div>
      <div className="flex-1">
        <div className="relative h-48">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-milk-300" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <ul className="absolute inset-0 flex">
            {days.map((d, i) => {
              const labelled = d.isToday || d === top;
              return (
                <li key={d.start} className="group relative flex flex-1 justify-center">
                  <button
                    type="button"
                    className="absolute inset-0 z-10 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-honey-500"
                    aria-label={`${d.fullLabel}: ${formatNaira(d.sales)} from ${d.count} orders`}
                  />
                  <div className="absolute inset-0 rounded-lg bg-palm-50 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100" />
                  <div
                    className={`absolute bottom-0 w-6 origin-bottom rounded-t-[4px] ${d.isToday ? "bg-honey-500" : "bg-palm-600"}`}
                    style={{
                      height: `${(d.sales / max) * 100}%`,
                      animation: `grow-up 0.7s cubic-bezier(0.22,1,0.36,1) ${i * 0.06}s both`,
                    }}
                  >
                    {labelled && d.sales > 0 && (
                      <span className="tabular absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold whitespace-nowrap text-ink">
                        {compact(d.sales)}
                      </span>
                    )}
                  </div>
                  {/* Tooltip */}
                  <div className="pointer-events-none absolute bottom-full z-20 mb-2 hidden w-max rounded-xl bg-palm-900 px-3 py-2 text-xs text-milk shadow-float group-hover:block group-focus-within:block">
                    <p className="font-semibold">{d.fullLabel}</p>
                    <p className="tabular">
                      {formatNaira(d.sales)}, {d.count} orders
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <ul className="mt-2 flex text-xs text-ink-soft">
          {days.map((d) => (
            <li key={d.start} className={`flex-1 text-center ${d.isToday ? "font-semibold text-ink" : ""}`}>
              {d.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function BarList({ rows, percent }: { rows: { label: string; value: number; detail: string }[]; percent?: boolean }) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => {
        const share = r.value / (percent ? total : max);
        return (
          <li key={r.label} title={r.detail}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium">{r.label}</span>
              <span className="tabular shrink-0 font-semibold">{percent ? `${Math.round((r.value / total) * 100)}%` : r.value}</span>
            </div>
            <div className="h-2 rounded-full bg-palm-50">
              <div
                className="h-full origin-left rounded-full bg-palm-600"
                style={{ width: `${share * 100}%`, animation: `grow-right 0.7s cubic-bezier(0.22,1,0.36,1) ${i * 0.06}s both` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
