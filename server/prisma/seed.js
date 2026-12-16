// Creates the first admin account and the real club activities. Run with: npm run db:seed
// Registration never gives the ADMIN role, so the first admin must come from here.
// Safe to run twice: it never changes an existing password and never duplicates an event.
import bcrypt from "bcryptjs";
import { prisma } from "../src/db/prisma.js";
import { ACTIVITIES } from "./content/activities.js";

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!email || !password || password.length < 8) {
  console.error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ characters) in server/.env");
  process.exit(1);
}

// 1. The admin
const passwordHash = await bcrypt.hash(password, 12);
const admin = await prisma.user.upsert({
  where: { email },
  create: { email, passwordHash, firstName: "Mohamed Saly", lastName: "SARR", role: "ADMIN" },
  update: { role: "ADMIN", isActive: true },
});
console.log(`Admin ready: ${admin.email} (id ${admin.id})`);

// 2. The real activities (only the ones not created yet, found by English title)
let created = 0;
for (const activity of ACTIVITIES) {
  const exists = await prisma.event.findFirst({ where: { titleEn: activity.titleEn } });
  if (!exists) {
    await prisma.event.create({ data: activity });
    created++;
  }
}
console.log(`Activities: ${created} created, ${ACTIVITIES.length - created} already there.`);

await prisma.$disconnect();
