import QRCode from "qrcode";
import { randomBytes } from "node:crypto";
import { prisma } from "../db/prisma.js";
import { env } from "../config/env.js";
import { AppError, notFound } from "../utils/AppError.js";
import { memberCode } from "../utils/users.js";

function newCheckInToken() {
  return randomBytes(18).toString("base64url");
}

export function checkInUrl(token) {
  return `${env.clientUrl}/check-in/${token}`;
}

export async function getMemberQr(userId, eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.status === "DRAFT") throw notFound("Event");
  const key = { eventId_userId: { eventId, userId } };
  let registration = await prisma.registration.findUnique({ where: key });
  if (registration?.status !== "REGISTERED") {
    throw new AppError(403, "NOT_REGISTERED", "Only registered members get a check-in code.");
  }
  if (!registration.checkInToken) {
    registration = await prisma.registration.update({ where: key, data: { checkInToken: newCheckInToken() } });
  }
  const url = checkInUrl(registration.checkInToken);
  const qr = await QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 2, width: 280 });
  return { url, qr, checkedInAt: registration.checkedInAt };
}

const WITH_PEOPLE = {
  user: { select: { id: true, firstName: true, lastName: true, email: true } },
  event: { select: { id: true, titleEn: true, titleFr: true, status: true } },
};

export function toCheckInResponse(registration) {
  const { user, event } = registration;
  return {
    status: registration.status,
    checkedInAt: registration.checkedInAt,
    member: { id: user.id, name: `${user.firstName} ${user.lastName}`, memberCode: memberCode(user.id), email: user.email },
    event: { id: event.id, titleEn: event.titleEn, titleFr: event.titleFr },
  };
}

export async function findByToken(token) {
  const registration =
    typeof token === "string" && token.length <= 64
      ? await prisma.registration.findUnique({ where: { checkInToken: token }, include: WITH_PEOPLE })
      : null;
  if (!registration) throw new AppError(404, "CHECK_IN_NOT_FOUND", "This check-in code is not valid.");
  return registration;
}

export async function findByMember(eventId, query) {
  const text = String(query ?? "").trim().toLowerCase();
  const code = text.toUpperCase().match(/^(?:IDL-)?0*(\d{1,9})$/);
  const user = code
    ? await prisma.user.findUnique({ where: { id: Number(code[1]) } })
    : await prisma.user.findUnique({ where: { email: text } });
  if (!user) throw new AppError(404, "MEMBER_NOT_FOUND", "No member has this email or code.");

  const registration = await prisma.registration.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
    include: WITH_PEOPLE,
  });
  if (!registration) throw new AppError(409, "NOT_REGISTERED", "This member is not registered for this event.");
  return registration;
}

export async function checkIn(registration) {
  if (registration.status !== "REGISTERED") {
    throw new AppError(409, "NOT_REGISTERED", "This member has no seat (waiting list or cancelled).");
  }
  if (registration.event.status !== "PUBLISHED") {
    throw new AppError(409, "EVENT_CANCELLED", "This event is not open.");
  }
  const marked = await prisma.registration.updateMany({
    where: { id: registration.id, checkedInAt: null },
    data: { checkedInAt: new Date() },
  });
  if (marked.count === 0) {
    const current = await prisma.registration.findUnique({ where: { id: registration.id } });
    throw new AppError(409, "ALREADY_CHECKED_IN", "This member is already checked in.", { checkedInAt: current.checkedInAt });
  }
  return prisma.registration.findUnique({ where: { id: registration.id }, include: WITH_PEOPLE });
}
