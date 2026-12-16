import { prisma } from "../db/prisma.js";
import { AppError, notFound } from "../utils/AppError.js";
import { isPastEvent } from "../utils/events.js";
import { leaveTeam } from "./teams.js";

async function lockEvent(tx, eventId) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
}

export async function fillFreeSpots(tx, event) {
  const waiting = await tx.registration.findMany({
    where: { eventId: event.id, status: "WAITLISTED" },
    orderBy: { queuedAt: "asc" },
    select: { id: true, userId: true },
  });
  if (waiting.length === 0) return [];

  let freeSeats = waiting.length;
  if (event.capacity !== null) {
    const taken = await tx.registration.count({
      where: { eventId: event.id, status: "REGISTERED" },
    });
    freeSeats = Math.max(0, event.capacity - taken);
  }

  const promoted = waiting.slice(0, freeSeats);
  if (promoted.length > 0) {
    await tx.registration.updateMany({
      where: { id: { in: promoted.map((r) => r.id) } },
      data: { status: "REGISTERED" },
    });
  }
  return promoted.map((r) => r.userId);
}

export function registerForEvent(userId, eventId) {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    const event = await tx.event.findUnique({ where: { id: eventId } });

    if (!event || event.status === "DRAFT") throw notFound("Event");
    if (event.status === "CANCELLED") {
      throw new AppError(409, "EVENT_CANCELLED", "This event was cancelled.");
    }
    if (isPastEvent(event)) {
      throw new AppError(409, "EVENT_PAST", "This event is over.");
    }

    const key = { eventId_userId: { eventId, userId } };
    const existing = await tx.registration.findUnique({ where: key });
    if (existing && existing.status !== "CANCELLED") {
      throw new AppError(409, "ALREADY_REGISTERED", "You are already registered.");
    }

    const taken = await tx.registration.count({ where: { eventId, status: "REGISTERED" } });
    const hasSeat = event.capacity === null || taken < event.capacity;
    const status = hasSeat ? "REGISTERED" : "WAITLISTED";

    return tx.registration.upsert({
      where: key,
      create: { eventId, userId, status },
      update: { status, queuedAt: new Date() },
    });
  });
}

export function cancelRegistration(userId, eventId) {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw notFound("Event");

    const key = { eventId_userId: { eventId, userId } };
    const existing = await tx.registration.findUnique({ where: key });
    if (!existing || existing.status === "CANCELLED") {
      throw new AppError(404, "NOT_REGISTERED", "You are not registered for this event.");
    }

    await tx.registration.update({ where: key, data: { status: "CANCELLED" } });
    await leaveTeam(tx, userId, eventId);

    const promotedUserIds = event.status === "PUBLISHED" ? await fillFreeSpots(tx, event) : [];
    return { promotedUserIds };
  });
}

export function updateEventAndFillSpots(eventId, data) {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    const event = await tx.event.update({ where: { id: eventId }, data });
    const promotedUserIds = event.status === "PUBLISHED" ? await fillFreeSpots(tx, event) : [];
    return { event, promotedUserIds };
  });
}

export async function countRegistrations(eventIds) {
  const groups = await prisma.registration.groupBy({
    by: ["eventId", "status"],
    where: { eventId: { in: eventIds }, status: { in: ["REGISTERED", "WAITLISTED"] } },
    _count: { _all: true },
  });
  const counts = new Map(eventIds.map((id) => [id, { registered: 0, waitlisted: 0 }]));
  for (const group of groups) {
    const entry = counts.get(group.eventId);
    if (group.status === "REGISTERED") entry.registered = group._count._all;
    else entry.waitlisted = group._count._all;
  }
  return counts;
}
