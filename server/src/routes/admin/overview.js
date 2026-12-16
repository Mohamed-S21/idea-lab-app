// GET /api/admin/overview -> a few numbers for the admin home page.
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { getEmailQuota } from "../../services/email.js";

export const adminOverviewRouter = Router();

adminOverviewRouter.get("/", async (req, res) => {
  const [members, admins, events, pendingApplications, quota] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true, role: "ADMIN" } }),
    prisma.event.count(),
    prisma.application.count({ where: { status: "PENDING" } }),
    getEmailQuota(),
  ]);
  res.json({ members, admins, events, pendingApplications, emailsLeft: quota.remaining });
});
