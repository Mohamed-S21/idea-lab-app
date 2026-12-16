import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { sessionMiddleware } from "./session/sessionMiddleware.js";
import { loadUser } from "./middleware/auth.js";
import { apiNotFound, errorHandler } from "./middleware/errors.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

app.set("trust proxy", env.trustProxyHops);
app.disable("x-powered-by");

app.use(cors({ origin: env.clientUrl, credentials: true }));

app.use(express.json({ limit: "100kb" }));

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
