// Clean database seed script: sets up default tech categories without dummy accounts or demo products.

import { prisma } from "../src/config/prisma.js";

async function main(): Promise<void> {
  console.log("Cleaning old demo records and preparing clean tech categories...");

  // Remove old seeded demo orders, products, and demo accounts so you start 100% clean
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.user.deleteMany({
    where: {
      email: { in: ["admin@synlontech.lk", "demo@synlontech.lk"] },
    },
  });
  await prisma.category.deleteMany({});

  const categories = [
    { name: "Smartphones", slug: "smartphones" },
    { name: "Laptops", slug: "laptops" },
    { name: "Audio", slug: "audio" },
    { name: "Wearables", slug: "wearables" },
    { name: "Accessories", slug: "accessories" },
    { name: "Smart Home", slug: "smart-home" },
    { name: "Cameras", slug: "cameras" },
    { name: "Gaming", slug: "gaming" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: cat,
    });
  }

  console.log("Clean categories ready! No demo accounts or dummy products were created.");
  console.log("Next: Run 'npm run admin:create' to create your personal Admin account.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });