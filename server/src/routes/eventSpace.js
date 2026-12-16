// The member tools of an event: checklist and team. Every route needs a login
// (requireAuth); every rule is checked here, never in React.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError, notFound } from "../utils/AppError.js";
import { createValidator, parseId } from "../utils/validation.js";
import { getMemberQr } from "../services/checkIn.js";
import { createTeam, findMyTeam, joinTeam, leaveTeam, requireTeamEvent, toTeamResponse } from "../services/teams.js";

export const eventSpaceRouter = Router();

// The checklist is for people registered or on the waiting list.
async function requireParticipant(userId, eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.status === "DRAFT") throw notFound("Event");
  const registration = await prisma.registration.findUnique({ where: { eventId_userId: { eventId, userId } } });
  if (!registration || registration.status === "CANCELLED") {
    throw new AppError(403, "NOT_REGISTERED", "Register for the event first.");
  }
  return event;
}

// GET /api/events/:id/checklist -> the items and the ones I ticked
eventSpaceRouter.get("/:id/checklist", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  await requireParticipant(req.user.id, eventId);
  const items = await prisma.checklistItem.findMany({
    where: { eventId },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { checks: { where: { userId: req.user.id }, select: { userId: true } } },
  });
  res.json({
    items: items.map((item) => ({ id: item.id, labelEn: item.labelEn, labelFr: item.labelFr, done: item.checks.length > 0 })),
  });
});

// PUT /api/events/:id/checklist/:itemId { done: true | false }
eventSpaceRouter.put("/:id/checklist/:itemId", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  const itemId = parseId(req.params.itemId);
  const check = createValidator(req.body);
  const done = check.boolean("done");
  check.done();

  await requireParticipant(req.user.id, eventId);
  // The item must belong to THIS event (no ticking items of other events).
  const item = await prisma.checklistItem.findFirst({ where: { id: itemId, eventId } });
  if (!item) throw notFound("Checklist item");

  const key = { itemId_userId: { itemId, userId: req.user.id } };
  if (done) {
    await prisma.checklistCheck.upsert({ where: key, create: { itemId, userId: req.user.id }, update: {} });
  } else {
    await prisma.checklistCheck.deleteMany({ where: { itemId, userId: req.user.id } });
  }
  res.json({ id: itemId, done });
});

// GET /api/events/:id/my-team -> my team (with its code) or null
eventSpaceRouter.get("/:id/my-team", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.status === "DRAFT") throw notFound("Event");
  const team = await findMyTeam(req.user.id, eventId);
  res.json({ team: team ? toTeamResponse(team, event.teamMaxSize) : null });
});

// POST /api/events/:id/teams { name } -> create a team and join it
eventSpaceRouter.post("/:id/teams", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  const check = createValidator(req.body);
  const name = check.string("name", { min: 2, max: 50 });
  check.done();

  await createTeam(req.user.id, eventId, name);
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  res.status(201).json({ team: toTeamResponse(await findMyTeam(req.user.id, eventId), event.teamMaxSize) });
});

// POST /api/events/:id/teams/join { code }
eventSpaceRouter.post("/:id/teams/join", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  const check = createValidator(req.body);
  const code = check.string("code", { min: 6, max: 6 })?.toUpperCase();
  check.done();

  await joinTeam(req.user.id, eventId, code);
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  res.json({ team: toTeamResponse(await findMyTeam(req.user.id, eventId), event.teamMaxSize) });
});

// DELETE /api/events/:id/my-team -> leave my team
eventSpaceRouter.delete("/:id/my-team", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  const left = await prisma.$transaction(async (tx) => {
    await requireTeamEvent(tx, req.user.id, eventId);
    return leaveTeam(tx, req.user.id, eventId);
  });
  if (!left) throw new AppError(404, "NOT_IN_TEAM", "You are not in a team for this event.");
  res.json({ team: null });
});

// GET /api/events/:id/check-in-qr -> my QR code for the event day
eventSpaceRouter.get("/:id/check-in-qr", requireAuth, async (req, res) => {
  res.json(await getMemberQr(req.user.id, parseId(req.params.id)));
});
