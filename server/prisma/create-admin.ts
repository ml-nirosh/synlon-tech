import { stdin as input, stdout as output } from "node:process";
import readline from "node:readline/promises";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma.js";

async function main(): Promise<void> {
  const rl = readline.createInterface({ input, output });
  try {
    console.log("\n=== SynlonTek — Create Personal Admin Account ===\n");
    const name = (await rl.question("Admin Full Name: ")).trim();
    const email = (await rl.question("Admin Email: ")).trim().toLowerCase();
    const password = (await rl.question("Admin Password (min 8 chars): ")).trim();

    if (name.length < 2) throw new Error("Name must be at least 2 characters.");
    if (!email.includes("@")) throw new Error("Please enter a valid email address.");
    if (password.length < 8) throw new Error("Password must be at least 8 characters.");

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.user.upsert({
      where: { email },
      update: { name, passwordHash, role: "ADMIN" },
      create: { name, email, passwordHash, role: "ADMIN" },
      select: { id: true, name: true, email: true, role: true },
    });

    console.log(`\nAdmin account ready -> ${admin.name} (${admin.email}) [Role: ${admin.role}]`);
    console.log("Save these credentials in your private local notes (do NOT commit passwords to Git).\n");
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("\nFailed:", err instanceof Error ? err.message : err);
  process.exit(1);
});