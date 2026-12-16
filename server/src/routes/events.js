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

const VISIBLE = { status: { in: ["PUBLISHED", "CANCELLED"] } };

async function myStatuses(user, eventIds) {
  if (!user) return new Map();
  const rows = await prisma.registration.findMany({
    where: { userId: user.id, eventId: { in: eventIds } },
    select: { eventId: true, status: true },
  });
  return new Map(rows.map((row) => [row.eventId, row.status]));
}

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

eventsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const event = await prisma.event.findFirst({ where: { id, ...VISIBLE } });
  if (!event) throw notFound("Event");

  const [counts, statuses] = await Promise.all([countRegistrations([id]), myStatuses(req.user, [id])]);
  res.json({ event: toEventResponse(event, counts.get(id), statuses.get(id) ?? null) });
});

eventsRouter.post("/:id/registration", requireAuth, async (req, res) => {
  const registration = await registerForEvent(req.user.id, parseId(req.params.id));
  res.status(201).json({ status: registration.status });
});

eventsRouter.delete("/:id/registration", requireAuth, async (req, res) => {
  await cancelRegistration(req.user.id, parseId(req.params.id));
  res.json({ status: "CANCELLED" });
});

eventsRouter.get("/:id/calendar.ics", async (req, res) => {
  const id = parseId(req.params.id);
  const event = await prisma.event.findFirst({ where: { id, ...VISIBLE } });
  if (!event) throw notFound("Event");
  if (!event.startsAt) throw new AppError(409, "DATE_NOT_SET", "The date of this event is not known yet.");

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
