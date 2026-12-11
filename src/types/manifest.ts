export interface CatalogItem {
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

export const THEME_IDS = ["obsidian-gold", "electric-midnight", "titanium-light"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

function asString(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > 0) return trimmed;
  }
  return fallback;
}

function asOptionalString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > 0) return trimmed;
  }
  return undefined;
}

function asStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const list = value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    if (list.length > 0) return Array.from(new Set(list));
  }
  return fallback;
}

function asNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function asBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  return true;
}

function slugifyId(value: string, index: number): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : `item-${index + 1}`;
}

function normalizeItem(raw: unknown, index: number, fallbackCategory: string): CatalogItem {
  const source = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const name = asString(source.name, `Item ${index + 1}`);
  return {
    id: asString(source.id, slugifyId(name, index)),
    name,
    price: asNumber(source.price),
    category: asString(source.category, fallbackCategory),
    description: asOptionalString(source.description),
    tags: Array.isArray(source.tags) ? asStringArray(source.tags, []) : undefined,
    inStock: asBoolean(source.inStock),
  };
}

export function normalizeManifest(input: unknown, fallbackBrand = "My Store"): SiteManifest {
  const source = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;

  const rawMeta = (typeof source.meta === "object" && source.meta !== null ? source.meta : {}) as Record<string, unknown>;
  const rawHero = (typeof source.hero === "object" && source.hero !== null ? source.hero : {}) as Record<string, unknown>;
  const rawTheme = (typeof source.theme === "object" && source.theme !== null ? source.theme : {}) as Record<string, unknown>;
  const rawCatalog = (typeof source.catalog === "object" && source.catalog !== null ? source.catalog : {}) as Record<string, unknown>;

  const brandName = asString(rawMeta.brandName, fallbackBrand);

  const meta: SiteManifest["meta"] = {
    brandName,
    city: asString(rawMeta.city, "Cape Town"),
    countryCode: "ZA",
    whatsappNumber: asString(rawMeta.whatsappNumber, "27000000000").replace(/[^0-9]/g, ""),
    currency: asString(rawMeta.currency, "ZAR").toUpperCase(),
    liveStatusTest: asOptionalString(rawMeta.liveStatusTest),
  };

  const hero: SiteManifest["hero"] = {
    headline: asString(rawHero.headline, `Welcome to ${brandName}`),
    subheadline: asString(
      rawHero.subheadline,
      "Order directly on WhatsApp — fast delivery, local service."
    ),
    primaryCta: asOptionalString(rawHero.primaryCta) ?? "Order on WhatsApp",
  };

  const themeId = asString(rawTheme.themeId, "electric-midnight");
  const theme: SiteManifest["theme"] = {
    themeId: (THEME_IDS as readonly string[]).includes(themeId)
      ? (themeId as ThemeId)
      : "electric-midnight",
    headerVariant: asString(rawTheme.headerVariant, "spatial-glass"),
  };

  const categories = asStringArray(rawCatalog.categories, ["General"]);
  const defaultCategory = categories[0] ?? "General";

  const rawItems = Array.isArray(rawCatalog.items) ? rawCatalog.items : [];
  const items = rawItems.map((raw, index) => normalizeItem(raw, index, defaultCategory));

  const referencedCategories = Array.from(new Set(items.map((item) => item.category)));
  const mergedCategories = Array.from(new Set([...categories, ...referencedCategories]));

  return {
    meta,
    hero,
    theme,
    catalog: {
      categories: mergedCategories.length > 0 ? mergedCategories : ["General"],
      items,
    },
  };
}

export function formatCurrency(amount: number, currency = "ZAR"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === "ZAR") {
    return `R ${safe.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${currency} ${safe.toFixed(2)}`;
}

export function buildWhatsAppLink(number: string, message: string): string {
  const digits = number.replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
