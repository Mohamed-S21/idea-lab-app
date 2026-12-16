// Passwords: forgot password (email link), reset with the link, change when logged in.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { changePasswordLimiter, forgotPasswordLimiter } from "../middleware/rateLimits.js";
import { env } from "../config/env.js";
import { countResetEmailsToday, getEmailQuota, sendAndLog } from "../services/email.js";
import { resetPasswordEmail } from "../emails/templates.js";
import { AppError } from "../utils/AppError.js";
import { createValidator } from "../utils/validation.js";
import { hashPassword, checkPassword } from "../utils/passwords.js";
import { randomToken, sha256 } from "../utils/tokens.js";

export const passwordRouter = Router();

const RESET_LINK_MINUTES = 30;
// No new email while the last link is younger than this, still valid and unused.
const RESEND_AFTER_MINUTES = 5;
// At most this many links a day for one account.
const LINKS_PER_ACCOUNT_PER_DAY = 3;
const ONE_DAY = 24 * 60 * 60 * 1000;

// Creates a reset link for this email (if it has an active account) and emails it.
async function sendResetLink(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) return;

  // Limits per account, so someone who knows your email cannot fill your inbox
  // or use up the reset emails of the day (checked in the database,
  // so they still work after a server restart):
  // - one link at a time (no new email for 5 minutes while the last link still works);
  // - at most 3 links a day.
  const now = Date.now();
  const [recentLink, linksToday] = await Promise.all([
    prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        usedAt: null,
        expiresAt: { gt: new Date(now) },
        createdAt: { gte: new Date(now - RESEND_AFTER_MINUTES * 60 * 1000) },
      },
    }),
    prisma.passwordResetToken.count({ where: { userId: user.id, createdAt: { gte: new Date(now - ONE_DAY) } } }),
  ]);
  if (recentLink || linksToday >= LINKS_PER_ACCOUNT_PER_DAY) return;

  // Reset emails have their own daily cap, so they cannot use up the group emails,
  // and they stop when no email is left today.
  const [quota, resetsToday] = await Promise.all([getEmailQuota(), countResetEmailsToday()]);
  if (quota.remaining === 0 || resetsToday >= env.emailResetDailyLimit) {
    console.warn("Password reset not sent: daily email limit reached.");
    return;
  }

  const token = randomToken();
  // Only the newest link works: the older unused links are marked as used
  // (kept, so we can count the links of the day). Links older than a week are deleted.
  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date(now) } }),
    prisma.passwordResetToken.deleteMany({ where: { createdAt: { lt: new Date(now - 7 * ONE_DAY) } } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000),
      },
    }),
  ]);

  const { subject, text } = resetPasswordEmail(user, token);
  await sendAndLog({ kind: "PASSWORD_RESET", subject, audience: "1", messages: [{ to: user.email, subject, text }] });
}

// POST /api/auth/forgot-password { email }
passwordRouter.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
  const check = createValidator(req.body);
  const email = check.email("email");
  check.done();

  // The same answer, sent right away, whether the email has an account or not.
  // Answering before the work also keeps the answer time the same,
  // so nobody can use this form to find out who is a member.
  res.json({ ok: true });

  try {
    await sendResetLink(email);
  } catch (error) {
    console.error("Password reset email failed:", error.message);
  }
});

// POST /api/auth/reset-password { token, password }
passwordRouter.post("/reset-password", async (req, res) => {
  const check = createValidator(req.body);
  const token = check.string("token", { max: 200 });
  const password = check.password("password");
  check.done();

  const passwordHash = await hashPassword(password);
  const now = new Date();

  const changed = await prisma.$transaction(async (tx) => {
    const link = await tx.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!link || link.usedAt || link.expiresAt <= now) return false;

    // "usedAt: null" in the WHERE: if two requests use the same link at the same
    // moment, only one of them can mark it, so a link works only once.
    const marked = await tx.passwordResetToken.updateMany({
      where: { id: link.id, usedAt: null },
      data: { usedAt: now },
    });
    if (marked.count !== 1) return false;

    await tx.user.update({ where: { id: link.userId }, data: { passwordHash } });
    // A reset logs the account out everywhere (someone else may have been logged in).
    await tx.session.deleteMany({ where: { userId: link.userId } });
    return true;
  });

  if (!changed) {
    throw new AppError(400, "INVALID_RESET_LINK", "This link is invalid or has expired.");
  }
  res.json({ ok: true });
});

// PUT /api/auth/me/password { currentPassword, newPassword }
passwordRouter.put("/me/password", requireAuth, changePasswordLimiter, async (req, res) => {
  const check = createValidator(req.body);
  const currentPassword = check.string("currentPassword", { max: 200 });
  const newPassword = check.password("newPassword");
  check.done();

  if (!(await checkPassword(currentPassword, req.user.passwordHash))) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { currentPassword: "WRONG_PASSWORD" });
  }

  await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await hashPassword(newPassword) } });
  // Log out the other devices, but keep this one logged in.
  await prisma.session.deleteMany({ where: { userId: req.user.id, NOT: { sid: req.sessionID } } });
  res.json({ ok: true });
});
