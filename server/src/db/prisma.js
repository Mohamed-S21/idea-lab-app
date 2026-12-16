import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env.js";

function removeSslMode(url) {
  const parsed = new URL(url);
  parsed.searchParams.delete("sslmode");
  return parsed.toString();
}

const adapter = new PrismaPg({
  connectionString: removeSslMode(env.databaseUrl),
  ssl: { ca: readFileSync(env.databaseCaPath, "utf8") },
  max: 5,
  idleTimeoutMillis: 10_000,
  maxLifetimeSeconds: 300,
  keepAlive: true,
  connectionTimeoutMillis: 10_000,
});

export const prisma = new PrismaClient({ adapter });
