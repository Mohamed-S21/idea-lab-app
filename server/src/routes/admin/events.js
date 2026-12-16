// Admin: create, edit and follow events. Protected by requireRole("ADMIN").
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError, notFound } from "../../utils/AppError.js";
import { parseId } from "../../utils/validation.js";
import { readEventInput, sortEvents, toEventResponse } from "../../utils/events.js";
import { memberCode } from "../../utils/users.js";
import { countRegistrations, updateEventAndFillSpots } from "../../services/registrations.js";
import { imageUpload, requireFile } from "../../middleware/upload.js";
import { deleteImage, replaceImage } from "../../services/storage.js";

export const adminEventsRouter = Router();

// GET /api/admin/events -> all events, drafts included
adminEventsRouter.get("/", async (req, res) => {
  const events = sortEvents(await prisma.event.findMany());
  const counts = await countRegistrations(events.map((event) => event.id));
  res.json({ events: events.map((event) => toEventResponse(event, counts.get(event.id))) });
});

// POST /api/admin/events
adminEventsRouter.post("/", async (req, res) => {
  const data = readEventInput(req.body);
  const event = await prisma.event.create({ data });
  res.status(201).json({ event: toEventResponse(event, { registered: 0, waitlisted: 0 }) });
});

// GET /api/admin/events/:id -> the event and the list of people
adminEventsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      registrations: {
        where: { status: { in: ["REGISTERED", "WAITLISTED"] } },
        orderBy: [{ status: "asc" }, { queuedAt: "asc" }],
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
      },
    },
  });
  if (!event) throw notFound("Event");

  const counts = await countRegistrations([id]);
  res.json({
    event: toEventResponse(event, counts.get(id)),
    registrations: event.registrations.map((r) => ({
      id: r.id,
      status: r.status,
      queuedAt: r.queuedAt,
      checkedInAt: r.checkedInAt,
      user: { ...r.user, memberCode: memberCode(r.user.id) },
    })),
  });
});

// PUT /api/admin/events/:id -> update (a bigger capacity fills seats from the waiting list)
adminEventsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const data = readEventInput(req.body);
  const exists = await prisma.event.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw notFound("Event");

  const { event, promotedUserIds } = await updateEventAndFillSpots(id, data);
  const counts = await countRegistrations([id]);
  res.json({ event: toEventResponse(event, counts.get(id)), promotedCount: promotedUserIds.length });
});

// DELETE /api/admin/events/:id -> only a draft that nobody joined.
// A published event is cancelled instead, so members keep the information.
adminEventsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const event = await prisma.event.findUnique({
    where: { id },
    include: { _count: { select: { registrations: true } } },
  });
  if (!event) throw notFound("Event");
  if (event.status !== "DRAFT" || event._count.registrations > 0) {
    throw new AppError(409, "EVENT_NOT_DELETABLE", "Only a draft without registrations can be deleted.");
  }
  await prisma.event.delete({ where: { id } });
  await deleteImage(event.imagePath);
  res.json({ ok: true });
});

// POST /api/admin/events/:id/image (form field "file") -> the picture of the event
adminEventsRouter.post("/:id/image", imageUpload, async (req, res) => {
  const id = parseId(req.params.id);
  requireFile(req);
  const current = await prisma.event.findUnique({ where: { id } });
  if (!current) throw notFound("Event");

  const event = await replaceImage(req.file, "events", current.imagePath, (imagePath) =>
    prisma.event.update({ where: { id }, data: { imagePath } }),
  );
  const counts = await countRegistrations([id]);
  res.json({ event: toEventResponse(event, counts.get(id)) });
});

// DELETE /api/admin/events/:id/image
adminEventsRouter.delete("/:id/image", async (req, res) => {
  const id = parseId(req.params.id);
  const current = await prisma.event.findUnique({ where: { id } });
  if (!current) throw notFound("Event");

  const event = await prisma.event.update({ where: { id }, data: { imagePath: "" } });
  await deleteImage(current.imagePath);
  const counts = await countRegistrations([id]);
  res.json({ event: toEventResponse(event, counts.get(id)) });
});
