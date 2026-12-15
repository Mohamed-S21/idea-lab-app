// Configuration for the Prisma CLI (migrate, generate, seed).
// Prisma does not read .env by itself, so we load it here when the file exists.
// On Render there is no .env file: the variables come from the dashboard.
import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
