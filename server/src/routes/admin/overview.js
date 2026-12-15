// GET /api/admin/overview -> a few numbers for the admin home page.
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";

export const adminOverviewRouter = Router();

adminOverviewRouter.get("/", async (req, res) => {
  const [members, admins, events] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true, role: "ADMIN" } }),
    prisma.event.count(),
  ]);
  res.json({ members, admins, events });
});
