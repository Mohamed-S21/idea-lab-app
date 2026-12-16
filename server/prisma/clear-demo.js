// Deletes ALL demo data: npm run db:demo:clear
// Only accounts with isDemo = true are deleted. Their sessions, applications and
// registrations go with them (onDelete: Cascade in the schema). Real data is not touched.
import { prisma } from "../src/db/prisma.js";

const { count } = await prisma.user.deleteMany({ where: { isDemo: true } });
console.log(`Deleted ${count} demo members and their data.`);
await prisma.$disconnect();
