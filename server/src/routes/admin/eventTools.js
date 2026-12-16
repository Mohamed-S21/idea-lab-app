// Admin: checklist, teams and documents of one event.
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";
import { memberCode } from "../../utils/users.js";
import { toDocumentResponse } from "../documents.js";

export const adminEventToolsRouter = Router();

async function requireEvent(id) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw notFound("Event");
  return event;
}

function readItemInput(body) {
  const check = createValidator(body);
  const data = {
    labelEn: check.string("labelEn", { required: false, max: 200 }),
    labelFr: check.string("labelFr", { required: false, max: 200 }),
    sortOrder: check.integer("sortOrder", { required: false, min: 0, max: 1000 }) ?? 0,
  };
  if (!data.labelEn && !data.labelFr) check.addError("labelEn", "TITLE_REQUIRED");
  check.done();
  return data;
}

// GET /api/admin/events/:id/checklist -> items with how many members ticked each one
adminEventToolsRouter.get("/:id/checklist", async (req, res) => {
  const eventId = parseId(req.params.id);
  await requireEvent(eventId);
  const [items, participants] = await Promise.all([
    prisma.checklistItem.findMany({
      where: { eventId },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: { _count: { select: { checks: true } } },
    }),
    prisma.registration.count({ where: { eventId, status: { in: ["REGISTERED", "WAITLISTED"] } } }),
  ]);
  res.json({
    participants,
    items: items.map((item) => ({ id: item.id, labelEn: item.labelEn, labelFr: item.labelFr, sortOrder: item.sortOrder, doneCount: item._count.checks })),
  });
});

// POST /api/admin/events/:id/checklist
adminEventToolsRouter.post("/:id/checklist", async (req, res) => {
  const eventId = parseId(req.params.id);
  await requireEvent(eventId);
  const item = await prisma.checklistItem.create({ data: { ...readItemInput(req.body), eventId } });
  res.status(201).json({ item });
});

// PUT /api/admin/events/:id/checklist/:itemId
adminEventToolsRouter.put("/:id/checklist/:itemId", async (req, res) => {
  const eventId = parseId(req.params.id);
  const itemId = parseId(req.params.itemId);
  const data = readItemInput(req.body);
  const exists = await prisma.checklistItem.findFirst({ where: { id: itemId, eventId } });
  if (!exists) throw notFound("Checklist item");
  res.json({ item: await prisma.checklistItem.update({ where: { id: itemId }, data }) });
});

// DELETE /api/admin/events/:id/checklist/:itemId
adminEventToolsRouter.delete("/:id/checklist/:itemId", async (req, res) => {
  const eventId = parseId(req.params.id);
  const itemId = parseId(req.params.itemId);
  const result = await prisma.checklistItem.deleteMany({ where: { id: itemId, eventId } });
  if (result.count === 0) throw notFound("Checklist item");
  res.json({ ok: true });
});

// GET /api/admin/events/:id/teams -> every team with its members
adminEventToolsRouter.get("/:id/teams", async (req, res) => {
  const eventId = parseId(req.params.id);
  await requireEvent(eventId);
  const teams = await prisma.team.findMany({
    where: { eventId },
    orderBy: { name: "asc" },
    include: { members: { orderBy: { joinedAt: "asc" }, include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } } },
  });
  res.json({
    teams: teams.map((team) => ({
      id: team.id,
      name: team.name,
      code: team.code,
      members: team.members.map((m) => ({ ...m.user, memberCode: memberCode(m.user.id) })),
    })),
  });
});

// GET /api/admin/events/:id/documents -> every document of the event
adminEventToolsRouter.get("/:id/documents", async (req, res) => {
  const eventId = parseId(req.params.id);
  await requireEvent(eventId);
  const documents = await prisma.document.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" },
    include: { user: { select: { id: true, firstName: true, lastName: true } } },
  });
  res.json({ documents: documents.map(toDocumentResponse) });
});
