import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "./ui";

export function PageBar({ backHref = "/", backLabel = "Menu" }: { backHref?: string; backLabel?: string }) {
  return (
    <header className="bg-palm-800">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href={backHref} className="btn -ml-2 px-3 py-2 text-sm text-milk hover:bg-white/10">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
        <Link href="/" aria-label="Alata Milk & Honey home">
          <Wordmark light />
        </Link>
      </div>
    </header>
  );
}
