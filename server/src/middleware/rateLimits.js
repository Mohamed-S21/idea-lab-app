// Limits on sensitive routes, to slow down password guessing and spam accounts.
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Same error shape as the rest of the API.
function tooMany(req, res) {
  res.status(429).json({
    error: { code: "TOO_MANY_REQUESTS", message: "Too many attempts. Try again later." },
  });
}

// keyGenerator decides "who" is counted. By default: the IP address.
// ipKeyGenerator groups IPv6 addresses by network, so one attacker
// cannot get a new limit just by changing the end of their IPv6 address.
function limiter(limit, keyGenerator = (req) => ipKeyGenerator(req.ip)) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit, // max requests per key in the window
    keyGenerator,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: tooMany,
  });
}

// Counts per email address, whatever the IP. This protects one account
// even if the attacker uses many IP addresses.
function emailKey(req) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  return `email:${email}`;
}

// Login: two limits. Per IP (one machine trying many accounts)
// and per account (many machines trying one account).
export const loginLimiter = [limiter(30), limiter(10, emailKey)];
export const registerLimiter = limiter(5);
export const forgotPasswordLimiter = [limiter(5), limiter(3, emailKey)];
