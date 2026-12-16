// Admin: write, publish and delete announcements. Protected by requireRole("ADMIN").
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { parseId } from "../../utils/validation.js";
import { readAnnouncementInput, toAnnouncementResponse } from "../../utils/announcements.js";

export const adminAnnouncementsRouter = Router();

// GET /api/admin/announcements -> all, drafts included, newest first
adminAnnouncementsRouter.get("/", async (req, res) => {
  const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" } });
  res.json({ announcements: announcements.map(toAnnouncementResponse) });
});

// POST /api/admin/announcements
adminAnnouncementsRouter.post("/", async (req, res) => {
  const data = readAnnouncementInput(req.body);
  const announcement = await prisma.announcement.create({ data: { ...data, createdById: req.user.id } });
  res.status(201).json({ announcement: toAnnouncementResponse(announcement) });
});

async function findAnnouncement(id) {
  const announcement = await prisma.announcement.findUnique({ where: { id } });
  if (!announcement) throw notFound("Announcement");
  return announcement;
}

// GET /api/admin/announcements/:id
adminAnnouncementsRouter.get("/:id", async (req, res) => {
  const announcement = await findAnnouncement(parseId(req.params.id));
  res.json({ announcement: toAnnouncementResponse(announcement) });
});

// PUT /api/admin/announcements/:id
adminAnnouncementsRouter.put("/:id", async (req, res) => {
  const current = await findAnnouncement(parseId(req.params.id));
  const data = readAnnouncementInput(req.body, current);
  const announcement = await prisma.announcement.update({ where: { id: current.id }, data });
  res.json({ announcement: toAnnouncementResponse(announcement) });
});

// DELETE /api/admin/announcements/:id
adminAnnouncementsRouter.delete("/:id", async (req, res) => {
  const current = await findAnnouncement(parseId(req.params.id));
  await prisma.announcement.delete({ where: { id: current.id } });
  res.json({ ok: true });
});
