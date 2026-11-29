/**
 * Seed a realistic demo store so the dashboard and widget can be explored
 * immediately after `bun run db:push && bun run db:seed`.
 */
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  {
    externalId: "sku-1001",
    title: "Aurora Wireless Headphones",
    description: "Studio-grade 40mm drivers, 40-hour battery, adaptive noise cancellation, and memory-foam earcups. The pair our customers call 'the end of bad commuting'.",
    price: 289,
    compareAtPrice: 349,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
    url: "/products/aurora-headphones",
    categories: ["Audio", "Best Sellers"],
    tags: ["noise-cancelling", "wireless", "premium"],
    stock: 24,
    rating: 4.8,
    reviewCount: 1247,
    featured: true,
  },
  {
    externalId: "sku-1002",
    title: "Nimbus Travel Backpack 28L",
    description: "A weatherproof carry-on with a dedicated laptop vault, magnetic buckles, and a hidden passport pocket. Built for people who never check a bag.",
    price: 189,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80",
    url: "/products/nimbus-backpack",
    categories: ["Travel", "Accessories"],
    tags: ["waterproof", "carry-on", "laptop"],
    stock: 61,
    rating: 4.7,
    reviewCount: 892,
    featured: true,
  },
  {
    externalId: "sku-1003",
    title: "Solstice Desk Lamp",
    description: "Flicker-free, warm-to-cool tunable light with a wireless charging base and a touch dimmer. Designed for 6am deep work sessions.",
    price: 129,
    compareAtPrice: 159,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80",
    url: "/products/solstice-lamp",
    categories: ["Home", "Workspace"],
    tags: ["lighting", "desk", "charging"],
    stock: 8,
    rating: 4.6,
    reviewCount: 431,
  },
  {
    externalId: "sku-1004",
    title: "Meridian Mechanical Keyboard",
    description: "Hot-swappable switches, a brushed aluminium frame, and a whisper-quiet linear feel. Typing feels like an upgrade you didn't know you needed.",
    price: 219,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80",
    url: "/products/meridian-keyboard",
    categories: ["Workspace", "Tech"],
    tags: ["mechanical", "hot-swappable", "aluminium"],
    stock: 17,
    rating: 4.9,
    reviewCount: 2104,
    featured: true,
  },
  {
    externalId: "sku-1005",
    title: "Terra Ceramic Pour-Over Set",
    description: "Hand-glazed dripper and carafe with a reusable stainless filter. Makes a restaurant-grade cup in four minutes, no paper filters required.",
    price: 79,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80",
    url: "/products/terra-pour-over",
    categories: ["Kitchen", "Coffee"],
    tags: ["ceramic", "coffee", "handmade"],
    stock: 35,
    rating: 4.7,
    reviewCount: 618,
  },
  {
    externalId: "sku-1006",
    title: "Atlas Everyday Watch",
    description: "Sapphire crystal, a 42mm titanium case, and a movement rated to 100m. Quietly premium enough for both the boardroom and the trail.",
    price: 449,
    compareAtPrice: 529,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=600&q=80",
    url: "/products/atlas-watch",
    categories: ["Accessories", "Best Sellers"],
    tags: ["titanium", "sapphire", "gift"],
    stock: 6,
    rating: 4.9,
    reviewCount: 1533,
    featured: true,
  },
  {
    externalId: "sku-1007",
    title: "Cascade Rain Shell",
    description: "A 3-layer waterproof shell that packs into its own pocket. The last jacket you'll buy before the weather changes its mind.",
    price: 239,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=600&q=80",
    url: "/products/cascade-rain-shell",
    categories: ["Apparel", "Outdoor"],
    tags: ["waterproof", "lightweight", "packable"],
    stock: 12,
    rating: 4.5,
    reviewCount: 377,
  },
  {
    externalId: "sku-1008",
    title: "Halo Portable Speaker",
    description: "360° sound with a bass radiator that somehow fits in a coffee mug. IP67 rated, so pool parties and rain are both fine.",
    price: 99,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&q=80",
    url: "/products/halo-speaker",
    categories: ["Audio", "Travel"],
    tags: ["portable", "waterproof", "bluetooth"],
    stock: 88,
    rating: 4.6,
    reviewCount: 2044,
  },
  {
    externalId: "sku-1009",
    title: "Lumen Smart Notebook",
    description: "Write on paper, sync to the cloud. Reusable for a year, with a companion app that turns scribbles into searchable tasks.",
    price: 59,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600&q=80",
    url: "/products/lumen-notebook",
    categories: ["Workspace", "Stationery"],
    tags: ["smart", "reusable", "productivity"],
    stock: 140,
    rating: 4.4,
    reviewCount: 289,
  },
  {
    externalId: "sku-1010",
    title: "Vista Polarised Sunglasses",
    description: "Handmade acetate frames with polarised lenses that cut glare without dulling colour. Comes with a leather case that looks better than most bags.",
    price: 159,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600&q=80",
    url: "/products/vista-sunglasses",
    categories: ["Accessories", "Outdoor"],
    tags: ["polarised", "acetate", "summer"],
    stock: 22,
    rating: 4.7,
    reviewCount: 766,
  },
  {
    externalId: "sku-1011",
    title: "Ember Weighted Blanket 15lb",
    description: "Glass beads, breathable cotton, and a quiet quilted finish. The closest thing to a hug that doesn't require another person.",
    price: 139,
    compareAtPrice: 179,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    url: "/products/ember-blanket",
    categories: ["Home", "Wellness"],
    tags: ["weighted", "sleep", "cotton"],
    stock: 19,
    rating: 4.8,
    reviewCount: 1102,
  },
  {
    externalId: "sku-1012",
    title: "Summit Insulated Bottle 750ml",
    description: "Keeps coffee hot for 12 hours and water cold for 24. Vacuum-sealed stainless steel with a lid you can actually drink from while driving.",
    price: 45,
    currency: "USD",
    imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80",
    url: "/products/summit-bottle",
    categories: ["Outdoor", "Kitchen"],
    tags: ["insulated", "stainless", "travel"],
    stock: 210,
    rating: 4.6,
    reviewCount: 3201,
  },
];

