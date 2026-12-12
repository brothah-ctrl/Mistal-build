import { SiteManifest } from "@/types/manifest";

export const DEMO_TEMPLATE_MANIFEST: SiteManifest = {
  meta: {
    brandName: "Kasi Threads",
    city: "Soweto",
    countryCode: "ZA",
    whatsappNumber: "27821234567",
    currency: "ZAR",
    liveStatusTest: "Open now — free delivery over R500",
  },
  hero: {
    headline: "Streetwear born in Mzansi",
    subheadline:
      "Limited drops, local pride. Order directly on WhatsApp — delivery nationwide.",
    primaryCta: "Order on WhatsApp",
  },
  theme: { themeId: "obsidian-gold", headerVariant: "spatial-glass" },
  catalog: {
    categories: ["Tees", "Hoodies", "Caps"],
    items: [
      {
        id: "vilakazi-tee",
        name: "Vilakazi Street Tee",
        price: 299,
        category: "Tees",
        description: "Heavyweight 240gsm cotton, embossed print.",
        tags: ["new drop"],
        inStock: true,
      },
      {
        id: "soweto-days-tee",
        name: "Soweto Days Tee",
        price: 279,
        category: "Tees",
        inStock: true,
      },
      {
        id: "orbit-tee",
        name: "Orbit Golden Tee",
        price: 319,
        category: "Tees",
        tags: ["limited"],
        inStock: false,
      },
      {
        id: "midnight-hoodie",
        name: "Midnight Hoodie",
        price: 649,
        category: "Hoodies",
        description: "Brushed fleece, gold embroidery.",
        inStock: true,
      },
      {
        id: "kasi-hoodie",
        name: "Kasi Gold Hoodie",
        price: 699,
        category: "Hoodies",
        inStock: true,
      },
      {
        id: "dankie-cap",
        name: "Dankie Snapback",
        price: 199,
        category: "Caps",
        inStock: true,
      },
    ],
  },
};
