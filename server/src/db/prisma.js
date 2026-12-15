// The single Prisma client used by the whole server.
// Prisma 7 talks to Postgres through a "driver adapter": here PrismaPg (the "pg" driver).
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env.js";

// We remove "sslmode" from the URL. If it stays, the pg driver applies its own
// TLS settings from the URL and ignores the "ssl" object below.
function removeSslMode(url) {
  const parsed = new URL(url);
  parsed.searchParams.delete("sslmode");
  return parsed.toString();
}

const adapter = new PrismaPg({
  connectionString: removeSslMode(env.databaseUrl),
  // The Supabase CA certificate: the driver checks that the server's certificate
  // is really signed by Supabase (protection against a fake server).
  ssl: { ca: readFileSync(env.databaseCaPath, "utf8") },
  // Small pool: the free Supabase pooler accepts few connections.
  max: 5,
});

export const prisma = new PrismaClient({ adapter });
