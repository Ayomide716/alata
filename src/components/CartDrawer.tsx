"use client";

import { ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { formatNaira } from "@/lib/format";
import type { MenuItem } from "@/lib/types";
import { FoodImage, Stepper } from "./ui";

export function CartDrawer({ items }: { items: MenuItem[] }) {
  const cart = useCart();
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cart.open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [cart, cart.open]);

  if (!cart.open) return null;

  const lines = cart.lines
    .map((l) => ({ ...l, item: items.find((i) => i.id === l.item_id) }))
    .filter((l): l is typeof l & { item: MenuItem } => Boolean(l.item));
  const subtotal = lines.reduce((s, l) => s + l.item.price * l.quantity, 0);
  const soldOut = lines.filter((l) => !l.item.available);

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close your order"
        className="absolute inset-0 animate-fade bg-palm-950/50 backdrop-blur-[2px]"
        onClick={() => cart.setOpen(false)}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] animate-sheet flex-col rounded-t-[2rem] bg-milk outline-none sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[26rem] sm:rounded-none sm:rounded-l-[2rem]"
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 id="cart-title" className="font-display text-2xl font-bold text-palm-800">
            Your order
          </h2>
          <button
            type="button"
            onClick={() => cart.setOpen(false)}
            className="grid size-10 place-items-center rounded-full bg-milk-200 text-ink hover:bg-milk-300"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-16 text-center">
            <ShoppingBag className="size-10 text-palm-200" />
            <p className="font-semibold">Nothing here yet</p>
            <p className="max-w-60 text-sm text-ink-soft">Add a meal from the menu and it will show up here.</p>
            <button
              type="button"
              onClick={() => {
                cart.setOpen(false);
                const menu = document.getElementById("menu");
                if (menu) requestAnimationFrame(() => menu.scrollIntoView({ behavior: "smooth" }));
                else router.push("/#menu");
              }}
              className="btn mt-3 bg-palm-800 text-milk hover:bg-palm-700">
              Browse the menu
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-milk-300 overflow-y-auto px-6">
              {lines.map(({ item, quantity }) => (
                <li key={item.id} className="flex items-center gap-4 py-4">
                  <FoodImage src={item.image_url} alt="" className="size-16 shrink-0 rounded-xl" sizes="64px" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{item.name}</p>
                    {item.available ? (
                      <p className="tabular text-sm text-ink-soft">{formatNaira(item.price * quantity)}</p>
                    ) : (
                      <p className="text-sm font-medium text-danger">Sold out — remove to continue</p>
                    )}
                  </div>
                  <Stepper size="sm" tone="light" value={quantity} onChange={(v) => cart.setQuantity(item.id, v)} label={item.name} />
                </li>
              ))}
            </ul>
            <div className="border-t border-milk-300 bg-white px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-ink-soft">Subtotal</span>
                <span className="tabular font-display text-2xl font-bold text-palm-800">{formatNaira(subtotal)}</span>
              </div>
              <p className="mt-1 text-sm text-ink-soft">Delivery fee, if any, is added at checkout.</p>
              <Link
                href="/checkout"
                onClick={() => cart.setOpen(false)}
                aria-disabled={soldOut.length > 0}
                className={`btn mt-4 w-full bg-palm-800 py-4 text-milk hover:bg-palm-700 ${soldOut.length ? "pointer-events-none opacity-50" : ""}`}
              >
                Go to checkout
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
