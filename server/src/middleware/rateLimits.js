// Limits on sensitive routes, to slow down password guessing and spam.
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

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
function limiter(limit, keyGenerator, { onlyFailures = false, windowMs = FIFTEEN_MINUTES } = {}) {
  return rateLimit({
    windowMs,
    limit, // max requests per key in the window
    keyGenerator,
    skipSuccessfulRequests: onlyFailures,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: tooMany,
  });
}

// On campus, all students on the DAUST Wi-Fi share ONE public IP address.
// So the limits per IP are high enough for an event day (dozens of people),
// and the strict limits are per account.

// Login, three limits that count only FAILED attempts:
// - per IP: one network trying many accounts (high: the campus shares one IP);
// - per IP + email: one machine trying one account (low limit);
// - per email alone: many machines trying one account. This limit is high
//   (50 per hour) on purpose: a low one would let anyone block YOUR login
//   just by typing your email with wrong passwords.
export const loginLimiter = [
  limiter(100, ipKey, { onlyFailures: true }),
  limiter(10, (req) => `${ipKey(req)}|${emailOf(req)}`, { onlyFailures: true }),
  limiter(50, (req) => `email:${emailOf(req)}`, { onlyFailures: true, windowMs: ONE_HOUR }),
];

// 100 new accounts per hour from one IP: enough for a whole event on the campus Wi-Fi,
// but it still stops a robot that creates thousands of fake accounts.
export const registerLimiter = limiter(100, ipKey, { windowMs: ONE_HOUR });

// Forgot password, per 15 minutes:
// - per email: 3, so nobody can flood one inbox with reset emails;
// - per IP: 20, enough for the shared campus Wi-Fi, but a robot cannot
//   use up our 100 emails a day (and unknown emails send nothing).
export const forgotPasswordLimiter = [
  limiter(20, ipKey),
  limiter(3, (req) => `email:${emailOf(req)}`),
];

// Change password: 10 wrong "current password" per account in 15 minutes,
// so a stolen session cannot be used to guess the password.
export const changePasswordLimiter = limiter(10, (req) => `user:${req.user?.id}`, { onlyFailures: true });
