# Alata Milk & Honey — Digital ordering

A digital menu, online ordering and order management system for **Alata Milk & Honey**, Ogbomoso.

Customers scan a QR code, browse the menu, add meals to a cart and place an order for dine-in, pickup or delivery. They can send the order to the restaurant on WhatsApp, pay by bank transfer and watch the order's status update live. Staff see new orders on a dashboard the moment they arrive, move them through the kitchen and manage the menu.

> This is a demonstration build with a sample menu, prices, photos and bank details. Swap in the restaurant's real details before going live (see [Customising for the restaurant](#customising-for-the-restaurant)).

## What's included

| Area | Where | What it does |
| --- | --- | --- |
| Digital menu | `/` | Featured-dish showcase, live "Open now" badge, categories, search, meal details, photos, prices, "sold out" state |
| Cart & checkout | `/checkout` | Quantities, dine-in (table number), pickup or delivery (with fee), bank transfer or pay on collection |
| WhatsApp ordering | `/order/[code]` | One tap sends a formatted order summary to the restaurant's WhatsApp |
| Order tracking | `/order/[code]` | Live status, bank details with copy buttons, "send payment receipt" on WhatsApp |
| Orders dashboard | `/staff` | Real-time order board, chime and browser alerts, confirm → preparing → ready → completed, mark paid, cancel, message or call the customer |
| Menu management | `/staff/menu` | Add or edit meals, upload photos, change prices inline, mark sold out |
| Insights | `/staff/insights` | Last 7 days against the week before: sales, orders, average order, busiest hour, sales by day, best sellers, dine-in / pickup / delivery split |
| QR codes | `/staff/qr` | Printable "Scan to order" card, general or per table (table number is filled in at checkout) |
| Notifications | `/api/notify` | WhatsApp alerts to staff on new orders and to customers on status changes |

## Running it

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the menu and http://localhost:3000/staff for the dashboard (demo PIN **1234**).

**Demo mode** is on until Supabase is configured: the menu and orders live in the browser's storage. Open the menu in one tab and `/staff` in another, place an order, and it appears on the dashboard with a chime. "Reset demo" in the staff header restores the sample data. Insights also includes two weeks of generated past orders so the charts have something to show.

## Going live with Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL editor**, run `supabase/schema.sql`, then `supabase/seed.sql`.
3. In **Authentication → Users**, add a user for each staff member (email + password). Turn off public sign-ups under **Authentication → Providers → Email**.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project settings → API).

What the database does:

- Anyone can read the menu; only signed-in staff can change it or see orders.
- Customers place orders through the `place_order` function, which **re-prices every line from the menu** so prices can't be tampered with in the browser, and rejects sold-out meals.
- Customers look up their own order by code through `get_order`.
- Realtime is enabled on `orders` and `menu_items`, so the dashboard updates instantly.
- Menu photos are stored in the public `menu-images` bucket.
- Customers' tracking pages refresh every 8 seconds (they are anonymous, so they can't subscribe to the orders table directly).

`schema.sql` is safe to run again after changes: it was tested twice in a row against Postgres 16, along with sample orders, a sold-out meal being refused and customers being unable to read the orders table or edit the menu.

## WhatsApp

There are two layers, and the first needs no setup at all:

1. **Click-to-chat (works now).** After ordering, the customer taps *Send order on WhatsApp*, which opens WhatsApp with the order summary addressed to the restaurant. Staff can tap *Message* on any order to send the customer a pre-written status update. Uses `wa.me` links — free, no Meta approval.
2. **Automatic messages (optional).** `/api/notify` sends new-order alerts to staff and status updates to customers through the **WhatsApp Cloud API**. It needs a Meta Business account, a dedicated number, and `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID`.
   Free-form messages can only go to people who have messaged the business in the last 24 hours. That fits this flow: customers who sent their order on WhatsApp can be messaged back. For anything outside that window, create approved message templates in Meta Business Manager.

### Do we need n8n?

No. Notifications are sent by the app's own `/api/notify` route, so there's nothing else to host or pay for. If you'd rather design flows visually (for example, also log orders to Google Sheets or email a daily summary), set `NOTIFY_WEBHOOK_URL` and every event is posted there as JSON. That works with **n8n**, **Make**, **Zapier** or **Pipedream** alike. Other alternatives:

- **Supabase Database Webhooks + Edge Functions**: run code inside Supabase whenever an order row changes.
- **Vercel Cron**: scheduled jobs such as a nightly sales summary.

## Deploying to Vercel

1. Push this repository to GitHub and import it in Vercel.
2. Add the environment variables from `.env.example`.
3. Set `NEXT_PUBLIC_SITE_URL` to the final address so printed QR codes point to the right place.

## Customising for the restaurant

| Change | File |
| --- | --- |
| Name, address, hours, phone, WhatsApp, bank details, delivery fee | `src/config/restaurant.ts` |
| Menu (seed data) | `src/data/menu.ts`, then `npm run seed:sql` to regenerate `supabase/seed.sql` |
| Photos | `public/menu/<meal-id>.jpg`, or upload in `/staff/menu` |
| Colours and fonts | `src/app/globals.css` (`@theme`) and `src/app/layout.tsx` |
| Delivery fee in the database | `v_delivery_fee` in `supabase/schema.sql` |

## Tech

Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Postgres, Auth, Realtime, Storage) · WhatsApp Cloud API · Vercel.

## Photo credits

The demo photos come from Wikimedia Commons under Creative Commons licences; see `public/menu/CREDITS.md`. Replace them with the restaurant's own photos before launch.
