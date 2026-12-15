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

// In production the request passes through Vercel and Render's proxy.
// This tells Express to trust the proxy, so it sees HTTPS and sends the "secure" cookie.
app.set("trust proxy", 1);
app.disable("x-powered-by"); // do not advertise that we use Express

// In development React normally calls through the Vite proxy (same origin).
// CORS is only for the case where the React app is opened from CLIENT_URL directly.
app.use(cors({ origin: env.clientUrl, credentials: true }));

app.use(express.json({ limit: "100kb" }));

// API answers are personal (they depend on who is logged in): never cache them.
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use("/api", sessionMiddleware);
app.use("/api", loadUser);
app.use("/api", apiRouter);
app.use("/api", apiNotFound);

app.use(errorHandler);
