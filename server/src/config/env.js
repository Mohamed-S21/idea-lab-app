import { existsSync } from "node:fs";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name} (see server/.env.example)`);
  }
  return value;
}

function number(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const isProduction = process.env.NODE_ENV === "production";

function siteUrl(value) {
  const url = (value || "http://localhost:5173").trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(url) ? url : `${isProduction ? "https" : "http"}://${url}`;
}

export const env = {
  isProduction,
  port: number("PORT", 4000),
  clientUrl: siteUrl(process.env.CLIENT_URL),

  databaseUrl: required("DATABASE_URL"),
  databaseCaPath: process.env.DATABASE_CA_PATH || "./certs/supabase-ca.crt",

  sessionSecret: required("SESSION_SECRET"),
  sessionMinutes: number("SESSION_MINUTES", 120),

  trustProxyHops: number("TRUST_PROXY_HOPS", isProduction ? 4 : 1),

  emailMode: process.env.EMAIL_MODE === "resend" ? "resend" : "console",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "DAUST IDEA LAB <onboarding@resend.dev>",
  emailDailyLimit: number("EMAIL_DAILY_LIMIT", 100),
  emailReservedForReset: number("EMAIL_RESERVED_FOR_RESET", 10),
  emailResetDailyLimit: number("EMAIL_RESET_DAILY_LIMIT", 30),

  supabaseUrl: (process.env.SUPABASE_URL || "").replace(/\/$/, ""),
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY || "",
};

if (env.emailMode === "resend" && !env.resendApiKey) {
  throw new Error("EMAIL_MODE=resend needs RESEND_API_KEY.");
}

if (env.sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must be at least 32 characters long.");
}
