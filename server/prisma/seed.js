// Creates the first admin account. Run with: npm run db:seed
// Registration never gives the ADMIN role, so the first admin must come from here.
// Safe to run twice: it updates the role but never changes an existing password.
import bcrypt from "bcryptjs";
import { prisma } from "../src/db/prisma.js";

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!email || !password || password.length < 8) {
  console.error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ characters) in server/.env");
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);

const admin = await prisma.user.upsert({
  where: { email },
  create: { email, passwordHash, firstName: "Admin", lastName: "IDEA LAB", role: "ADMIN" },
  update: { role: "ADMIN", isActive: true },
});

console.log(`Admin ready: ${admin.email} (id ${admin.id})`);
await prisma.$disconnect();
