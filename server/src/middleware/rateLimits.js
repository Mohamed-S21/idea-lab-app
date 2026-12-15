// Limits on sensitive routes, to slow down password guessing and spam.
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Same error shape as the rest of the API.
function tooMany(req, res) {
  res.status(429).json({
    error: { code: "TOO_MANY_REQUESTS", message: "Too many attempts. Try again later." },
  });
}

// ipKeyGenerator groups IPv6 addresses by network, so an attacker cannot get
// a new limit just by changing the end of their IPv6 address.
function ipKey(req) {
  return ipKeyGenerator(req.ip);
}

function emailOf(req) {
  return typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
}

// keyGenerator decides "who" is counted.
// onlyFailures: a successful login does not use up the limit.
function limiter(limit, keyGenerator, { onlyFailures = false } = {}) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit, // max requests per key in the window
    keyGenerator,
    skipSuccessfulRequests: onlyFailures,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: tooMany,
  });
}

// Login, two limits that count only FAILED attempts:
// - per IP: one machine trying many accounts;
// - per IP + email: one machine trying one account.
// We do not count per email alone: otherwise anyone could block YOUR login
// by typing your email 10 times with a wrong password.
export const loginLimiter = [
  limiter(30, ipKey, { onlyFailures: true }),
  limiter(10, (req) => `${ipKey(req)}|${emailOf(req)}`, { onlyFailures: true }),
];

export const registerLimiter = limiter(5, ipKey);

// Forgot password: per IP, and per email so nobody can flood one inbox
// (and our 100 emails a day) with reset emails.
export const forgotPasswordLimiter = [
  limiter(5, ipKey),
  limiter(3, (req) => `email:${emailOf(req)}`),
];
