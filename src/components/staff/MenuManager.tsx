"use client";

import { ImageUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/format";
import { useMenu } from "@/lib/hooks";
import { backend } from "@/lib/store";
import type { Category, MenuItem } from "@/lib/types";
import { FoodImage, Spinner } from "../ui";

export function MenuManager() {
  const { data, loading, error } = useMenu();
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-palm-800">Menu</h1>
          <p className="mt-1 text-ink-soft">Changes show on the customer menu straight away.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className="btn bg-palm-800 text-milk hover:bg-palm-700">
          <Plus className="size-4" /> Add a meal
        </button>
      </div>

      {loading && (
        <div className="grid place-items-center py-24 text-palm-700">
          <Spinner className="size-8" />
        </div>
      )}
      {error && <p className="mt-6 rounded-2xl bg-danger/10 p-4 text-danger">The menu didn&apos;t load: {error}</p>}

      {data &&
        [...data.categories]
          .sort((a, b) => a.sort - b.sort)
          .map((cat) => {
            const items = data.items.filter((i) => i.category_id === cat.id).sort((a, b) => a.sort - b.sort);
            return (
              <section key={cat.id} className="mt-10">
                <h2 className="font-display text-xl font-bold text-palm-800">
                  {cat.name} <span className="tabular text-base font-medium text-ink-soft">({items.length})</span>
                </h2>
                <ul className="mt-3 divide-y divide-milk-300 overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-milk-300/70">
                  {items.map((item) => (
                    <ItemRow key={item.id} item={item} onEdit={() => setEditing(item)} />
                  ))}
                  {items.length === 0 && <li className="p-5 text-sm text-ink-soft">No meals in this category yet.</li>}
                </ul>
              </section>
            );
          })}

      {editing && data && (
        <ItemEditor
          item={editing === "new" ? null : editing}
          categories={data.categories}
          nextSort={Math.max(0, ...data.items.map((i) => i.sort)) + 1}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ItemRow({ item, onEdit }: { item: MenuItem; onEdit: () => void }) {
  const [price, setPrice] = useState(String(item.price));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrice(String(item.price));
  }, [item.price]);

  async function savePrice() {
    const value = Math.round(Number(price.replace(/[^\d]/g, "")));
    if (!value || value === item.price) return setPrice(String(item.price));
    await backend.saveItem({ ...item, price: value });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <li className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-x-4 gap-y-3 p-4 sm:flex">
      <FoodImage src={item.image_url} alt="" className={`size-14 shrink-0 rounded-xl ${item.available ? "" : "opacity-50 grayscale"}`} sizes="56px" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold leading-snug">
          {item.name}
          {item.featured && <span className="rounded-full bg-honey-100 px-2 py-0.5 text-xs font-semibold text-honey-600">Favourite</span>}
        </p>
        <p className="truncate text-sm text-ink-soft">{item.description}</p>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="grid size-10 shrink-0 place-items-center rounded-full text-palm-700 hover:bg-palm-50 sm:order-last"
        aria-label={`Edit ${item.name}`}
      >
        <Pencil className="size-4" />
      </button>
      <div className="col-span-3 flex items-center justify-between gap-4 rounded-xl bg-milk-200/50 p-2 pl-3 sm:contents">
        <Toggle
          checked={item.available}
          onChange={(v) => backend.saveItem({ ...item, available: v })}
          label={item.available ? "Available" : "Sold out"}
          srLabel={`${item.name} available`}
        />
        <label className="relative w-32 shrink-0">
          <span className="sr-only">Price of {item.name} in naira</span>
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft">₦</span>
          <input
            className={`field tabular py-2 pl-8 text-right ${saved ? "border-palm-600 ring-4 ring-palm-600/10" : ""}`}
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            onBlur={savePrice}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
        </label>
      </div>
    </li>
  );
}

function Toggle({ checked, onChange, label, srLabel }: { checked: boolean; onChange: (v: boolean) => void; label: string; srLabel: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={srLabel}
      onClick={() => onChange(!checked)}
      className="flex shrink-0 items-center gap-2.5 text-sm font-semibold sm:w-32"
    >
      <span className={`relative h-6 w-11 rounded-full transition ${checked ? "bg-palm-700" : "bg-milk-300"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[1.375rem]" : "left-0.5"}`} />
      </span>
      <span className={checked ? "text-palm-800" : "text-ink-soft"}>{label}</span>
    </button>
  );
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function ItemEditor({
  item,
  categories,
  nextSort,
  onClose,
}: {
  item: MenuItem | null;
  categories: Category[];
  nextSort: number;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<MenuItem>(
    item ?? {
      id: "",
      category_id: categories[0]?.id ?? "",
      name: "",
      description: "",
      price: 0,
      image_url: null,
      available: true,
      featured: false,
      sort: nextSort,
    },
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.querySelector("input")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = <K extends keyof MenuItem>(k: K, v: MenuItem[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    try {
      set("image_url", await backend.uploadImage(file));
    } catch (e) {
      setError(`The photo didn't upload: ${(e as Error).message}`);
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) return setError("Give the meal a name.");
    if (!draft.price || draft.price < 0) return setError("Enter a price in naira.");
    setBusy(true);
    try {
      const id = draft.id || `${slugify(draft.name)}-${Math.random().toString(36).slice(2, 6)}`;
      await backend.saveItem({ ...draft, id, name: draft.name.trim(), description: draft.description.trim() });
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  async function remove() {
    if (!item || !confirm(`Delete ${item.name} from the menu? To hide it for today, mark it sold out instead.`)) return;
    await backend.deleteItem(item.id);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid items-end sm:place-items-center sm:p-6">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-palm-950/50" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        className="relative max-h-[92dvh] w-full animate-rise overflow-y-auto rounded-t-[2rem] bg-milk p-6 sm:max-w-lg sm:rounded-[2rem] sm:p-8"
      >
        <div className="flex items-center justify-between">
          <h2 id="editor-title" className="font-display text-2xl font-bold text-palm-800">
            {item ? "Edit meal" : "Add a meal"}
          </h2>
          <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-milk-200 hover:bg-milk-300" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={save} className="mt-6 space-y-5">
          <div className="flex items-center gap-4">
            <FoodImage src={draft.image_url} alt="" className="size-24 shrink-0 rounded-2xl" sizes="96px" />
            <div className="space-y-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              <button type="button" onClick={() => fileRef.current?.click()} className="btn bg-white px-4 py-2.5 text-sm text-palm-800 ring-1 ring-milk-300 hover:bg-milk-200">
                {uploading ? <Spinner className="size-4" /> : <ImageUp className="size-4" />}
                {draft.image_url ? "Change photo" : "Upload photo"}
              </button>
              <p className="text-xs text-ink-soft">A square or landscape photo works best.</p>
            </div>
          </div>

          <div>
            <label htmlFor="m-name" className="mb-1.5 block text-sm font-semibold">
              Name
            </label>
            <input id="m-name" className="field" value={draft.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <label htmlFor="m-desc" className="mb-1.5 block text-sm font-semibold">
              Description
            </label>
            <textarea id="m-desc" className="field min-h-20" value={draft.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="m-price" className="mb-1.5 block text-sm font-semibold">
                Price (₦)
              </label>
              <input
                id="m-price"
                className="field tabular"
                inputMode="numeric"
                value={draft.price || ""}
                onChange={(e) => set("price", Number(e.target.value.replace(/[^\d]/g, "")))}
              />
              {draft.price > 0 && <p className="mt-1 text-xs text-ink-soft">Shows as {formatNaira(draft.price)}</p>}
            </div>
            <div>
              <label htmlFor="m-cat" className="mb-1.5 block text-sm font-semibold">
                Category
              </label>
              <select id="m-cat" className="field" value={draft.category_id} onChange={(e) => set("category_id", e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <Toggle checked={draft.available} onChange={(v) => set("available", v)} label={draft.available ? "Available" : "Sold out"} srLabel="Available" />
            <Toggle checked={draft.featured} onChange={(v) => set("featured", v)} label="House favourite" srLabel="House favourite" />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={busy || uploading} className="btn flex-1 bg-palm-800 py-3.5 text-milk hover:bg-palm-700">
              {busy ? <Spinner /> : item ? "Save changes" : "Add to menu"}
            </button>
            {item && (
              <button type="button" onClick={remove} className="btn bg-milk-200 px-4 py-3.5 text-danger hover:bg-danger/10" aria-label={`Delete ${item.name}`}>
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
