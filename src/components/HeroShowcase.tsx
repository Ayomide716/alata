"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { flyToCart } from "@/lib/fly";
import { formatNaira } from "@/lib/format";
import type { MenuItem } from "@/lib/types";
import { FoodImage } from "./ui";

const SLIDE_MS = 4800;

/**
 * The house favourites, one at a time: each dish slides in, slowly pushes in
 * while it is on show, and a story-style bar shows when the next one comes.
 * Touch or hover pauses it; swipe to move between dishes; tap to see details.
 */
export function HeroShowcase({ items, onOpen }: { items: MenuItem[]; onOpen: (item: MenuItem) => void }) {
  const cart = useCart();
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    // Reduced motion: no autoplay; dishes change only when the customer asks.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAutoplay(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  if (items.length === 0) return null;
  const n = items.length;
  const current = items[index % n];

  function go(to: number, direction: 1 | -1) {
    setPrev(index);
    setDir(direction);
    setIndex(((to % n) + n) % n);
  }

  function add() {
    cart.add(current.id);
    flyToCart(frameRef.current, current.image_url);
    setAdded(current.id);
    setTimeout(() => setAdded((a) => (a === current.id ? null : a)), 1400);
  }

  return (
    <div
      className="relative mx-auto w-full max-w-[22rem] pb-10 md:max-w-[24rem] md:pb-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Next dish, peeking in from the side */}
      {n > 1 && (
        <button
          type="button"
          onClick={() => go(index + 1, 1)}
          className="absolute top-10 -left-4 z-20 hidden size-24 overflow-hidden rounded-full ring-[6px] ring-palm-700/70 transition hover:scale-105 sm:block md:-left-14"
          aria-label={`Next dish: ${items[(index + 1) % n].name}`}
        >
          {items.map((item, i) => (
            <span
              key={item.id}
              className={`absolute inset-0 transition-opacity duration-700 ${i === (index + 1) % n ? "opacity-100" : "opacity-0"}`}
            >
              <FoodImage src={item.image_url} alt="" sizes="96px" className="size-full" />
            </span>
          ))}
        </button>
      )}

      {/* The arch */}
      <div
        ref={frameRef}
        className="relative aspect-[4/5] touch-pan-y overflow-hidden rounded-t-full rounded-b-[2.25rem] bg-palm-900 ring-8 ring-palm-700/60 select-none"
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
          setPaused(true);
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          setPaused(false);
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
          else onOpen(current);
        }}
        onPointerCancel={() => {
          swipe.current = null;
          setPaused(false);
        }}
        role="button"
        tabIndex={0}
        aria-label={`${current.name}. Show details`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(current);
          } else if (e.key === "ArrowRight") go(index + 1, 1);
          else if (e.key === "ArrowLeft") go(index - 1, -1);
        }}
      >
        {items.map((item, i) => {
          const isCurrent = i === index;
          const isPrev = i === prev && !isCurrent;
          const state = isCurrent
            ? "translate-x-0 rotate-0 scale-100 opacity-100 z-10"
            : isPrev
              ? dir > 0
                ? "-translate-x-[40%] -rotate-6 scale-90 opacity-0"
                : "translate-x-[40%] rotate-6 scale-90 opacity-0"
              : dir > 0
                ? "translate-x-[40%] rotate-6 scale-90 opacity-0"
                : "-translate-x-[40%] -rotate-6 scale-90 opacity-0";
          return (
            <div
              key={item.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${state}`}
            >
              <div
                className="size-full"
                style={isCurrent ? { animation: `ken-burns ${SLIDE_MS + 900}ms ease-out both` } : undefined}
              >
                <FoodImage src={item.image_url} alt="" priority={i === 0} sizes="(min-width: 768px) 384px, 352px" className="size-full" />
              </div>
            </div>
          );
        })}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/3 bg-gradient-to-t from-palm-950/55 to-transparent" />
      </div>

      {/* Caption card */}
      <div className="absolute inset-x-4 bottom-0 z-20 rounded-2xl bg-milk p-4 text-ink shadow-float">
        {n > 1 && (
          <div className="mb-3 flex gap-1.5" aria-hidden>
            {items.map((item, i) => (
              <span key={item.id} className="h-1 flex-1 overflow-hidden rounded-full bg-palm-100">
                {i < index && <span className="block size-full bg-palm-700" />}
                {i === index && (
                  <span
                    key={`${item.id}-${index}`}
                    className="block size-full origin-left bg-honey-500"
                    style={
                      autoplay
                        ? { animation: `story-fill ${SLIDE_MS}ms linear both`, animationPlayState: paused ? "paused" : "running" }
                        : undefined
                    }
                    onAnimationEnd={() => go(index + 1, 1)}
                  />
                )}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3">
          <div key={current.id} className="min-w-0 flex-1 animate-rise">
            <p className="truncate font-display text-lg leading-tight font-bold">{current.name}</p>
            <p className="tabular text-sm font-semibold text-palm-700">{formatNaira(current.price)}</p>
          </div>
          {current.available && (
            <button
              type="button"
              onClick={add}
              className={`btn shrink-0 px-4 py-2.5 text-sm ${added === current.id ? "bg-palm-800 text-milk" : "bg-honey-500 text-palm-950 hover:bg-honey-400"}`}
              aria-label={`Add ${current.name} to your order`}
            >
              {added === current.id ? <Check className="size-4" strokeWidth={3} /> : <Plus className="size-4" strokeWidth={2.5} />}
              {added === current.id ? "Added" : "Add"}
            </button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          Showing {current.name}, {index + 1} of {n}
        </p>
      </div>
    </div>
  );
}
