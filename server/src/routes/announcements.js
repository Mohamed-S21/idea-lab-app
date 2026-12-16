// GET /api/announcements -> published announcements.
// Visitors see the public ones; logged-in members also see the members-only ones.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { toAnnouncementResponse } from "../utils/announcements.js";

export const announcementsRouter = Router();

announcementsRouter.get("/", async (req, res) => {
  const where = { publishedAt: { not: null } };
  if (!req.user) where.isPublic = true;

  const announcements = await prisma.announcement.findMany({
    where,
    orderBy: { publishedAt: "desc" },
    take: 50,
  });
  res.json({ announcements: announcements.map(toAnnouncementResponse) });
});
