import { prisma } from "../src/db/prisma.js";

try {
  const [info] = await prisma.$queryRaw`SELECT version() AS version, now() AS time`;
  console.log("Connected to:", info.version.split(" ").slice(0, 2).join(" "));
  console.log("Database time:", info.time.toISOString());
} catch (error) {
  console.error("Database connection failed:", error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
