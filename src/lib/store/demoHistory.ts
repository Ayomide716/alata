import type { MenuItem, Order, OrderType } from "../types";

/**
 * Two weeks of believable past orders for the demo's insights page.
 * Generated from a fixed seed, so the numbers stay the same for a given day.
 */

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  "Adewale Ogunleye", "Bisi Akande", "Chiamaka Obi", "Damilola Ayoola", "Emeka Nwosu", "Funmi Adeyemi",
  "Gbenga Oladipo", "Halima Bello", "Ife Ogunbiyi", "Jide Afolabi", "Kemi Alabi", "Lola Fashola",
  "Musa Abdullahi", "Ngozi Eze", "Ope Adebayo", "Remi Oyewole", "Sade Olatunji", "Tayo Ajayi",
  "Uche Okafor", "Wale Adisa", "Yemi Oduya", "Zainab Yusuf",
];

// Some dishes sell much more than others, which is what makes a best-seller list interesting.
const POPULARITY: Record<string, number> = {
  "party-jollof": 10, "amala-gbegiri": 8, "zobo": 8, "ofada-ayamase": 6, "fried-rice": 5,
  "peppered-chicken": 5, "chapman": 5, "honey-milkshake": 4, "puff-puff": 4, "dodo": 4, "moi-moi": 3,
  "catfish-pepper-soup": 3, "goat-pepper-soup": 3, "suya": 3,
};

export function demoHistory(items: MenuItem[], days = 13): Order[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayNumber = Math.floor(today.getTime() / 86400000);
  const pool = items.filter((i) => i.available).flatMap((i) => Array<MenuItem>(POPULARITY[i.id] ?? 2).fill(i));
  if (!pool.length) return [];
  const orders: Order[] = [];

  for (let back = days; back >= 1; back--) {
    const date = new Date(today);
    date.setDate(today.getDate() - back);
    const rand = rng(dayNumber * 31 + back);
    const weekend = date.getDay() === 5 || date.getDay() === 6;
    const count = Math.round((weekend ? 20 : 12) + rand() * 8);

    for (let n = 0; n < count; n++) {
      // Lunch and evening rushes.
      const peak = rand() < 0.45 ? 13 : 19;
      const hour = Math.min(21.9, Math.max(8.2, peak + (rand() - 0.5) * 4));
      const created = new Date(date.getTime() + hour * 3600000);

      const lines = new Map<string, { item: MenuItem; quantity: number }>();
      const dishes = 1 + Math.floor(rand() * 3);
      for (let d = 0; d < dishes; d++) {
        const item = pool[Math.floor(rand() * pool.length)];
        const prev = lines.get(item.id);
        lines.set(item.id, { item, quantity: (prev?.quantity ?? 0) + (rand() < 0.3 ? 2 : 1) });
      }

      const r = rand();
      const type: OrderType = r < 0.4 ? "pickup" : r < 0.75 ? "delivery" : "dine_in";
      const orderLines = [...lines.values()].map(({ item, quantity }) => ({
        item_id: item.id,
        name: item.name,
        unit_price: item.price,
        quantity,
      }));
      const subtotal = orderLines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
      const fee = type === "delivery" ? 1500 : 0;
      const cancelled = rand() < 0.04;
      const name = NAMES[Math.floor(rand() * NAMES.length)];

      orders.push({
        id: `hist-${back}-${n}`,
        code: `AMH-H${String(back).padStart(2, "0")}${String(n).padStart(2, "0")}`,
        customer_name: name,
        customer_phone: `080${String(Math.floor(rand() * 1e8)).padStart(8, "0")}`,
        order_type: type,
        table_number: type === "dine_in" ? String(1 + Math.floor(rand() * 12)) : null,
        delivery_address: type === "delivery" ? "Ogbomoso" : null,
        notes: null,
        payment_method: rand() < 0.7 ? "transfer" : "cash",
        payment_status: cancelled ? "unpaid" : "paid",
        items: orderLines,
        subtotal,
        delivery_fee: fee,
        total: subtotal + fee,
        status: cancelled ? "cancelled" : "completed",
        created_at: created.toISOString(),
        updated_at: created.toISOString(),
      });
    }
  }
  return orders;
}
