// Accounts: register, log in, log out, who am I.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimits.js";
import { SESSION_COOKIE_NAME } from "../session/sessionMiddleware.js";
import { startSession, endSession } from "../session/sessionHelpers.js";
import { AppError } from "../utils/AppError.js";
import { createValidator } from "../utils/validation.js";
import { toPublicUser } from "../utils/users.js";
import { readProfileInput } from "../utils/profile.js";
import { hashPassword, checkPassword, DUMMY_HASH } from "../utils/passwords.js";
import { isValidUnsubscribeSignature } from "../utils/tokens.js";

export const authRouter = Router();

function readLanguage(value) {
  return value === "FR" ? "FR" : "EN";
}

// POST /api/auth/register
// Never reads a "role" field: every new account is a MEMBER.
authRouter.post("/register", registerLimiter, async (req, res) => {
  const check = createValidator(req.body);
  const firstName = check.string("firstName", { max: 60 });
  const lastName = check.string("lastName", { max: 60 });
  const email = check.email("email");
  const password = check.password("password");
  check.done();

  // Check first: a failed INSERT would still use up a number of the id sequence,
  // and the member codes (IDL-0003...) would get gaps.
  const emailTaken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (emailTaken) {
    throw new AppError(409, "EMAIL_TAKEN", "An account already uses this email.", {
      email: "EMAIL_TAKEN",
    });
  }

  const passwordHash = await hashPassword(password);
  let user;
  try {
    user = await prisma.user.create({
      data: { firstName, lastName, email, passwordHash, language: readLanguage(req.body.language) },
    });
  } catch (error) {
    // Still possible if two people register the same email at the same moment.
    if (error.code === "P2002") {
      throw new AppError(409, "EMAIL_TAKEN", "An account already uses this email.", {
        email: "EMAIL_TAKEN",
      });
    }
    throw error;
  }

  await startSession(req, user.id);
  res.status(201).json({ user: toPublicUser(user) });
});

// POST /api/auth/login
authRouter.post("/login", loginLimiter, async (req, res) => {
  const check = createValidator(req.body);
  const email = check.email("email");
  const password = check.string("password", { max: 200 });
  check.done();

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await checkPassword(password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for "unknown email" and "wrong password".
  if (!user || !passwordOk) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Wrong email or password.");
  }
  if (!user.isActive) {
    throw new AppError(403, "ACCOUNT_DISABLED", "This account has been deactivated.");
  }

  await startSession(req, user.id);
  res.json({ user: toPublicUser(user) });
});

// POST /api/auth/logout
authRouter.post("/logout", async (req, res) => {
  await endSession(req);
  res.clearCookie(SESSION_COOKIE_NAME);
  res.json({ ok: true });
});

// GET /api/auth/me -> the logged-in user, or null for a visitor.
// Returns 200 in both cases: React calls it at startup to know who is there.
authRouter.get("/me", (req, res) => {
  res.json({ user: req.user ? toPublicUser(req.user) : null });
});

// PUT /api/auth/me/profile -> major, semester, area of interest and
// the choice to appear on the public Team page. All optional.
authRouter.put("/me/profile", requireAuth, async (req, res) => {
  const data = readProfileInput(req.body);
  const user = await prisma.user.update({ where: { id: req.user.id }, data });
  res.json({ user: toPublicUser(user) });
});

// PUT /api/auth/me/language -> saves the EN/FR choice of a logged-in user.
authRouter.put("/me/language", requireAuth, async (req, res) => {
  const check = createValidator(req.body);
  const language = check.oneOf("language", ["EN", "FR"]);
  check.done();

  const user = await prisma.user.update({ where: { id: req.user.id }, data: { language } });
  res.json({ user: toPublicUser(user) });
});

// PUT /api/auth/me/email-preferences -> { emailOptOut: true } stops the group emails.
authRouter.put("/me/email-preferences", requireAuth, async (req, res) => {
  const check = createValidator(req.body);
  const emailOptOut = check.boolean("emailOptOut");
  check.done();

  const user = await prisma.user.update({ where: { id: req.user.id }, data: { emailOptOut } });
  res.json({ user: toPublicUser(user) });
});

// POST /api/auth/unsubscribe { userId, signature } -> from the link at the bottom
// of a group email. No login needed: the signature proves the link is ours.
// A POST (not a simple GET link) because some mail apps open links by themselves.
authRouter.post("/unsubscribe", async (req, res) => {
  const userId = Number(req.body?.userId);
  if (!Number.isInteger(userId) || userId <= 0 || !isValidUnsubscribeSignature(userId, req.body?.signature)) {
    throw new AppError(400, "INVALID_LINK", "This link is invalid.");
  }
  await prisma.user.updateMany({ where: { id: userId }, data: { emailOptOut: true } });
  res.json({ ok: true });
});
