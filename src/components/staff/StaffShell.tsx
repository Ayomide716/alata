"use client";

import { ChartColumn, ClipboardList, LogOut, QrCode, RotateCcw, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO_STAFF_PIN } from "@/lib/store/demo";
import { backend, type StaffSession } from "@/lib/store";
import { Spinner, Wordmark } from "../ui";

const NAV = [
  { href: "/staff", label: "Orders", icon: ClipboardList },
  { href: "/staff/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/staff/insights", label: "Insights", icon: ChartColumn },
  { href: "/staff/qr", label: "QR", icon: QrCode },
];

export function StaffShell({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<StaffSession | undefined>(undefined);
  const pathname = usePathname();

  useEffect(() => {
    backend.getSession().then(setSession);
  }, []);

  if (session === undefined) {
    return (
      <div className="grid min-h-dvh place-items-center bg-palm-900 text-milk">
        <Spinner className="size-8" />
      </div>
    );
  }

  if (!session) return <SignIn onSignedIn={() => backend.getSession().then(setSession)} />;

  return (
    <div className="min-h-dvh bg-milk-200/50">
      <header className="sticky top-0 z-30 bg-palm-900 text-milk print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/staff" className="order-1 mr-2 shrink-0">
            <Wordmark light />
          </Link>
          <nav
            className="order-3 flex basis-full gap-1 rounded-full bg-white/5 p-1 md:order-2 md:flex-1 md:basis-auto md:bg-transparent md:p-0"
            aria-label="Staff"
          >
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-sm font-semibold transition md:flex-none md:px-4 ${
                    active ? "bg-honey-500 text-palm-950" : "text-palm-100 hover:bg-white/10"
                  }`}
                >
                  <Icon className="size-4 max-[380px]:hidden" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="order-2 ml-auto flex items-center gap-1 md:order-3">
          {backend.mode === "demo" && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Restore the sample menu and orders? Changes you made in this demo will be lost.")) backend.reset?.();
              }}
              className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-palm-200 hover:bg-white/10"
              title="Restore sample data"
              aria-label="Reset demo"
            >
              <RotateCcw className="size-4" /> <span className="hidden lg:inline">Reset demo</span>
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await backend.signOut();
              setSession(null);
            }}
            className="flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm text-palm-200 hover:bg-white/10"
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
          </div>
        </div>
        {backend.mode === "demo" && (
          <p className="bg-honey-500 px-4 py-1.5 text-center text-xs font-semibold text-palm-950">
            <span className="sm:hidden">Demo mode: data is saved in this browser.</span>
            <span className="hidden sm:inline">
              Demo mode: orders and menu changes are saved in this browser. Open the menu in another tab to place a test order.
            </span>
          </p>
        )}
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</div>
    </div>
  );
}

function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const demo = backend.mode === "demo";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await backend.signIn(email, password);
      onSignedIn();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-palm-900 px-5">
      <form onSubmit={submit} className="w-full max-w-sm rounded-[2rem] bg-milk p-8 shadow-float">
        <Wordmark />
        <h1 className="font-display mt-8 text-3xl font-bold text-palm-800">Staff sign-in</h1>
        <p className="mt-1 text-ink-soft">See incoming orders and update the menu.</p>
        {!demo && (
          <div className="mt-6">
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
              Email
            </label>
            <input id="email" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        )}
        <div className="mt-4">
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
            {demo ? "Staff PIN" : "Password"}
          </label>
          <input
            id="password"
            type="password"
            inputMode={demo ? "numeric" : undefined}
            autoComplete="current-password"
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn mt-6 w-full bg-palm-800 py-3.5 text-milk hover:bg-palm-700">
          {busy ? <Spinner /> : "Sign in"}
        </button>
        {demo && (
          <p className="mt-5 rounded-xl bg-honey-100 p-3 text-center text-sm text-palm-900">
            Demo PIN: <strong className="tabular">{DEMO_STAFF_PIN}</strong>
          </p>
        )}
        <Link href="/" className="mt-4 block text-center text-sm text-palm-700 underline-offset-4 hover:underline">
          Back to the menu
        </Link>
      </form>
    </main>
  );
}
