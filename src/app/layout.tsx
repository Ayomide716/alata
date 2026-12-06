import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { restaurant } from "@/config/restaurant";
import { CartProvider } from "@/lib/cart";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${restaurant.name} — Order online`,
    template: `%s · ${restaurant.name}`,
  },
  description: `Browse the menu and order from ${restaurant.name}, ${restaurant.city}. Dine-in, pickup or delivery.`,
};

export const viewport: Viewport = {
  themeColor: "#123d33",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable}`}>
      <body className="min-h-dvh">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
