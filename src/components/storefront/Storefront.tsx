"use client";

import { useMemo, useState } from "react";
import {
  CatalogItem,
  SiteManifest,
  buildWhatsAppLink,
  formatCurrency,
} from "@/types/manifest";

export default function Storefront({ manifest }: { manifest: SiteManifest }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [cart, setCart] = useState<Record<string, number>>({});

  const items = useMemo(() => {
    return manifest.catalog.items.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesQuery =
        query.trim().length === 0 ||
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.description ?? "").toLowerCase().includes(query.toLowerCase()) ||
        (item.tags ?? []).some((tag) => tag.toLowerCase().includes(query.toLowerCase()));
      return matchesCategory && matchesQuery;
    });
  }, [manifest.catalog.items, category, query]);

  const cartItems = useMemo(() => {
    const catalogById = new Map(
      manifest.catalog.items.map((item) => [item.id, item])
    );

    return Object.entries(cart)
      .map(([id, qty]) => {
        const item = catalogById.get(id);
        return item ? { item, qty } : null;
      })
      .filter((entry): entry is { item: CatalogItem; qty: number } => entry !== null && entry.qty > 0);
  }, [cart, manifest.catalog.items]);

  const total = cartItems.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);
  const itemCount = cartItems.reduce((sum, entry) => sum + entry.qty, 0);

  function setQty(id: string, qty: number) {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  function checkout() {
    const lines = cartItems.map(
      (entry) =>
        `${entry.qty} x ${entry.item.name} — ${formatCurrency(
          entry.item.price * entry.qty,
          manifest.meta.currency
        )}`
    );
    const message = [
      `Hi ${manifest.meta.brandName}! I would like to order:`,
      ...lines,
      `Total: ${formatCurrency(total, manifest.meta.currency)}`,
    ].join("\n");
    window.open(buildWhatsAppLink(manifest.meta.whatsappNumber, message), "_blank");
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-36 pt-8">
      <header className="mb-8">
        <p className="text-sm opacity-70">
          {manifest.meta.city}
          {manifest.meta.countryCode ? ` · ${manifest.meta.countryCode}` : ""} ·{" "}
          {manifest.meta.currency}
        </p>
        {manifest.meta.liveStatusTest && (
          <p className="mt-2 inline-block rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-white">
            {manifest.meta.liveStatusTest}
          </p>
        )}
        <h1 className="mt-3 text-4xl font-bold tracking-tight">{manifest.hero.headline}</h1>
        <p className="mt-2 text-lg opacity-80">{manifest.hero.subheadline}</p>
      </header>

      <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the catalog…"
          className="w-full rounded-lg border border-white/10 bg-[var(--surface)] px-4 py-2 outline-none focus:border-[var(--accent)] sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-2">
          {["All", ...manifest.catalog.categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={
                cat === category
                  ? "rounded-full bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white"
                  : "rounded-full border border-white/10 bg-[var(--surface)] px-3 py-1.5 text-sm"
              }
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col rounded-xl border border-white/10 bg-[var(--surface)] p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{item.name}</h3>
              <span className="whitespace-nowrap font-bold text-[var(--accent)]">
                {formatCurrency(item.price, manifest.meta.currency)}
              </span>
            </div>
            {item.description && <p className="mt-1 text-sm opacity-75">{item.description}</p>}
            {item.tags && item.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 px-2 py-0.5 text-xs opacity-70"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-auto flex items-center justify-between pt-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQty(item.id, (cart[item.id] ?? 0) - 1)}
                  className="h-8 w-8 rounded-lg border border-white/10 text-lg leading-none"
                  aria-label={`Remove one ${item.name}`}
                >
                  −
                </button>
                <span className="w-6 text-center">{cart[item.id] ?? 0}</span>
                <button
                  onClick={() => setQty(item.id, (cart[item.id] ?? 0) + 1)}
                  className="h-8 w-8 rounded-lg border border-white/10 text-lg leading-none"
                  aria-label={`Add one ${item.name}`}
                >
                  +
                </button>
              </div>
              {!item.inStock && <span className="text-xs opacity-60">Out of stock</span>}
            </div>
          </article>
        ))}
        {items.length === 0 && <p className="opacity-70">No items match your search.</p>}
      </section>

      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-[var(--surface)] p-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div>
              <p className="text-sm opacity-75">{itemCount} item(s) in your order</p>
              <p className="text-lg font-bold">
                {formatCurrency(total, manifest.meta.currency)}
              </p>
            </div>
            <button
              onClick={checkout}
              className="rounded-lg bg-[var(--accent)] px-6 py-3 font-semibold text-white"
            >
              {manifest.hero.primaryCta ?? "Order on WhatsApp"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
