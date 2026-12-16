// Builds the Express application: middlewares in order, then the routes.
// (index.js starts it. Keeping them apart makes the app easy to test.)
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { sessionMiddleware } from "./session/sessionMiddleware.js";
import { loadUser } from "./middleware/auth.js";
import { apiNotFound, errorHandler } from "./middleware/errors.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

// In production the request passes through several proxies (Vercel, then Render).
// Each proxy adds the address it received the request from to X-Forwarded-For.
// Trusting exactly that many hops gives Express:
// - the real visitor IP in req.ip (used by the rate limits),
// - HTTPS in req.protocol, so the "secure" cookie is sent.
app.set("trust proxy", env.trustProxyHops);
app.disable("x-powered-by"); // do not advertise that we use Express

// In development React normally calls through the Vite proxy (same origin).
// CORS is only for the case where the React app is opened from CLIENT_URL directly.
app.use(cors({ origin: env.clientUrl, credentials: true }));

app.use(express.json({ limit: "100kb" }));

// API answers are personal (they depend on who is logged in): never cache them.
// The other headers are small protections every answer gets:
// - nosniff: the browser must trust our Content-Type (a JSON is never run as a script);
// - no-referrer: our URLs (with ids or tokens) are never sent to other sites;
// - DENY: no other site can show our pages inside a frame (clickjacking).
app.use("/api", (req, res, next) => {
  res.set({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
  });
  next();
});

app.use("/api", sessionMiddleware);
app.use("/api", loadUser);
app.use("/api", apiRouter);
app.use("/api", apiNotFound);

app.use(errorHandler);
