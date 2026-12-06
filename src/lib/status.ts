import type { OrderStatus, OrderType } from "./types";

export const STATUS_FLOW: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "completed"];

export function statusLabel(status: OrderStatus, type: OrderType) {
  switch (status) {
    case "pending":
      return "Waiting for the kitchen";
    case "confirmed":
      return "Confirmed";
    case "preparing":
      return "Being prepared";
    case "ready":
      return type === "delivery" ? "Out for delivery" : type === "pickup" ? "Ready for pickup" : "On its way to your table";
    case "completed":
      return type === "delivery" ? "Delivered" : "Completed";
    case "cancelled":
      return "Cancelled";
  }
}

/** Short label for staff, where space is tight. */
export function staffStatusLabel(status: OrderStatus) {
  return {
    pending: "New",
    confirmed: "Confirmed",
    preparing: "Preparing",
    ready: "Ready",
    completed: "Completed",
    cancelled: "Cancelled",
  }[status];
}

/** The next action a staff member takes on an order, with its button label. */
export function nextAction(status: OrderStatus, type: OrderType): { to: OrderStatus; label: string } | null {
  switch (status) {
    case "pending":
      return { to: "confirmed", label: "Confirm order" };
    case "confirmed":
      return { to: "preparing", label: "Start preparing" };
    case "preparing":
      return { to: "ready", label: type === "delivery" ? "Send out for delivery" : "Mark as ready" };
    case "ready":
      return { to: "completed", label: type === "delivery" ? "Mark delivered" : "Mark completed" };
    default:
      return null;
  }
}

/** Message sent to the customer when their order moves to a status. */
export function customerUpdateMessage(status: OrderStatus, type: OrderType, code: string, name: string) {
  const first = name.split(" ")[0];
  switch (status) {
    case "confirmed":
      return `Hi ${first}, your order ${code} is confirmed. We've started on it and will let you know when it's ready.`;
    case "preparing":
      return `Hi ${first}, your order ${code} is in the kitchen now.`;
    case "ready":
      return type === "delivery"
        ? `Hi ${first}, your order ${code} is on its way to you.`
        : type === "pickup"
          ? `Hi ${first}, your order ${code} is ready. Please collect it at the counter.`
          : `Hi ${first}, your order ${code} is ready and coming to your table.`;
    case "completed":
      return `Thank you for eating with Alata Milk & Honey, ${first}. We hope to see you again soon.`;
    case "cancelled":
      return `Hi ${first}, we're sorry — we couldn't take order ${code}. Please call or message us for help.`;
    default:
      return `Hi ${first}, we've received your order ${code}.`;
  }
}
