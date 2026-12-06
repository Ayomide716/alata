import { restaurant } from "@/config/restaurant";
import { formatNaira, toInternationalPhone } from "./format";
import type { Order } from "./types";

export function waLink(phoneIntl: string, text: string) {
  return `https://wa.me/${phoneIntl}?text=${encodeURIComponent(text)}`;
}

/** The order summary a customer sends to the restaurant on WhatsApp. */
export function orderMessage(order: Order, trackUrl?: string) {
  const type = restaurant.orderTypes[order.order_type].label;
  const lines = [
    `*New order ${order.code}*`,
    "",
    ...order.items.map((l) => `${l.quantity} × ${l.name} — ${formatNaira(l.unit_price * l.quantity)}`),
    "",
    order.delivery_fee ? `Delivery: ${formatNaira(order.delivery_fee)}` : null,
    `*Total: ${formatNaira(order.total)}*`,
    "",
    `Name: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Order type: ${type}`,
    order.table_number ? `Table: ${order.table_number}` : null,
    order.delivery_address ? `Address: ${order.delivery_address}` : null,
    `Payment: ${order.payment_method === "transfer" ? "Bank transfer" : "Cash"}`,
    order.notes ? `Note: ${order.notes}` : null,
    trackUrl ? `\nTrack: ${trackUrl}` : null,
  ];
  return lines.filter((l) => l !== null).join("\n");
}

export function restaurantWaLink(order: Order, trackUrl?: string) {
  return waLink(restaurant.whatsappNumber, orderMessage(order, trackUrl));
}

export function customerWaLink(order: Order, text: string) {
  return waLink(toInternationalPhone(order.customer_phone), text);
}
