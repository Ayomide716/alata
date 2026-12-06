import type { Category, MenuItem } from "@/lib/types";

/**
 * Sample menu for the demo. Prices are illustrative.
 * Replace with the restaurant's real menu (or manage it from /staff/menu once
 * Supabase is connected — this file then only seeds the database).
 */
export const categories: Category[] = [
  { id: "rice", name: "Rice", description: "Cooked over firewood, the way it should be.", sort: 1 },
  { id: "swallow", name: "Swallow & soups", description: "Served with assorted meat or fish.", sort: 2 },
  { id: "grills", name: "Grills & pepper soup", sort: 3 },
  { id: "sides", name: "Sides & small chops", sort: 4 },
  { id: "drinks", name: "Drinks", description: "Chilled, made in-house every morning.", sort: 5 },
];

type Seed = Omit<MenuItem, "sort" | "available" | "featured" | "image_url"> &
  Partial<Pick<MenuItem, "available" | "featured" | "image_url">>;

const seed: Seed[] = [
  // Rice
  {
    id: "party-jollof",
    category_id: "rice",
    name: "Smoky party jollof",
    description: "Firewood jollof with that bottom-pot smoke, fried plantain and a quarter chicken.",
    price: 4500,
    featured: true,
  },
  {
    id: "ofada-ayamase",
    category_id: "rice",
    name: "Ofada rice & ayamase",
    description: "Local ofada rice with green pepper ayamase stew, ponmo, shaki and boiled egg.",
    price: 5000,
    featured: true,
  },
  {
    id: "fried-rice",
    category_id: "rice",
    name: "Fried rice & turkey",
    description: "Liver, prawns and mixed vegetables, served with a grilled turkey wing.",
    price: 5500,
  },
  {
    id: "rice-beans",
    category_id: "rice",
    name: "Rice & beans with dodo",
    description: "White rice and honey beans in palm oil stew, with sweet fried plantain.",
    price: 3200,
  },

  // Swallow
  {
    id: "amala-gbegiri",
    category_id: "swallow",
    name: "Amala, gbegiri & ewedu",
    description: "Soft amala with beans soup, ewedu and buka stew. Choose beef, goat or ponmo at the counter.",
    price: 4000,
    featured: true,
  },
  {
    id: "iyan-egusi",
    category_id: "swallow",
    name: "Semo & egusi",
    description: "Soft semovita with egusi cooked in ugu and bitterleaf, with assorted meat.",
    price: 4200,
  },
  {
    id: "eba-efo",
    category_id: "swallow",
    name: "Pounded yam & efo riro",
    description: "Smooth iyan with rich efo riro, stockfish, iru and assorted meat.",
    price: 4800,
  },

  // Grills
  {
    id: "catfish-pepper-soup",
    category_id: "grills",
    name: "Catfish pepper soup",
    description: "Whole point-and-kill catfish in a hot, aromatic broth. Best with a cold drink.",
    price: 7500,
    featured: true,
  },
  {
    id: "goat-pepper-soup",
    category_id: "grills",
    name: "Goat meat pepper soup",
    description: "Tender goat meat, scent leaf and uziza. Served with agidi or bread.",
    price: 4500,
  },
  {
    id: "suya",
    category_id: "grills",
    name: "Beef suya",
    description: "Thin-sliced beef in yaji spice, with onions, tomatoes and cabbage.",
    price: 3500,
  },
  {
    id: "peppered-chicken",
    category_id: "grills",
    name: "Peppered chicken",
    description: "Two pieces of fried chicken tossed in spicy pepper sauce.",
    price: 3000,
  },

  // Sides
  {
    id: "dodo",
    category_id: "sides",
    name: "Dodo",
    description: "Ripe plantain, fried golden.",
    price: 1200,
  },
  {
    id: "moi-moi",
    category_id: "sides",
    name: "Moi moi",
    description: "Steamed bean pudding with egg and fish, wrapped in leaves.",
    price: 1000,
  },
  {
    id: "puff-puff",
    category_id: "sides",
    name: "Puff-puff (10 pcs)",
    description: "Soft, sweet and fresh from the fryer.",
    price: 1000,
  },
  {
    id: "meat-pie",
    category_id: "sides",
    name: "Meat pie",
    description: "Buttery pastry filled with minced beef, potato and carrot.",
    price: 1000,
    available: false,
    image_url: null,
  },

  // Drinks
  {
    id: "honey-milkshake",
    category_id: "drinks",
    name: "Milk & honey shake",
    description: "Our house shake: cold milk, local honey and vanilla.",
    price: 3000,
    featured: true,
  },
  {
    id: "zobo",
    category_id: "drinks",
    name: "Zobo",
    description: "Hibiscus with ginger, pineapple and cloves. 50cl bottle.",
    price: 1000,
  },
  {
    id: "kunu-aya",
    category_id: "drinks",
    name: "Kunu aya",
    description: "Creamy tiger nut milk with dates and coconut. 50cl bottle.",
    price: 1500,
    image_url: null,
  },
  {
    id: "chapman",
    category_id: "drinks",
    name: "Chapman",
    description: "Fanta, Sprite, grenadine and a dash of bitters over ice, with cucumber.",
    price: 2500,
  },
];

export const menuItems: MenuItem[] = seed.map((item, i) => ({
  available: true,
  featured: false,
  image_url: `/menu/${item.id}.jpg`,
  ...item,
  sort: i + 1,
}));
