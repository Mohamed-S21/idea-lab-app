// Public event pages, and registration for logged-in members.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError, notFound } from "../utils/AppError.js";
import { env } from "../config/env.js";
import { eventToIcs } from "../utils/calendar.js";
import { parseId } from "../utils/validation.js";
import { sortEvents, toEventResponse } from "../utils/events.js";
import {
  cancelRegistration,
  countRegistrations,
  registerForEvent,
} from "../services/registrations.js";

export const eventsRouter = Router();

// Visitors see published and cancelled events, never drafts.
const VISIBLE = { status: { in: ["PUBLISHED", "CANCELLED"] } };

// The registration status of the logged-in member for these events.
async function myStatuses(user, eventIds) {
  if (!user) return new Map();
  const rows = await prisma.registration.findMany({
    where: { userId: user.id, eventId: { in: eventIds } },
    select: { eventId: true, status: true },
  });
  return new Map(rows.map((row) => [row.eventId, row.status]));
}

// GET /api/events
eventsRouter.get("/", async (req, res) => {
  const events = sortEvents(await prisma.event.findMany({ where: VISIBLE }));
  const ids = events.map((event) => event.id);
  const [counts, statuses] = await Promise.all([countRegistrations(ids), myStatuses(req.user, ids)]);

  res.json({
    events: events.map((event) =>
      toEventResponse(event, counts.get(event.id), statuses.get(event.id) ?? null),
    ),
  });
});

// GET /api/events/:id
eventsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const event = await prisma.event.findFirst({ where: { id, ...VISIBLE } });
  if (!event) throw notFound("Event");

  const [counts, statuses] = await Promise.all([countRegistrations([id]), myStatuses(req.user, [id])]);
  res.json({ event: toEventResponse(event, counts.get(id), statuses.get(id) ?? null) });
});

// POST /api/events/:id/registration -> register (or join the waiting list)
eventsRouter.post("/:id/registration", requireAuth, async (req, res) => {
  const registration = await registerForEvent(req.user.id, parseId(req.params.id));
  res.status(201).json({ status: registration.status });
});

// DELETE /api/events/:id/registration -> cancel my registration
eventsRouter.delete("/:id/registration", requireAuth, async (req, res) => {
  await cancelRegistration(req.user.id, parseId(req.params.id));
  res.json({ status: "CANCELLED" });
});

// GET /api/events/:id/calendar.ics?lang=fr -> "Add to my calendar" file
eventsRouter.get("/:id/calendar.ics", async (req, res) => {
  const id = parseId(req.params.id);
  const event = await prisma.event.findFirst({ where: { id, ...VISIBLE } });
  if (!event) throw notFound("Event");
  if (!event.startsAt) throw new AppError(409, "DATE_NOT_SET", "The date of this event is not known yet.");

  // The admin's text in the chosen language, or the other one if it is empty.
  const fr = req.query.lang === "fr";
  const pick = (en, frText) => ((fr ? frText : en) || (fr ? en : frText));
  const ics = eventToIcs(event, {
    title: pick(event.titleEn, event.titleFr),
    description: pick(event.descriptionEn, event.descriptionFr),
    url: `${env.clientUrl}/events/${event.id}`,
  });
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="idea-lab-event-${event.id}.ics"`);
  res.send(ics);
});
