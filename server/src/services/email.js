// Sends emails and keeps the count of the emails sent today.
// EMAIL_MODE=console prints them in the terminal; EMAIL_MODE=resend really sends them.
import { Resend } from "resend";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";

const resend = env.emailMode === "resend" ? new Resend(env.resendApiKey) : null;

// Resend accepts at most 100 emails in one batch call.
const BATCH_SIZE = 100;

// Thrown when Resend refuses an email. Its message is shown to the admin.
export class EmailProviderError extends Error {}

// Resend counts its daily limit per UTC day.
function startOfTodayUtc() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}

// How many emails are left today. recipientCount in the log is the number of
// emails really delivered, so failed sendings do not use up the limit.
export async function getEmailQuota() {
  const result = await prisma.emailLog.aggregate({
    _sum: { recipientCount: true },
    where: { mode: env.emailMode, createdAt: { gte: startOfTodayUtc() } },
  });
  const sentToday = result._sum.recipientCount ?? 0;
  const remaining = Math.max(0, env.emailDailyLimit - sentToday);
  return {
    mode: env.emailMode,
    dailyLimit: env.emailDailyLimit,
    sentToday,
    remaining,
    reservedForReset: env.emailReservedForReset,
    // A group email may only use what is left after the reserve for password resets.
    availableForGroup: Math.max(0, remaining - env.emailReservedForReset),
  };
}

// How many password reset emails were sent today.
export async function countResetEmailsToday() {
  const result = await prisma.emailLog.aggregate({
    _sum: { recipientCount: true },
    where: { mode: env.emailMode, kind: "PASSWORD_RESET", createdAt: { gte: startOfTodayUtc() } },
  });
  return result._sum.recipientCount ?? 0;
}

// messages: [{ to, subject, text, headers? }]. Returns how many were delivered.
// On a Resend refusal, throws an EmailProviderError with .delivered set.
async function deliver(messages) {
  if (env.emailMode === "console") {
    for (const message of messages) {
      console.log(`\n----- EMAIL to ${message.to} -----\nSubject: ${message.subject}\n\n${message.text}\n----- end of email -----`);
    }
    return messages.length;
  }

  let delivered = 0;
  for (let start = 0; start < messages.length; start += BATCH_SIZE) {
    const batch = messages.slice(start, start + BATCH_SIZE).map((message) => ({ from: env.emailFrom, ...message }));
    // The Resend SDK does not throw: it returns { data, error }.
    const { error } = await resend.batch.send(batch);
    if (error) {
      const failure = new EmailProviderError(error.message || "The email provider refused the email.");
      failure.delivered = delivered;
      throw failure;
    }
    delivered += batch.length;
  }
  return delivered;
}

// Sends the messages and writes one line in the email log, success or not.
export async function sendAndLog({ kind, subject, audience = "", messages, sentById = null }) {
  const entry = { kind, mode: env.emailMode, subject, audience, sentById };
  try {
    const delivered = await deliver(messages);
    await prisma.emailLog.create({ data: { ...entry, recipientCount: delivered, status: "SENT" } });
    return delivered;
  } catch (error) {
    await prisma.emailLog.create({
      data: {
        ...entry,
        recipientCount: error.delivered ?? 0,
        status: "FAILED",
        errorMessage: String(error.message).slice(0, 500),
      },
    });
    throw error;
  }
}
