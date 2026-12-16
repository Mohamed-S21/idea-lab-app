import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

function tooMany(req, res) {
  res.status(429).json({
    error: { code: "TOO_MANY_REQUESTS", message: "Too many attempts. Try again later." },
  });
}

function ipKey(req) {
  return ipKeyGenerator(req.ip);
}

function emailOf(req) {
  return typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
}

function limiter(limit, keyGenerator, { onlyFailures = false, windowMs = FIFTEEN_MINUTES } = {}) {
  return rateLimit({
    windowMs,
    limit,
    keyGenerator,
    skipSuccessfulRequests: onlyFailures,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: tooMany,
  });
}

export const loginLimiter = [
  limiter(100, ipKey, { onlyFailures: true }),
  limiter(10, (req) => `${ipKey(req)}|${emailOf(req)}`, { onlyFailures: true }),
  limiter(50, (req) => `email:${emailOf(req)}`, { onlyFailures: true, windowMs: ONE_HOUR }),
];

export const registerLimiter = limiter(100, ipKey, { windowMs: ONE_HOUR });

export const forgotPasswordLimiter = [
  limiter(20, ipKey),
  limiter(3, (req) => `email:${emailOf(req)}`),
];

export const changePasswordLimiter = limiter(10, (req) => `user:${req.user?.id}`, { onlyFailures: true });
