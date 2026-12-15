// Settings of the session cookie.
import session from "express-session";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";
import { PrismaSessionStore } from "./PrismaSessionStore.js";

const ttlMs = env.sessionMinutes * 60 * 1000;

export const SESSION_COOKIE_NAME = "idealab.sid";

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  secret: env.sessionSecret, // signs the cookie so nobody can forge a session id
  store: new PrismaSessionStore(prisma, { ttlMs }),
  resave: false, // do not save a session that did not change
  saveUninitialized: false, // no cookie for visitors who never log in
  rolling: true, // each request restarts the timeout: 2 hours of inactivity = logged out
  cookie: {
    httpOnly: true, // JavaScript in the page cannot read the cookie (protects against XSS theft)
    sameSite: "lax", // the cookie is not sent by forms posted from other sites (CSRF)
    secure: env.isProduction, // HTTPS only in production
    maxAge: ttlMs,
  },
});
