import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { sortEvents, toEventResponse } from "../utils/events.js";
import { countRegistrations } from "../services/registrations.js";

export const dashboardRouter = Router();

dashboardRouter.get("/", async (req, res) => {
  const [registrations, applications, openPositions] = await Promise.all([
    prisma.registration.findMany({
      where: { userId: req.user.id, status: { in: ["REGISTERED", "WAITLISTED"] } },
      include: { event: true },
    }),
    prisma.application.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      include: { position: { select: { titleEn: true, titleFr: true } } },
    }),
    prisma.position.count({ where: { isOpen: true } }),
  ]);

  const visible = registrations.filter((r) => r.event.status !== "DRAFT");
  const statusByEvent = new Map(visible.map((r) => [r.event.id, r.status]));
  const events = sortEvents(visible.map((r) => r.event));
  const counts = await countRegistrations(events.map((event) => event.id));

  const myEvents = events.map((event) =>
    toEventResponse(event, counts.get(event.id), statusByEvent.get(event.id)),
  );

  const nextEvent =
    myEvents.find((e) => e.myStatus === "REGISTERED" && e.status === "PUBLISHED" && !e.isPast) ??
    null;

  if (nextEvent) {
    const [total, done, team] = await Promise.all([
      prisma.checklistItem.count({ where: { eventId: nextEvent.id } }),
      prisma.checklistCheck.count({ where: { userId: req.user.id, item: { eventId: nextEvent.id } } }),
      prisma.team.findFirst({ where: { eventId: nextEvent.id, members: { some: { userId: req.user.id } } }, select: { name: true } }),
    ]);
    nextEvent.checklist = { done, total };
    nextEvent.teamName = team?.name ?? null;
  }

  res.json({
    nextEvent,
    upcoming: myEvents.filter((e) => !e.isPast),
    past: myEvents.filter((e) => e.isPast),
    applications: applications.map((a) => ({
      id: a.id,
      status: a.status,
      createdAt: a.createdAt,
      position: a.position,
    })),
    openPositions,
  });
});