async function main() {
  const apiKey = process.env.DEMO_API_KEY ?? "mira_demo_key";
  const apiKeyHash = createHash("sha256").update(apiKey).digest("hex");

  const tenant = await prisma.tenant.upsert({
    where: { slug: "demo" },
    update: {},
    create: {
      slug: "demo",
      name: "Northstar Supply Co.",
      domain: "northstar.example.com",
      plan: "GROWTH",
      status: "ACTIVE",
      brandName: "Mira",
      apiKeyHash,
      branding: {
        primaryColor: "#7C5CFC",
        accentColor: "#22D3EE",
        avatar: "🤖",
        greeting: "Hi! I'm Mira. Looking for something specific today?",
        personality: "Warm, concise, and genuinely helpful — like a brilliant friend who knows the catalogue inside out.",
        position: "bottom-right",
        autoMinimize: true,
      },
      settings: {
        techniques: ["SOCIAL_PROOF", "SCARCITY", "FUTURE_PACING", "LOSS_AVERSION"],
        currency: "USD",
        requireConsent: true,
      },
    },
  });

  for (const product of products) {
    await prisma.product.upsert({
      where: { tenantId_externalId: { tenantId: tenant.id, externalId: product.externalId } },
      update: product,
      create: { ...product, tenantId: tenant.id, active: true },
    });
  }

  const customer = await prisma.customer.upsert({
    where: { tenantId_externalId: { tenantId: tenant.id, externalId: "demo-customer-1" } },
    update: {},
    create: {
      tenantId: tenant.id,
      externalId: "demo-customer-1",
      email: "alex@example.com",
      name: "Alex Morgan",
      metadata: { source: "seed" },
    },
  });

  await prisma.conversation.upsert({
    where: { tenantId_sessionId: { tenantId: tenant.id, sessionId: "demo-session" } },
    update: {},
    create: {
      tenantId: tenant.id,
      sessionId: "demo-session",
      customerId: customer.id,
      consent: "EXPLICIT",
      budget: 500,
      spent: 0,
      buyingStyle: { decisiveness: 0.6, priceSensitivity: 0.4, interests: ["audio", "travel"] },
      summary: "Returning shopper interested in audio gear and travel accessories.",
    },
  });

  console.log(`✅ Seeded tenant "${tenant.slug}" (${tenant.id}) with ${products.length} products.`);
  console.log(`   Demo widget API key: ${apiKey}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
