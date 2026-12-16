import { prisma } from "../src/db/prisma.js";

const { count } = await prisma.user.deleteMany({ where: { isDemo: true } });
console.log(`Deleted ${count} demo members and their data.`);
await prisma.$disconnect();
