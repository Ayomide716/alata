"use client";

import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

/** Brand mark: a honey drop falling into a bowl of milk. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="20" className="fill-honey-500" />
      <path d="M20 7c3.2 4.6 5.4 8 5.4 10.9a5.4 5.4 0 1 1-10.8 0C14.6 15 16.8 11.6 20 7Z" className="fill-palm-800" />
      <path d="M9 25.5h22a11 11 0 0 1-22 0Z" className="fill-milk" />
    </svg>
  );
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className={`font-display leading-none ${light ? "text-milk" : "text-palm-800"}`}>
        <span className="block text-[0.7rem] font-medium tracking-wide opacity-70">Alata</span>
        <span className="block text-lg font-bold tracking-tight">Milk &amp; Honey</span>
      </span>
    </span>
  );
}

/** Food photo with a calm placeholder if the image is missing or fails. */
export function FoodImage({
  src,
  alt,
  className = "",
  sizes = "(min-width: 768px) 320px, 120px",
  priority = false,
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`grid place-items-center bg-palm-100 ${className}`}>
        <LogoMark className="size-10 opacity-40" />
      </div>
    );
  }
  const external = !src.startsWith("/");
  return (
    <div className={`relative overflow-hidden bg-palm-100 ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={external}
        className="object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function Stepper({
  value,
  onChange,
  label,
  size = "md",
  tone = "palm",
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  size?: "sm" | "md";
  tone?: "palm" | "light";
}) {
  const s = size === "sm" ? "size-8" : "size-10";
  const base =
    tone === "palm" ? "bg-palm-800 text-milk" : "bg-white text-palm-800 ring-1 ring-milk-300";
  return (
    <div className={`inline-flex animate-pop items-center rounded-full ${base}`} role="group" aria-label={`Quantity of ${label}`}>
      <button
        type="button"
        className={`${s} grid place-items-center rounded-full transition hover:bg-black/10`}
        onClick={() => onChange(value - 1)}
        aria-label={value === 1 ? `Remove ${label}` : `One less ${label}`}
      >
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span className="tabular min-w-6 text-center text-sm font-bold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${s} grid place-items-center rounded-full transition hover:bg-black/10`}
        onClick={() => onChange(value + 1)}
        aria-label={`One more ${label}`}
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.43-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.44 9.42m8.03-17.45A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.8.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.65l6.04-1.58a11.33 11.33 0 0 0 5.41 1.38h.01c6.25 0 11.34-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.03" />
    </svg>
  );
}

export function Spinner({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
