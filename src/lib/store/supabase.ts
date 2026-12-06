"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Category, MenuItem, Order } from "../types";
import type { Backend } from "./types";

/**
 * Live backend on Supabase. Enabled when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are set. Run supabase/schema.sql first.
 */

let client: SupabaseClient | null = null;
function db() {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  }
  return client;
}

function realtime(table: string, cb: () => void, filter?: string) {
  const channel = db()
    .channel(`${table}-${filter ?? "all"}-${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, () => cb())
    .subscribe();
  return () => {
    db().removeChannel(channel);
  };
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export const supabaseBackend: Backend = {
  mode: "live",

  async getMenu() {
    const [cats, items] = await Promise.all([
      db().from("categories").select("*").order("sort"),
      db().from("menu_items").select("*").order("sort"),
    ]);
    fail(cats.error);
    fail(items.error);
    return { categories: cats.data as Category[], items: items.data as MenuItem[] };
  },
  onMenuChange: (cb) => realtime("menu_items", cb),

  async placeOrder(input) {
    const { data, error } = await db().rpc("place_order", { payload: input });
    fail(error);
    return data as Order;
  },

  async getOrder(code) {
    const { data, error } = await db().rpc("get_order", { p_code: code });
    fail(error);
    return (data as Order) ?? null;
  },
  onOrderChange(_code, cb) {
    // Customers are anonymous and can't subscribe to the orders table, so poll.
    const t = setInterval(cb, 8000);
    return () => clearInterval(t);
  },

  async listOrders() {
    const { data, error } = await db().from("orders").select("*").order("created_at", { ascending: false }).limit(200);
    fail(error);
    return data as Order[];
  },
  async ordersSince(sinceIso) {
    const { data, error } = await db().from("orders").select("*").gte("created_at", sinceIso).order("created_at").limit(5000);
    fail(error);
    return data as Order[];
  },
  onOrdersChange: (cb) => realtime("orders", cb),

  async updateOrder(id, patch) {
    const { error } = await db().from("orders").update(patch).eq("id", id);
    fail(error);
  },

  async saveItem(item) {
    const { error } = await db().from("menu_items").upsert(item);
    fail(error);
  },
  async deleteItem(id) {
    const { error } = await db().from("menu_items").delete().eq("id", id);
    fail(error);
  },
  async uploadImage(file) {
    const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-z0-9.]+/gi, "-").toLowerCase()}`;
    const { error } = await db().storage.from("menu-images").upload(path, file, { upsert: false });
    fail(error);
    return db().storage.from("menu-images").getPublicUrl(path).data.publicUrl;
  },

  async getSession() {
    const { data } = await db().auth.getSession();
    return data.session ? { email: data.session.user.email ?? "staff" } : null;
  },
  async signIn(email, password) {
    const { error } = await db().auth.signInWithPassword({ email, password });
    if (error) throw new Error("That email and password don't match a staff account.");
  },
  async signOut() {
    await db().auth.signOut();
  },
  async accessToken() {
    const { data } = await db().auth.getSession();
    return data.session?.access_token ?? null;
  },
};
