"use client";

import { Download, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { restaurant } from "@/config/restaurant";
import { LogoMark } from "../ui";

const PALM = "#123d33";

export function QrStudio() {
  const [origin, setOrigin] = useState("");
  const [table, setTable] = useState("");
  const [svg, setSvg] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin);
  }, []);

  // #menu opens the page straight on the menu, past the hero.
  const url = origin ? `${origin}/${table.trim() ? `?table=${encodeURIComponent(table.trim())}` : ""}#menu` : "";

  useEffect(() => {
    if (!url) return;
    QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "H", color: { dark: PALM, light: "#0000" } }).then(setSvg);
  }, [url]);

  async function downloadPng() {
    const dataUrl = await QRCode.toDataURL(url, { width: 1200, margin: 2, errorCorrectionLevel: "H", color: { dark: PALM, light: "#ffffff" } });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = table.trim() ? `alata-menu-table-${table.trim()}.png` : "alata-menu-qr.png";
    a.click();
  }

  return (
    <div>
      <div className="print:hidden">
        <h1 className="font-display text-4xl font-bold tracking-tight text-palm-800">QR code</h1>
        <p className="mt-1 max-w-xl text-ink-soft">
          Print this for tables, the counter and flyers. Customers scan it to open the menu. Add a table number to make a card for a
          specific table, so dine-in orders arrive with the table already filled in.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
        <div className="space-y-5 rounded-[1.5rem] bg-white p-6 ring-1 ring-milk-300/70 print:hidden">
          <div>
            <label htmlFor="qr-table" className="mb-1.5 block text-sm font-semibold">
              Table number
            </label>
            <input id="qr-table" className="field tabular" placeholder="Leave empty for a general code" value={table} onChange={(e) => setTable(e.target.value)} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Opens</p>
            <p className="rounded-xl bg-milk-200 p-3 text-sm break-all text-ink-soft">{url || "…"}</p>
          </div>
          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => window.print()} className="btn bg-palm-800 text-milk hover:bg-palm-700">
              <Printer className="size-4" /> Print card
            </button>
            <button type="button" onClick={downloadPng} disabled={!url} className="btn bg-milk-200 text-palm-800 hover:bg-milk-300">
              <Download className="size-4" /> Download QR image
            </button>
          </div>
        </div>

        {/* Printable table card */}
        <div className="mx-auto w-full max-w-sm overflow-hidden rounded-[2rem] bg-palm-800 text-milk shadow-float print:shadow-none">
          <div className="px-8 pt-9 text-center">
            <LogoMark className="mx-auto size-12" />
            <p className="font-display mt-4 text-sm text-palm-200">Alata</p>
            <p className="font-display text-3xl leading-none font-extrabold tracking-tight">Milk &amp; Honey</p>
          </div>
          <div className="mx-8 mt-7 rounded-[1.5rem] bg-milk p-6">
            <div className="aspect-square w-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <div className="px-8 pt-6 pb-9 text-center">
            <p className="font-display text-2xl font-bold">Scan to order</p>
            <p className="mt-1 text-palm-200">
              {table.trim() ? `Table ${table.trim()}. Your food comes straight to you.` : "Browse the menu and order from your phone."}
            </p>
            <p className="mt-5 text-xs text-palm-200/80">Pay by transfer or at the counter. Questions? {restaurant.phoneDisplay}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
