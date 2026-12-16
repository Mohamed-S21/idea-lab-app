import session from "express-session";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";
import { PrismaSessionStore } from "./PrismaSessionStore.js";

const ttlMs = env.sessionMinutes * 60 * 1000;

export const SESSION_COOKIE_NAME = "idealab.sid";

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  secret: env.sessionSecret,
  store: new PrismaSessionStore(prisma, { ttlMs }),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    maxAge: ttlMs,
  },
});
