// Admin: group emails to members, with a preview, a confirmation, the daily
// limit and a log. Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { createValidator } from "../../utils/validation.js";
import { EmailProviderError, getEmailQuota, sendAndLog } from "../../services/email.js";
import { groupEmail } from "../../emails/templates.js";

export const adminEmailsRouter = Router();

// ALL_MEMBERS = every active member; EVENT = people registered to one event;
// ADMINS = the admins only (useful to test an email on yourself first).
const AUDIENCES = ["ALL_MEMBERS", "EVENT", "ADMINS"];

function readEmailInput(body) {
  const check = createValidator(body);
  const subject = check.string("subject", { max: 150 });
  const message = check.string("message", { max: 5000 });
  const audience = check.oneOf("audience", AUDIENCES);
  const eventId = audience === "EVENT" ? check.integer("eventId", { min: 1 }) : null;
  check.done();
  return { subject, message, audience, eventId };
}

// Never emailed: deactivated accounts, members who unsubscribed,
// and demo accounts (their addresses are fake).
function findRecipients({ audience, eventId }) {
  const where = { isActive: true, emailOptOut: false, isDemo: false };
  if (audience === "ADMINS") where.role = "ADMIN";
  if (audience === "EVENT") where.registrations = { some: { eventId, status: "REGISTERED" } };
  return prisma.user.findMany({
    where,
    select: { id: true, email: true, firstName: true, language: true },
    orderBy: { id: "asc" },
  });
}

function audienceLabel({ audience, eventId }) {
  return audience === "EVENT" ? `EVENT:${eventId}` : audience;
}

// GET /api/admin/emails -> today's limit and the last 50 sendings
adminEmailsRouter.get("/", async (req, res) => {
  const [quota, log] = await Promise.all([
    getEmailQuota(),
    prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { sentBy: { select: { firstName: true, lastName: true } } },
    }),
  ]);
  res.json({
    quota,
    log: log.map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      mode: entry.mode,
      subject: entry.subject,
      audience: entry.audience,
      recipientCount: entry.recipientCount,
      status: entry.status,
      errorMessage: entry.errorMessage,
      sentBy: entry.sentBy ? `${entry.sentBy.firstName} ${entry.sentBy.lastName}` : null,
      createdAt: entry.createdAt,
    })),
  });
});

// POST /api/admin/emails/preview -> what the email looks like and how many people get it.
// Sends nothing.
adminEmailsRouter.post("/preview", async (req, res) => {
  const input = readEmailInput(req.body);
  const [recipients, quota] = await Promise.all([findRecipients(input), getEmailQuota()]);
  // The preview is the email as the admin would receive it.
  const example = groupEmail(req.user, input.subject, input.message);
  res.json({
    recipientCount: recipients.length,
    quota,
    canSend: recipients.length > 0 && recipients.length <= quota.availableForGroup,
    preview: { subject: example.subject, text: example.text },
  });
});

// POST /api/admin/emails { subject, message, audience, eventId?, confirm: true }
adminEmailsRouter.post("/", async (req, res) => {
  const input = readEmailInput(req.body);
  // The admin must have seen the preview and clicked "Send".
  if (req.body?.confirm !== true) {
    throw new AppError(400, "CONFIRMATION_REQUIRED", "Please confirm before sending.");
  }

  const [recipients, quota] = await Promise.all([findRecipients(input), getEmailQuota()]);
  if (recipients.length === 0) {
    throw new AppError(400, "NO_RECIPIENTS", "Nobody would receive this email.");
  }
  // Refuse the whole email rather than send it to only part of the group.
  if (recipients.length > quota.availableForGroup) {
    throw new AppError(409, "EMAIL_QUOTA_EXCEEDED", "Not enough emails left today.", {
      recipientCount: recipients.length,
      available: quota.availableForGroup,
    });
  }

  try {
    const sent = await sendAndLog({
      kind: "GROUP",
      subject: input.subject,
      audience: audienceLabel(input),
      messages: recipients.map((user) => groupEmail(user, input.subject, input.message)),
      sentById: req.user.id,
    });
    res.status(201).json({ sent, quota: await getEmailQuota() });
  } catch (error) {
    if (error instanceof EmailProviderError) {
      // Example: without a verified domain, Resend only delivers to the account owner.
      throw new AppError(502, "EMAIL_PROVIDER_ERROR", error.message, { delivered: error.delivered ?? 0 });
    }
    throw error;
  }
});
