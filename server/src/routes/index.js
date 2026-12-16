// The table of contents of the API: every URL prefix and its router.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { authRouter } from "./auth.js";
import { passwordRouter } from "./password.js";
import { eventsRouter } from "./events.js";
import { membersRouter } from "./members.js";
import { positionsRouter } from "./positions.js";
import { dashboardRouter } from "./dashboard.js";
import { adminOverviewRouter } from "./admin/overview.js";
import { adminEventsRouter } from "./admin/events.js";
import { adminApplicationsRouter } from "./admin/applications.js";
import { adminPositionsRouter } from "./admin/positions.js";

export const apiRouter = Router();

// GET /api/health -> used by Render to know the server is alive (also checks the database).
apiRouter.get("/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});

// Public (some routes inside need a login, see each router).
apiRouter.use("/auth", authRouter);
apiRouter.use("/auth", passwordRouter);
apiRouter.use("/events", eventsRouter);
apiRouter.use("/members", membersRouter);
apiRouter.use("/positions", positionsRouter);

// Logged-in members only.
apiRouter.use("/dashboard", requireAuth, dashboardRouter);

// Everything under /api/admin needs an admin.
const adminRouter = Router();
adminRouter.use(requireRole("ADMIN"));
adminRouter.use("/overview", adminOverviewRouter);
adminRouter.use("/events", adminEventsRouter);
adminRouter.use("/positions", adminPositionsRouter);
adminRouter.use("/applications", adminApplicationsRouter);
apiRouter.use("/admin", adminRouter);
