import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffShell } from "@/components/staff/StaffShell";

export const metadata: Metadata = { title: "Staff", robots: { index: false } };

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-palm-900" />}>
      <StaffShell>{children}</StaffShell>
    </Suspense>
  );
}
