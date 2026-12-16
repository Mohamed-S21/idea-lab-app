// Reads the environment variables once, checks the required ones,
// and exports them as one object so the rest of the code never reads process.env.
import { existsSync } from "node:fs";

// On my computer the values come from server/.env. On Render, from the dashboard.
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

// "client-bay-theta-44.vercel.app" -> "https://client-bay-theta-44.vercel.app".
// The links in emails and QR codes need the full address, and a forgotten
// "https://" in the dashboard must not break them. No "/" at the end.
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

  // How many proxies stand between the visitor and Express.
  // Measured online: Vercel -> Render's Cloudflare -> Render's internal proxy -> Express = 4.
  // On my computer the Vite proxy adds no X-Forwarded-For header, so 1 is fine.
  trustProxyHops: number("TRUST_PROXY_HOPS", isProduction ? 4 : 1),

  // Emails: "console" prints them in the terminal (my computer), "resend" really sends them.
  emailMode: process.env.EMAIL_MODE === "resend" ? "resend" : "console",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "DAUST IDEA LAB <onboarding@resend.dev>",
  // Resend free plan: 100 emails a day. Some are kept for password resets.
  emailDailyLimit: number("EMAIL_DAILY_LIMIT", 100),
  emailReservedForReset: number("EMAIL_RESERVED_FOR_RESET", 10),
  // At most this many reset emails a day, so a robot asking for resets
  // cannot use up the emails of the group emails.
  emailResetDailyLimit: number("EMAIL_RESET_DAILY_LIMIT", 30),

  // Supabase Storage (pictures and documents). The secret key never leaves the server.
  supabaseUrl: (process.env.SUPABASE_URL || "").replace(/\/$/, ""),
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY || "",
};

if (env.emailMode === "resend" && !env.resendApiKey) {
  throw new Error("EMAIL_MODE=resend needs RESEND_API_KEY.");
}

// A short or default secret would make the cookie signature easy to guess.
if (env.sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must be at least 32 characters long.");
}
