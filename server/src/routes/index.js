// The table of contents of the API: every URL prefix and its router.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { authRouter } from "./auth.js";
import { eventsRouter } from "./events.js";
import { membersRouter } from "./members.js";
import { applicationsRouter } from "./applications.js";
import { dashboardRouter } from "./dashboard.js";
import { adminOverviewRouter } from "./admin/overview.js";
import { adminEventsRouter } from "./admin/events.js";
import { adminApplicationsRouter } from "./admin/applications.js";

export const apiRouter = Router();

// GET /api/health -> used by Render to know the server is alive (also checks the database).
apiRouter.get("/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});

// Public (some routes inside need a login, see each router).
apiRouter.use("/auth", authRouter);
apiRouter.use("/events", eventsRouter);
apiRouter.use("/members", membersRouter);

// Logged-in members only.
apiRouter.use("/application", requireAuth, applicationsRouter);
apiRouter.use("/dashboard", requireAuth, dashboardRouter);

// Everything under /api/admin needs an admin.
const adminRouter = Router();
adminRouter.use(requireRole("ADMIN"));
adminRouter.use("/overview", adminOverviewRouter);
adminRouter.use("/events", adminEventsRouter);
adminRouter.use("/applications", adminApplicationsRouter);
apiRouter.use("/admin", adminRouter);
