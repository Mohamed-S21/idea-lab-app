// Event registrations with a capacity and a waiting list.
//
// The danger: two people click "Register" at the same moment for the last seat.
// Both count 9 people out of 10, and both get a seat: 11 out of 10.
// The fix: inside a transaction we LOCK the event row (SELECT ... FOR UPDATE).
// The second request waits until the first one is finished, then counts again.
import { prisma } from "../db/prisma.js";
import { AppError, notFound } from "../utils/AppError.js";
import { isPastEvent } from "../utils/events.js";
import { leaveTeam } from "./teams.js";

async function lockEvent(tx, eventId) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
}

// Moves people from the waiting list to REGISTERED while there are free seats,
// in the order they joined the list. Returns the promoted user ids
// (phase 4 will send them an email).
export async function fillFreeSpots(tx, event) {
  const waiting = await tx.registration.findMany({
    where: { eventId: event.id, status: "WAITLISTED" },
    orderBy: { queuedAt: "asc" },
    select: { id: true, userId: true },
  });
  if (waiting.length === 0) return [];

  let freeSeats = waiting.length; // no capacity = everybody gets in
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

// Being accepted in the club is NOT required to register.
export function registerForEvent(userId, eventId) {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    const event = await tx.event.findUnique({ where: { id: eventId } });

    // A draft is invisible to members: same answer as "does not exist".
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

    // Someone who cancelled and comes back goes to the end of the queue (new queuedAt).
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
    // Without a registration, the member is no longer in a team for this event.
    await leaveTeam(tx, userId, eventId);

    // A seat is free again: give it to the first person on the waiting list.
    const promotedUserIds = event.status === "PUBLISHED" ? await fillFreeSpots(tx, event) : [];
    return { promotedUserIds };
  });
}

// Admin changed the event (for example a bigger capacity): fill the new seats.
export function updateEventAndFillSpots(eventId, data) {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    const event = await tx.event.update({ where: { id: eventId }, data });
    const promotedUserIds = event.status === "PUBLISHED" ? await fillFreeSpots(tx, event) : [];
    return { event, promotedUserIds };
  });
}

// Number of REGISTERED and WAITLISTED people for each event id.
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
