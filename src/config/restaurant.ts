/**
 * Everything that is specific to the restaurant lives here.
 * When Alata Milk & Honey approves the demo, swap these values for their
 * real details — no other file needs to change for branding or contact info.
 */
export const restaurant = {
  name: "Alata Milk & Honey",
  shortName: "Milk & Honey",
  tagline: "Ogbomoso's kitchen for smoky jollof, amala and cold zobo.",
  city: "Ogbomoso",
  address: "Opposite LAUTECH Main Gate, Ogbomoso, Oyo State",
  hours: ["Mon – Sat, 8am – 10pm", "Sunday, 12pm – 9pm"],

  /** Opening hours used for the "Open now" badge, 24-hour clock. Index 0 is Sunday. Keep in step with `hours`. */
  timeZone: "Africa/Lagos",
  schedule: [
    [12, 21], // Sun
    [8, 22],
    [8, 22],
    [8, 22],
    [8, 22],
    [8, 22],
    [8, 22], // Sat
  ] as [number, number][],
  phoneDisplay: "+234 803 000 0000",

  /** WhatsApp number that receives orders, in international format without "+". */
  whatsappNumber: process.env.NEXT_PUBLIC_RESTAURANT_WHATSAPP ?? "2348030000000",

  currency: "NGN",

  /** Bank details shown to customers who choose to pay by transfer. */
  bank: {
    bankName: "Moniepoint MFB",
    accountName: "Alata Milk & Honey Ltd",
    accountNumber: "5012345678",
  },

  orderTypes: {
    dine_in: {
      label: "Dine-in",
      hint: "We'll bring it to your table",
    },
    pickup: {
      label: "Pickup",
      hint: "Collect at the counter",
    },
    delivery: {
      label: "Delivery",
      hint: "Within Ogbomoso",
    },
  },

  /** Flat delivery fee in naira. */
  deliveryFee: 1500,

  /** Typical preparation time shown on the order page, in minutes. */
  prepMinutes: { min: 20, max: 35 },
} as const;

export type Restaurant = typeof restaurant;
