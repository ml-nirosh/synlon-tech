// CLI helper to create a new ADMIN account or promote an existing user to ADMIN.
// Usage: npx tsx prisma/set-admin.ts "email@domain.com" "Full Name" "StrongPassword123"

import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma.js";

async function main(): Promise<void> {
  const [, , rawEmail, rawName, rawPassword] = process.argv;
  const email = rawEmail?.trim().toLowerCase();

  if (!email || !email.includes("@")) {
    console.error('Usage (promote existing user): npx tsx prisma/set-admin.ts "you@email.com"');
    console.error('Usage (create new admin):      npx tsx prisma/set-admin.ts "you@email.com" "Your Name" "YourPassword123"');
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true } });

  if (existing && !rawPassword) {
    const updated = await prisma.user.update({
      where: { email },
      data: { role: "ADMIN" },
      select: { name: true, email: true, role: true },
    });
    console.log(`SUCCESS -> Promoted to ADMIN: ${updated.name} (${updated.email})`);
    return;
  }

  const name = rawName?.trim() || existing?.name || "Synlon Admin";
  const password = rawPassword?.trim();
  if (!password || password.length < 8) {
    console.error("User not found yet. Provide Name & Password (min 8 chars) to create a new Admin.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role: "ADMIN" },
    create: { name, email, passwordHash, role: "ADMIN" },
    select: { name: true, email: true, role: true },
  });
  console.log(`SUCCESS -> Admin Ready: ${admin.name} (${admin.email}) [Role: ${admin.role}]`);
}

main()
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });