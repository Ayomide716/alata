"use client";

import {
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { restaurant } from "@/config/restaurant";
import { useCart } from "@/lib/cart";
import { formatNaira } from "@/lib/format";
import { useMenu } from "@/lib/hooks";
import { isActive, useMyOrders } from "@/lib/myOrders";
import { statusLabel } from "@/lib/status";
import type { Category, MenuItem } from "@/lib/types";
import { waLink } from "@/lib/whatsapp";
import { CartDrawer } from "./CartDrawer";
import { FoodImage, Stepper, WhatsAppIcon, Wordmark } from "./ui";

export function MenuPage() {
  const { data, error, loading } = useMenu();
  const cart = useCart();

  // Table QR codes link to /?table=4 — remember the table for checkout.
  useEffect(() => {
    const table = new URLSearchParams(window.location.search).get("table");
    if (table) sessionStorage.setItem("amh.table", table.slice(0, 10));
  }, []);

  const sections = useMemo(() => {
    if (!data) return [];
    return [...data.categories]
      .sort((a, b) => a.sort - b.sort)
      .map((c) => ({
        category: c,
        items: data.items
          .filter((i) => i.category_id === c.id)
          .sort((a, b) => a.sort - b.sort),
      }))
      .filter((s) => s.items.length);
  }, [data]);

  return (
    <>
      <ActiveOrders />
      <Hero
        featured={
          data?.items.filter((i) => i.featured && i.image_url).slice(0, 3) ?? []
        }
      />

      <main id="menu" className="relative pb-36">
        {sections.length > 0 && (
          <CategoryNav categories={sections.map((s) => s.category)} />
        )}

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {loading && <MenuSkeleton />}
          {error && (
            <p className="mt-10 rounded-2xl bg-white p-6 text-ink-soft shadow-lift">
              The menu didn&apos;t load: {error}. Check your connection and
              refresh the page.
            </p>
          )}
          {sections.map(({ category, items }) => (
            <section
              key={category.id}
              id={`cat-${category.id}`}
              className="pt-12"
              aria-labelledby={`h-${category.id}`}
            >
              <header className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2
                  id={`h-${category.id}`}
                  className="font-display text-3xl font-bold tracking-tight text-palm-800 sm:text-4xl"
                >
                  {category.name}
                </h2>
                {category.description && (
                  <p className="text-ink-soft">{category.description}</p>
                )}
              </header>
              <ul className="grid gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
                {items.map((item) => (
                  <li key={item.id}>
                    <MenuCard item={item} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <SiteFooter />
      </main>

      {cart.ready && cart.count > 0 && <CartBar items={data?.items ?? []} />}
      <CartDrawer items={data?.items ?? []} />
    </>
  );
}

function Hero({ featured }: { featured: MenuItem[] }) {
  const cart = useCart();
  return (
    <header className="relative bg-palm-800 text-milk">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Wordmark light />
        <div className="flex items-center gap-2">
          <Link
            href="/orders"
            className="btn bg-white/10 px-4 py-2.5 text-milk hover:bg-white/15"
            aria-label="My orders"
          >
            <ReceiptText className="size-5" />
            <span className="hidden sm:inline">My orders</span>
          </Link>
          <button
            type="button"
            onClick={() => cart.setOpen(true)}
            className="btn relative bg-white/10 px-4 py-2.5 text-milk hover:bg-white/15"
            aria-label={`Your order, ${cart.count} items`}
          >
            <ShoppingBag className="size-5" />
            <span className="hidden sm:inline">Your order</span>
            {cart.count > 0 && (
              <span className="tabular grid min-w-6 place-items-center rounded-full bg-honey-500 px-1.5 text-xs font-bold text-palm-950">
                {cart.count}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-8 pb-24 sm:px-8 md:grid-cols-[1.15fr_1fr] md:items-center md:pt-14 md:pb-32">
        <div className="animate-rise">
          <p className="flex items-center gap-2 text-palm-200">
            <MapPin className="size-4" /> {restaurant.city}, Oyo State
          </p>
          <h1 className="font-display mt-4 text-[clamp(3.2rem,11vw,6.5rem)] leading-[0.88] font-extrabold tracking-[-0.035em]">
            Milk &amp;
            <br />
            Honey
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-palm-100">
            {restaurant.tagline} Order from your table, for pickup or for
            delivery.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#menu"
              className="btn bg-honey-500 text-palm-950 hover:bg-honey-400"
            >
              See the menu
            </a>
            <a
              href={waLink(
                restaurant.whatsappNumber,
                "Hello Alata Milk & Honey, I have a question about the menu.",
              )}
              target="_blank"
              rel="noreferrer"
              className="btn text-milk ring-1 ring-white/25 hover:bg-white/10"
            >
              <WhatsAppIcon /> Chat with us
            </a>
          </div>
          <p className="mt-8 flex items-start gap-2 text-sm text-palm-200">
            <Clock className="mt-0.5 size-4 shrink-0" />
            <span>
              {restaurant.hours.map((h) => (
                <span key={h} className="block">
                  {h}
                </span>
              ))}
            </span>
          </p>
        </div>

        {featured.length >= 3 && (
          <div className="relative hidden h-[26rem] md:block" aria-hidden>
            <div className="absolute top-0 right-6 h-72 w-60 overflow-hidden rounded-t-full rounded-b-[2rem] ring-8 ring-palm-700/60">
              <FoodImage
                src={featured[0].image_url}
                alt=""
                priority
                sizes="240px"
                className="size-full"
              />
            </div>
            <div className="absolute bottom-0 left-4 h-56 w-48 overflow-hidden rounded-t-full rounded-b-[2rem] ring-8 ring-palm-700/60">
              <FoodImage
                src={featured[1].image_url}
                alt=""
                sizes="192px"
                className="size-full"
              />
            </div>
            <div className="absolute right-0 bottom-6 size-36 overflow-hidden rounded-full ring-8 ring-palm-700/60">
              <FoodImage
                src={featured[2].image_url}
                alt=""
                sizes="144px"
                className="size-full"
              />
            </div>
          </div>
        )}
      </div>

      <HoneyDrip />
    </header>
  );
}

/** The one bold moment: honey running off the bottom of the hero into the milk. */
const DRIPS: [x: number, length: number, width: number][] = [
  [70, 26, 20],
  [205, 50, 24],
  [372, 20, 16],
  [520, 62, 26],
  [700, 30, 20],
  [868, 44, 22],
  [1030, 18, 16],
  [1180, 56, 24],
  [1352, 28, 18],
];

function dripPath() {
  const band = 16;
  let d = `M0 0H1440V${band}`;
  for (const [x, len, w] of [...DRIPS].sort((a, b) => b[0] - a[0])) {
    const r = w / 2;
    const bottom = band + len - r;
    d += `L${x + w + 10} ${band}Q${x + w} ${band} ${x + w} ${band + 10}V${bottom}A${r} ${r} 0 0 1 ${x} ${bottom}V${band + 10}Q${x} ${band} ${x - 10} ${band}`;
  }
  return `${d}L0 ${band}Z`;
}

function HoneyDrip() {
  return (
    <svg
      className="absolute inset-x-0 -bottom-px h-14 w-full sm:h-[4.5rem]"
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden
    >
      <rect y="12" width="1440" height="68" className="fill-milk" />
      <path d={dripPath()} className="origin-top animate-drip fill-honey-500" />
    </svg>
  );
}

/** Orders still in progress on this device, so customers can get back to tracking. */
function ActiveOrders() {
  const orders = useMyOrders();
  const active = orders?.filter(isActive) ?? [];
  if (!active.length) return null;
  const latest = active[0];
  return (
    <div className="bg-palm-950 text-milk">
      <Link
        href={active.length > 1 ? "/orders" : `/order/${latest.code}`}
        className="mx-auto flex max-w-6xl animate-rise items-center gap-3 px-5 py-3 transition hover:text-honey-400 sm:px-8"
      >
        <span className="relative flex size-2.5 shrink-0" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-honey-400 opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-honey-400" />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">
          <span className="font-semibold">{statusLabel(latest.status, latest.order_type)}</span>
          <span className="tabular hidden text-palm-200 min-[420px]:inline">
            {active.length > 1
              ? `, and ${active.length - 1} more open order${active.length > 2 ? "s" : ""}`
              : `, order ${latest.code}`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-honey-400">
          {active.length > 1 ? "See orders" : "Track order"} <ChevronRight className="size-4" />
        </span>
      </Link>
    </div>
  );
}

function CategoryNav({ categories }: { categories: Category[] }) {
  const [active, setActive] = useState(categories[0]?.id);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("cat-", ""));
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    categories.forEach((c) => {
      const el = document.getElementById(`cat-${c.id}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [categories]);

  useEffect(() => {
    // Scroll only the tab strip sideways. scrollIntoView would also move the page
    // vertically and fight the customer's own scrolling.
    const strip = navRef.current;
    const tab = strip?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!strip || !tab) return;
    const left = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  return (
    <nav
      className="sticky top-0 z-30 border-b border-milk-300/70 bg-milk/90 backdrop-blur-md"
      aria-label="Menu categories"
    >
      <div
        ref={navRef}
        className="no-scrollbar relative mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 py-3 sm:px-8"
      >
        {categories.map((c) => (
          <a
            key={c.id}
            href={`#cat-${c.id}`}
            data-cat={c.id}
            aria-current={active === c.id ? "true" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              active === c.id
                ? "bg-palm-800 text-milk"
                : "text-ink-soft hover:bg-palm-50 hover:text-palm-800"
            }`}
          >
            {c.name}
          </a>
        ))}
      </div>
    </nav>
  );
}

function MenuCard({ item }: { item: MenuItem }) {
  const cart = useCart();
  const qty = cart.quantityOf(item.id);
  const soldOut = !item.available;

  return (
    <article
      className={`group flex h-full gap-4 rounded-[var(--radius-card)] bg-white p-3 ring-1 ring-milk-300/70 transition md:flex-col md:gap-0 md:p-0 ${
        qty > 0 ? "ring-2 ring-palm-600/50" : ""
      }`}
    >
      <div className="relative order-2 shrink-0 md:order-1">
        {item.featured && !soldOut && (
          <span className="absolute top-2 left-2 z-10 rounded-full bg-honey-500 px-2 py-0.5 text-[0.68rem] font-bold text-palm-950 md:top-3 md:left-3 md:px-2.5 md:text-xs">
            Favourite
          </span>
        )}
        <FoodImage
          src={item.image_url}
          alt={item.name}
          className={`size-28 rounded-2xl md:aspect-[4/3] md:size-auto md:w-full md:rounded-b-none md:rounded-t-[var(--radius-card)] ${
            soldOut ? "opacity-50 grayscale" : ""
          }`}
          sizes="(min-width: 1024px) 360px, (min-width: 768px) 45vw, 112px"
        />
      </div>
      <div className="order-1 flex min-w-0 flex-1 flex-col md:order-2 md:p-5">
        <h3 className="font-display text-lg leading-snug font-bold text-ink">
          {item.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-soft md:line-clamp-3">
          {item.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <span className="tabular font-display text-lg font-bold text-palm-800">
            {formatNaira(item.price)}
          </span>
          {soldOut ? (
            <span className="text-sm font-medium text-ink-soft">
              Sold out today
            </span>
          ) : qty > 0 ? (
            <Stepper
              size="sm"
              value={qty}
              onChange={(v) => cart.setQuantity(item.id, v)}
              label={item.name}
            />
          ) : (
            <button
              type="button"
              onClick={() => cart.add(item.id)}
              className="btn bg-palm-50 px-3.5 py-2 text-sm text-palm-800 hover:bg-palm-800 hover:text-milk"
              aria-label={`Add ${item.name}`}
            >
              <Plus className="size-4" strokeWidth={2.5} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CartBar({ items }: { items: MenuItem[] }) {
  const cart = useCart();
  const total = cart.lines.reduce(
    (s, l) =>
      s + (items.find((i) => i.id === l.item_id)?.price ?? 0) * l.quantity,
    0,
  );
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-4 sm:p-6">
      <button
        type="button"
        onClick={() => cart.setOpen(true)}
        className="mx-auto flex w-full max-w-lg animate-rise items-center gap-4 rounded-full bg-palm-900 py-2.5 pr-6 pl-2.5 text-left text-milk shadow-float transition hover:bg-palm-800"
      >
        <span className="tabular grid size-11 place-items-center rounded-full bg-honey-500 font-bold text-palm-950">
          {cart.count}
        </span>
        <span className="flex-1 font-semibold">View your order</span>
        <span className="tabular font-display text-lg font-bold">
          {formatNaira(total)}
        </span>
      </button>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div
      className="grid gap-3 pt-12 md:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading the menu"
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-[var(--radius-card)] bg-milk-200 md:h-80"
        />
      ))}
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="mx-auto mt-20 max-w-6xl px-5 sm:px-8">
      <div className="grid gap-8 rounded-[2rem] bg-palm-50 p-8 text-sm text-ink-soft sm:grid-cols-3">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs">{restaurant.address}</p>
        </div>
        <div>
          <p className="font-semibold text-ink">Opening hours</p>
          {restaurant.hours.map((h) => (
            <p key={h} className="mt-1">
              {h}
            </p>
          ))}
        </div>
        <div>
          <p className="font-semibold text-ink">Questions?</p>
          <p className="mt-1">Call {restaurant.phoneDisplay}</p>
          <Link
            href="/staff"
            className="mt-4 inline-block text-palm-700 underline-offset-4 hover:underline"
          >
            Staff sign-in
          </Link>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-ink-soft/70">
        Demo photos from Wikimedia Commons under Creative Commons licences.{" "}
        <a
          href="/menu/CREDITS.md"
          className="underline underline-offset-2 hover:text-palm-700"
        >
          Photo credits
        </a>
      </p>
    </footer>
  );
}
