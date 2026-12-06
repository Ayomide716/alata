"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { flyToCart } from "@/lib/fly";
import { formatNaira } from "@/lib/format";
import type { MenuItem } from "@/lib/types";
import { FoodImage, Stepper } from "./ui";

/** A closer look at one meal: big photo, full description and a quantity picker. */
export function MealSheet({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const cart = useCart();
  const inCart = cart.quantityOf(item.id);
  const [qty, setQty] = useState(1);
  const panelRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [onClose]);

  function add() {
    cart.setQuantity(item.id, inCart + qty);
    flyToCart(photoRef.current, item.image_url);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button type="button" aria-label="Close" className="absolute inset-0 animate-fade bg-palm-950/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="meal-title"
        className="relative flex max-h-[92dvh] w-full animate-sheet flex-col overflow-hidden rounded-t-[2rem] bg-milk outline-none sm:max-w-md sm:rounded-[2rem]"
      >
        <div ref={photoRef} className="relative aspect-[4/3] shrink-0 overflow-hidden bg-palm-100">
          <div className="size-full" style={{ animation: "ken-burns 9s ease-out both" }}>
            <FoodImage
              src={item.image_url}
              alt={item.name}
              sizes="(min-width: 640px) 448px, 100vw"
              className={`size-full ${item.available ? "" : "grayscale"}`}
            />
          </div>
          <span className="absolute top-3 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-white/70 sm:hidden" aria-hidden />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-milk/90 text-ink shadow-lift backdrop-blur hover:bg-milk"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
          {item.featured && (
            <span className="absolute bottom-4 left-4 rounded-full bg-honey-500 px-3 py-1 text-xs font-bold text-palm-950">House favourite</span>
          )}
        </div>

        <div className="overflow-y-auto p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="meal-title" className="font-display text-2xl leading-tight font-bold text-ink">
              {item.name}
            </h2>
            <span className="tabular font-display shrink-0 pt-1 text-xl font-bold text-palm-800">{formatNaira(item.price)}</span>
          </div>
          <p className="mt-2 leading-relaxed text-ink-soft">{item.description}</p>
          {inCart > 0 && (
            <p className="mt-3 text-sm font-semibold text-palm-700">
              {inCart} already in your order
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-milk-300 bg-white px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {item.available ? (
            <>
              <Stepper tone="light" value={qty} onChange={(v) => setQty(Math.max(1, Math.min(20, v)))} label={item.name} />
              <button type="button" onClick={add} className="btn flex-1 bg-palm-800 py-3.5 text-milk hover:bg-palm-700">
                <span>Add {qty > 1 ? qty : ""} to order</span>
                <span className="tabular opacity-80">{formatNaira(item.price * qty)}</span>
              </button>
            </>
          ) : (
            <p className="w-full py-2 text-center font-semibold text-ink-soft">Sold out today. Check back tomorrow.</p>
          )}
        </div>
      </div>
    </div>
  );
}
