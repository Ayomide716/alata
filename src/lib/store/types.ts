import type { MenuData, MenuItem, NewOrder, Order, OrderStatus, PaymentStatus } from "../types";

export type StaffSession = { email: string } | null;

export interface Backend {
  mode: "demo" | "live";

  getMenu(): Promise<MenuData>;
  onMenuChange(cb: () => void): () => void;

  placeOrder(order: NewOrder): Promise<Order>;
  getOrder(code: string): Promise<Order | null>;
  onOrderChange(code: string, cb: () => void): () => void;

  listOrders(): Promise<Order[]>;
  /** Every order placed since the given time, for the insights page. */
  ordersSince(sinceIso: string): Promise<Order[]>;
  onOrdersChange(cb: () => void): () => void;
  updateOrder(id: string, patch: { status?: OrderStatus; payment_status?: PaymentStatus }): Promise<void>;

  saveItem(item: MenuItem): Promise<void>;
  deleteItem(id: string): Promise<void>;
  uploadImage(file: File): Promise<string>;

  getSession(): Promise<StaffSession>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  accessToken(): Promise<string | null>;

  /** Demo only: restore the sample menu and orders. */
  reset?(): void;
}
