// Limits on sensitive routes, to slow down password guessing and spam accounts.
import { rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function limiter(limit) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit, // max requests per IP address in the window
    standardHeaders: "draft-8",
    legacyHeaders: false,
    // Same error shape as the rest of the API.
    handler: (req, res) => {
      res.status(429).json({
        error: { code: "TOO_MANY_REQUESTS", message: "Too many attempts. Try again later." },
      });
    },
  });
}

export const loginLimiter = limiter(10);
export const registerLimiter = limiter(5);
export const forgotPasswordLimiter = limiter(5);
