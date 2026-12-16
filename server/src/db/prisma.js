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
  // The Supabase pooler sometimes closes connections that are idle or old, and a
  // request that reused one failed with "Server has closed the connection".
  // So we close idle connections ourselves after 10 s, replace every connection
  // after 5 minutes, and send TCP keep-alive packets so the network keeps them open.
  idleTimeoutMillis: 10_000,
  maxLifetimeSeconds: 300,
  keepAlive: true,
  connectionTimeoutMillis: 10_000,
});

export const prisma = new PrismaClient({ adapter });
