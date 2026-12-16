import { Resend } from "resend";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";

const resend = env.emailMode === "resend" ? new Resend(env.resendApiKey) : null;

const BATCH_SIZE = 100;

export class EmailProviderError extends Error {}

function startOfTodayUtc() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}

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
    availableForGroup: Math.max(0, remaining - env.emailReservedForReset),
  };
}

export async function countResetEmailsToday() {
  const result = await prisma.emailLog.aggregate({
    _sum: { recipientCount: true },
    where: { mode: env.emailMode, kind: "PASSWORD_RESET", createdAt: { gte: startOfTodayUtc() } },
  });
  return result._sum.recipientCount ?? 0;
}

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
