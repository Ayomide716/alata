import { restaurant } from "@/config/restaurant";
import type { MenuItem, NewOrder, OrderLine } from "./types";

/**
 * Prices an order from the menu, never from what the browser sent.
 * The Supabase `place_order` function applies the same rules in SQL.
 */
export function priceOrder(order: NewOrder, menu: MenuItem[]) {
  const lines: OrderLine[] = [];
  for (const { item_id, quantity } of order.items) {
    const item = menu.find((m) => m.id === item_id);
    if (!item) throw new Error("One of the meals in your cart is no longer on the menu.");
    if (!item.available) throw new Error(`${item.name} has just sold out. Remove it to continue.`);
    const qty = Math.max(1, Math.min(50, Math.floor(quantity)));
    lines.push({ item_id, name: item.name, unit_price: item.price, quantity: qty });
  }
  if (!lines.length) throw new Error("Your cart is empty.");
  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const delivery_fee = order.order_type === "delivery" ? restaurant.deliveryFee : 0;
  return { lines, subtotal, delivery_fee, total: subtotal + delivery_fee };
}
