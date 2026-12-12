import JSZip from "jszip";
import { SiteManifest } from "@/types/manifest";

const EXPORT_PACKAGE_JSON = {
  name: "dothost-site",
  version: "1.0.0",
  private: true,
  scripts: {
    dev: "next dev",
    build: "next build",
    start: "next start",
  },
  dependencies: {
    next: "^16.0.0",
    react: "^19.0.0",
    "react-dom": "^19.0.0",
  },
  devDependencies: {
    "@tailwindcss/postcss": "^4.0.0",
    "@types/node": "^22.10.5",
    "@types/react": "^19.0.4",
    "@types/react-dom": "^19.0.2",
    postcss: "^8.4.49",
    tailwindcss: "^4.0.0",
    typescript: "^5.7.2",
  },
};

const EXPORT_TSCONFIG = {
  compilerOptions: {
    target: "ES2022",
    lib: ["dom", "dom.iterable", "esnext"],
    strict: true,
    noEmit: true,
    esModuleInterop: true,
    module: "esnext",
    moduleResolution: "bundler",
    resolveJsonModule: true,
    isolatedModules: true,
    jsx: "preserve",
    incremental: true,
    plugins: [{ name: "next" }],
    paths: { "@/*": ["./src/*"] },
  },
  include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  exclude: ["node_modules"],
};

const EXPORT_NEXT_CONFIG = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
`;

const EXPORT_POSTCSS = `const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
`;

const EXPORT_GLOBALS_CSS = `@import "tailwindcss";

:root {
  --bg: #0b1020;
  --surface: #141b31;
  --text: #e8edf7;
  --accent: #4f8cff;
}

html {
  scroll-behavior: smooth;
}

body {
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  margin: 0;
}
`;

function buildExportPageSource(): string {
  return `import Storefront from "@/components/Storefront";
import { siteManifest } from "@/data/siteManifest";

export default function Page() {
  return <Storefront manifest={siteManifest} />;
}
`;
}

function buildStorefrontDataModule(manifest: SiteManifest): string {
  return `import { SiteManifest } from "@/types/manifest";

export const siteManifest: SiteManifest = ${JSON.stringify(manifest, null, 2)};

export default siteManifest;
`;
}

const STOREFRONT_COMPONENT_SOURCE = `"use client";

import { useMemo, useState } from "react";
import { CatalogItem, SiteManifest, buildWhatsAppLink, formatCurrency } from "@/types/manifest";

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
        \`\${entry.qty} x \${entry.item.name} — \${formatCurrency(entry.item.price * entry.qty, manifest.meta.currency)}\`
    );
    const message = [
      \`Hi \${manifest.meta.brandName}! I would like to order:\`,
      ...lines,
      \`Total: \${formatCurrency(total, manifest.meta.currency)}\`,
    ].join("\\n");
    window.open(buildWhatsAppLink(manifest.meta.whatsappNumber, message), "_blank");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-32 pt-8">
      <header className="mb-8">
        <p className="text-sm opacity-70">
          {manifest.meta.city} · {manifest.meta.currency}
        </p>
        {manifest.meta.liveStatusTest && (
          <p className="mt-1 inline-block rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-white">
            {manifest.meta.liveStatusTest}
          </p>
        )}
        <h1 className="mt-3 text-4xl font-bold">{manifest.hero.headline}</h1>
        <p className="mt-2 text-lg opacity-80">{manifest.hero.subheadline}</p>
      </header>

      <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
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
            className="rounded-xl border border-white/10 bg-[var(--surface)] p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{item.name}</h3>
              <span className="font-bold text-[var(--accent)]">
                {formatCurrency(item.price, manifest.meta.currency)}
              </span>
            </div>
            {item.description && <p className="mt-1 text-sm opacity-75">{item.description}</p>}
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQty(item.id, (cart[item.id] ?? 0) - 1)}
                  className="h-8 w-8 rounded-lg border border-white/10"
                >
                  −
                </button>
                <span className="w-6 text-center">{cart[item.id] ?? 0}</span>
                <button
                  onClick={() => setQty(item.id, (cart[item.id] ?? 0) + 1)}
                  className="h-8 w-8 rounded-lg border border-white/10"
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

      {cartItems.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-[var(--surface)] p-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div>
              <p className="text-sm opacity-75">
                {cartItems.reduce((sum, entry) => sum + entry.qty, 0)} item(s)
              </p>
              <p className="font-bold">{formatCurrency(total, manifest.meta.currency)}</p>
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
`;

