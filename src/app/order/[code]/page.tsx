import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderTracker } from "@/components/OrderTracker";

export const metadata: Metadata = { title: "Your order" };

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-milk" />}>
      <OrderTracker />
    </Suspense>
  );
}
