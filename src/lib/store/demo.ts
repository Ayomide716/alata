"use client";

import { categories as seedCategories, menuItems as seedItems } from "@/data/menu";
import { makeOrderCode } from "../format";
import { priceOrder } from "../pricing";
import type { MenuData, MenuItem, Order } from "../types";
import { demoHistory } from "./demoHistory";
import type { Backend } from "./types";

/**
 * Demo backend: everything is kept in this browser's localStorage.
 * Open the menu in one tab and /staff in another — orders appear live,
 * because tabs share storage and listen for each other's changes.
 */

const KEYS = {
  menu: "amh.demo.menu.v2",
  orders: "amh.demo.orders.v2",
  session: "amh.demo.staff.v1",
};

const STAFF_PIN = process.env.NEXT_PUBLIC_DEMO_STAFF_PIN || "1234";
const LOCAL_EVENT = "amh:demo-change";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(LOCAL_EVENT, { detail: key }));
}

function subscribe(key: string, cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === key && cb();
  const onLocal = (e: Event) => (e as CustomEvent).detail === key && cb();
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_EVENT, onLocal);
  };
}

function menu(): MenuData {
  const saved = read<MenuData>(KEYS.menu);
  if (saved) return saved;
  const fresh = { categories: seedCategories, items: seedItems };
  localStorage.setItem(KEYS.menu, JSON.stringify(fresh));
  return fresh;
}

function sampleOrders(): Order[] {
  const now = Date.now();
  const at = (minsAgo: number) => new Date(now - minsAgo * 60000).toISOString();
  const items = menu().items;
  const line = (id: string, quantity: number) => {
    const m = items.find((i) => i.id === id)!;
    return { item_id: id, name: m.name, unit_price: m.price, quantity };
  };
  const build = (o: Omit<Order, "subtotal" | "total" | "updated_at">): Order => {
    const subtotal = o.items.reduce((s, l) => s + l.unit_price * l.quantity, 0);
    return { ...o, subtotal, total: subtotal + o.delivery_fee, updated_at: o.created_at };
  };
  return [
    build({
      id: "demo-1",
      code: "AMH-7KQ2",
      customer_name: "Tolu Adeyemi",
      customer_phone: "08031234567",
      order_type: "pickup",
      table_number: null,
      delivery_address: null,
      notes: "Extra pepper on the ayamase please",
      payment_method: "transfer",
      payment_status: "paid",
      items: [line("ofada-ayamase", 1), line("zobo", 2)],
      delivery_fee: 0,
      status: "preparing",
      created_at: at(14),
    }),
    build({
      id: "demo-2",
      code: "AMH-3MPX",
      customer_name: "Ibrahim Lawal",
      customer_phone: "07069876543",
      order_type: "delivery",
      table_number: null,
      delivery_address: "Hostel B, LAUTECH, Ogbomoso",
      notes: null,
      payment_method: "cash",
      payment_status: "unpaid",
      items: [line("party-jollof", 2), line("peppered-chicken", 1), line("chapman", 2)],
      delivery_fee: 1500,
      status: "confirmed",
      created_at: at(6),
    }),
    build({
      id: "demo-3",
      code: "AMH-9TDH",
      customer_name: "Grace Ojo",
      customer_phone: "09051112233",
      order_type: "dine_in",
      table_number: "4",
      delivery_address: null,
      notes: null,
      payment_method: "cash",
      payment_status: "paid",
      items: [line("amala-gbegiri", 2), line("honey-milkshake", 1)],
      delivery_fee: 0,
      status: "completed",
      created_at: at(52),
    }),
  ];
}

function orders(): Order[] {
  const saved = read<Order[]>(KEYS.orders);
  if (saved) return saved;
  const fresh = sampleOrders();
  localStorage.setItem(KEYS.orders, JSON.stringify(fresh));
  return fresh;
}

const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));

async function resizeToDataUrl(file: File, max = 900): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.78);
}

export const demoBackend: Backend = {
  mode: "demo",

  getMenu: async () => delay(menu()),
  onMenuChange: (cb) => subscribe(KEYS.menu, cb),

  async placeOrder(input) {
    const m = menu();
    const { lines, subtotal, delivery_fee, total } = priceOrder(input, m.items);
    const now = new Date().toISOString();
    const order: Order = {
      id: crypto.randomUUID(),
      code: makeOrderCode(),
      customer_name: input.customer_name.trim(),
      customer_phone: input.customer_phone.trim(),
      order_type: input.order_type,
      table_number: input.order_type === "dine_in" ? input.table_number?.trim() || null : null,
      delivery_address: input.order_type === "delivery" ? input.delivery_address?.trim() || null : null,
      notes: input.notes?.trim() || null,
      payment_method: input.payment_method,
      payment_status: "unpaid",
      items: lines,
      subtotal,
      delivery_fee,
      total,
      status: "pending",
      created_at: now,
      updated_at: now,
    };
    write(KEYS.orders, [order, ...orders()]);
    return delay(order);
  },

  getOrder: async (code) => delay(orders().find((o) => o.code === code) ?? null),
  onOrderChange: (_code, cb) => subscribe(KEYS.orders, cb),

  listOrders: async () => delay(orders()),
  async ordersSince(sinceIso) {
    const all = [...orders(), ...demoHistory(menu().items)];
    return delay(all.filter((o) => o.created_at >= sinceIso));
  },
  onOrdersChange: (cb) => subscribe(KEYS.orders, cb),

  async updateOrder(id, patch) {
    write(
      KEYS.orders,
      orders().map((o) => (o.id === id ? { ...o, ...patch, updated_at: new Date().toISOString() } : o)),
    );
  },

  async saveItem(item) {
    const m = menu();
    const exists = m.items.some((i) => i.id === item.id);
    const items: MenuItem[] = exists ? m.items.map((i) => (i.id === item.id ? item : i)) : [...m.items, item];
    write(KEYS.menu, { ...m, items });
  },

  async deleteItem(id) {
    const m = menu();
    write(KEYS.menu, { ...m, items: m.items.filter((i) => i.id !== id) });
  },

  uploadImage: (file) => resizeToDataUrl(file),

  async getSession() {
    return read<{ email: string }>(KEYS.session);
  },
  async signIn(_email, password) {
    if (password !== STAFF_PIN) throw new Error("That PIN is not correct. The demo PIN is shown below the form.");
    write(KEYS.session, { email: "staff@demo" });
  },
  async signOut() {
    localStorage.removeItem(KEYS.session);
  },
  accessToken: async () => null,

  reset() {
    localStorage.removeItem(KEYS.menu);
    localStorage.removeItem(KEYS.orders);
    write(KEYS.menu, menu());
    write(KEYS.orders, orders());
  },
};

export const DEMO_STAFF_PIN = STAFF_PIN;