function buildExportLayoutSource(): string {
  return `import type { Metadata } from "next";
import "./globals.css";

import { siteManifest } from "@/data/siteManifest";

export const metadata: Metadata = {
  title: siteManifest.meta.brandName,
  description: siteManifest.hero.subheadline,
};

function LocalBusinessJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: siteManifest.meta.brandName,
    address: {
      "@type": "PostalAddress",
      addressLocality: siteManifest.meta.city,
      addressCountry: siteManifest.meta.countryCode ?? "ZA",
    },
    telephone: \`+\${siteManifest.meta.whatsappNumber}\`,
    priceRange: siteManifest.meta.currency,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body>
        <LocalBusinessJsonLd />
        {children}
      </body>
    </html>
  );
}
`;
}

function buildExportReadme(manifest: SiteManifest, projectName: string): string {
  return `# ${projectName}

Standalone Next.js 16 + Tailwind CSS v4 storefront exported from DOTHOST.CO for **${manifest.meta.brandName}** (${manifest.meta.city}, ${manifest.meta.currency}).

## Run locally

\`\`\`bash
npm install
npm run dev
\`\`\`

Open http://localhost:3000.

## Deploy to Vercel

\`\`\`bash
npm i -g vercel
vercel deploy --prod
\`\`\`

## Structure

- \`src/data/siteManifest.ts\` — the single source of truth for content (brand, hero, theme, catalog).
- \`src/components/Storefront.tsx\` — searchable catalog, category filter, quantity cart, WhatsApp checkout in ${manifest.meta.currency}.
- \`src/app/layout.tsx\` — LocalBusiness JSON-LD structured data.

To change content, edit \`src/data/siteManifest.ts\` — no other files need to change.
`;
}

const MANIFEST_TYPES_SOURCE = `export interface CatalogItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  tags?: string[];
  inStock?: boolean;
}

export interface SiteManifest {
  meta: {
    brandName: string;
    city: string;
    countryCode?: "ZA";
    whatsappNumber: string;
    currency: "ZAR" | string;
    liveStatusTest?: string;
  };
  hero: {
    headline: string;
    subheadline: string;
    primaryCta?: string;
  };
  theme?: {
    themeId?: "obsidian-gold" | "electric-midnight" | "titanium-light";
    headerVariant?: string;
  };
  catalog: {
    categories: string[];
    items: CatalogItem[];
  };
}

export function formatCurrency(amount: number, currency = "ZAR"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === "ZAR") {
    return \`R \${safe.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\`;
  }
  return \`\${currency} \${safe.toFixed(2)}\`;
}

export function buildWhatsAppLink(number: string, message: string): string {
  const digits = number.replace(/[^0-9]/g, "");
  return \`https://wa.me/\${digits}?text=\${encodeURIComponent(message)}\`;
}
`;

export async function buildStandaloneSiteZip(
  manifest: SiteManifest,
  projectName: string
): Promise<Buffer> {
  const zip = new JSZip();

  zip.file("package.json", JSON.stringify(EXPORT_PACKAGE_JSON, null, 2) + "\n");
  zip.file("tsconfig.json", JSON.stringify(EXPORT_TSCONFIG, null, 2) + "\n");
  zip.file("next.config.ts", EXPORT_NEXT_CONFIG);
  zip.file("postcss.config.mjs", EXPORT_POSTCSS);
  zip.file("README.md", buildExportReadme(manifest, projectName));
  zip.file(".gitignore", "node_modules/\n.next/\nout/\n.env*\n*.tsbuildinfo\nnext-env.d.ts\n.DS_Store\n");
  zip.file("src/app/globals.css", EXPORT_GLOBALS_CSS);
  zip.file("src/app/layout.tsx", buildExportLayoutSource());
  zip.file("src/app/page.tsx", buildExportPageSource());
  zip.file("src/components/Storefront.tsx", STOREFRONT_COMPONENT_SOURCE);
  zip.file("src/data/siteManifest.ts", buildStorefrontDataModule(manifest));
  zip.file("src/types/manifest.ts", MANIFEST_TYPES_SOURCE);

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export const REPOSITORY_EXCLUDED_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "out",
  "build",
  "dist",
  ".vercel",
]);

export const REPOSITORY_EXCLUDED_FILES = new Set([
  ".env",
  ".env.local",
  ".env.development.local",
  ".env.production.local",
  "tsconfig.tsbuildinfo",
  "next-env.d.ts",
]);
