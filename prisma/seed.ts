import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@dothost.co";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Seed user already exists — nothing to do.");
    return;
  }

  const user = await prisma.user.create({
    data: {
      email,
      name: "Demo Owner",
      passwordHash: await bcrypt.hash("dothost-demo", 10),
      plan: "FREE",
      aiCredits: 100,
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "Demo Workspace",
      slug: `ws-${user.id.slice(-8).toLowerCase()}-seed`,
      members: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  await prisma.project.create({
    data: {
      workspaceId: workspace.id,
      name: "Vuyo's Kitchen",
      subdomain: "vuyos-kitchen",
      themeId: "obsidian-gold",
      manifestJson: {
        meta: {
          brandName: "Vuyo's Kitchen",
          city: "Soweto",
          countryCode: "ZA",
          whatsappNumber: "27821234567",
          currency: "ZAR",
          liveStatusTest: "Open now — kitchen closes at 20:00",
        },
        hero: {
          headline: "Real township flavour, delivered hot",
          subheadline: "Order directly on WhatsApp — delivery across Soweto and Joburg South.",
          primaryCta: "Order on WhatsApp",
        },
        theme: { themeId: "obsidian-gold", headerVariant: "spatial-glass" },
        catalog: {
          categories: ["Mains", "Sides", "Drinks"],
          items: [
            { id: "bunny-chow", name: "Bunny Chow", price: 65, category: "Mains", description: "Quarter loaf, curry of the day.", tags: ["spicy"], inStock: true },
            { id: "kota-special", name: "Kota Special", price: 45, category: "Mains", description: "Double chips, polony, cheese, atchaar.", inStock: true },
            { id: "braai-chicken", name: "Braai Chicken Quarter", price: 80, category: "Mains", inStock: true },
            { id: "chips", name: "Large Chips", price: 25, category: "Sides", inStock: true },
            { id: "pap-chakalaka", name: "Pap & Chakalaka", price: 30, category: "Sides", inStock: true },
            { id: "stoney", name: "Stoney Ginger Beer", price: 18, category: "Drinks", inStock: true },
          ],
        },
      },
    },
  });

  console.log("Seeded demo user: demo@dothost.co / dothost-demo");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
