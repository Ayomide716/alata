export type Category = {
  id: string;
  name: string;
  description?: string;
  sort: number;
};

export type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number; // naira, whole numbers
  image_url: string | null;
  available: boolean;
  featured: boolean;
  sort: number;
};

export type OrderType = "dine_in" | "pickup" | "delivery";
export type PaymentMethod = "transfer" | "cash";
export type PaymentStatus = "unpaid" | "paid";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type OrderLine = {
  item_id: string;
  name: string;
  unit_price: number;
  quantity: number;
};

export type Order = {
  id: string;
  code: string;
  customer_name: string;
  customer_phone: string;
  order_type: OrderType;
  table_number: string | null;
  delivery_address: string | null;
  notes: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  items: OrderLine[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
};

export type NewOrder = {
  customer_name: string;
  customer_phone: string;
  order_type: OrderType;
  table_number?: string;
  delivery_address?: string;
  notes?: string;
  payment_method: PaymentMethod;
  items: { item_id: string; quantity: number }[];
};

export type MenuData = { categories: Category[]; items: MenuItem[] };
