"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = { item_id: string; quantity: number };

type CartContext = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  quantityOf: (id: string) => number;
  setQuantity: (id: string, qty: number) => void;
  add: (id: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const Ctx = createContext<CartContext | null>(null);
const KEY = "amh.cart.v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setLines(JSON.parse(saved));
    } catch {
      /* ignore a corrupt cart */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const setQuantity = useCallback((id: string, qty: number) => {
    setLines((prev) => {
      const q = Math.max(0, Math.min(50, qty));
      if (q === 0) return prev.filter((l) => l.item_id !== id);
      if (prev.some((l) => l.item_id === id)) return prev.map((l) => (l.item_id === id ? { ...l, quantity: q } : l));
      return [...prev, { item_id: id, quantity: q }];
    });
  }, []);

  const value = useMemo<CartContext>(
    () => ({
      lines,
      ready,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      quantityOf: (id) => lines.find((l) => l.item_id === id)?.quantity ?? 0,
      setQuantity,
      add: (id) => setQuantity(id, (lines.find((l) => l.item_id === id)?.quantity ?? 0) + 1),
      clear: () => setLines([]),
      open,
      setOpen,
    }),
    [lines, ready, open, setQuantity],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
