// Checks the database connection: npm run db:test
// The connection uses TLS and checks the server certificate with the Supabase CA
// (see src/db/prisma.js). With a wrong or missing certificate, this script fails.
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
