// Creates the first admin, the real club activities and the club roles.
// Run with: npm run db:seed
// Registration never gives the ADMIN role, so the first admin must come from here.
// Safe to run twice: it never changes an existing password and never duplicates anything.
import bcrypt from "bcryptjs";
import { prisma } from "../src/db/prisma.js";
import { ACTIVITIES } from "./content/activities.js";
import { POSITIONS } from "./content/positions.js";

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!email || !password || password.length < 8) {
  console.error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ characters) in server/.env");
  process.exit(1);
}

// 1. The admin: the club president.
const passwordHash = await bcrypt.hash(password, 12);
let admin = await prisma.user.upsert({
  where: { email },
  create: { email, passwordHash, firstName: "Mohamed Saly", lastName: "SARR", role: "ADMIN" },
  update: { role: "ADMIN", isActive: true },
});
// An older seed used the placeholder name "Admin IDEA LAB": use the real name instead.
if (admin.firstName === "Admin") {
  admin = await prisma.user.update({
    where: { id: admin.id },
    data: { firstName: "Mohamed Saly", lastName: "SARR" },
  });
}
console.log(`Admin ready: ${admin.email} (id ${admin.id})`);

// 2. The real activities (only the ones not created yet, found by English title).
let created = 0;
for (const activity of ACTIVITIES) {
  const exists = await prisma.event.findFirst({ where: { titleEn: activity.titleEn } });
  if (!exists) {
    await prisma.event.create({ data: activity });
    created++;
  }
}
console.log(`Activities: ${created} created, ${ACTIVITIES.length - created} already there.`);

// 3. The club roles (closed: the admin opens them later).
created = 0;
for (const { heldByAdmin, ...position } of POSITIONS) {
  const exists = await prisma.position.findFirst({ where: { titleEn: position.titleEn } });
  if (!exists) {
    await prisma.position.create({ data: { ...position, holderId: heldByAdmin ? admin.id : null } });
    created++;
  }
}
console.log(`Club roles: ${created} created, ${POSITIONS.length - created} already there.`);

await prisma.$disconnect();
