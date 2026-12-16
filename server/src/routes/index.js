// The table of contents of the API: every URL prefix and its router.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { authRouter } from "./auth.js";
import { passwordRouter } from "./password.js";
import { eventsRouter } from "./events.js";
import { membersRouter } from "./members.js";
import { positionsRouter } from "./positions.js";
import { announcementsRouter } from "./announcements.js";
import { galleryRouter } from "./gallery.js";
import { contentRouter } from "./content.js";
import { formsRouter } from "./forms.js";
import { quizzesRouter } from "./quizzes.js";
import { ideasRouter } from "./ideas.js";
import { eventSpaceRouter } from "./eventSpace.js";
import { documentsRouter, eventDocumentsRouter } from "./documents.js";
import { dashboardRouter } from "./dashboard.js";
import { adminOverviewRouter } from "./admin/overview.js";
import { adminEventsRouter } from "./admin/events.js";
import { adminApplicationsRouter } from "./admin/applications.js";
import { adminPositionsRouter } from "./admin/positions.js";
import { adminAnnouncementsRouter } from "./admin/announcements.js";
import { adminMembersRouter } from "./admin/members.js";
import { adminEmailsRouter } from "./admin/emails.js";
import { adminGalleryRouter } from "./admin/gallery.js";
import { adminContentRouter } from "./admin/content.js";
import { adminEventToolsRouter } from "./admin/eventTools.js";
import { adminCheckInRouter } from "./admin/checkIn.js";
import { adminFormsRouter } from "./admin/forms.js";
import { adminQuizzesRouter } from "./admin/quizzes.js";
import { adminStatsRouter } from "./admin/stats.js";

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
// Checklist, team and documents of an event (each route checks the login).
apiRouter.use("/events", eventSpaceRouter);
apiRouter.use("/events", eventDocumentsRouter);
apiRouter.use("/documents", documentsRouter);
apiRouter.use("/members", membersRouter);
apiRouter.use("/positions", positionsRouter);
apiRouter.use("/announcements", announcementsRouter);
apiRouter.use("/gallery", galleryRouter);
apiRouter.use("/content", contentRouter);

// Logged-in members only.
apiRouter.use("/dashboard", requireAuth, dashboardRouter);
apiRouter.use("/forms", requireAuth, formsRouter);
apiRouter.use("/quizzes", requireAuth, quizzesRouter);
apiRouter.use("/ideas", requireAuth, ideasRouter);

// Everything under /api/admin needs an admin.
const adminRouter = Router();
adminRouter.use(requireRole("ADMIN"));
adminRouter.use("/overview", adminOverviewRouter);
adminRouter.use("/events", adminEventsRouter);
adminRouter.use("/events", adminEventToolsRouter);
adminRouter.use("/positions", adminPositionsRouter);
adminRouter.use("/applications", adminApplicationsRouter);
adminRouter.use("/announcements", adminAnnouncementsRouter);
adminRouter.use("/members", adminMembersRouter);
adminRouter.use("/emails", adminEmailsRouter);
adminRouter.use("/gallery", adminGalleryRouter);
adminRouter.use("/content", adminContentRouter);
adminRouter.use("/forms", adminFormsRouter);
adminRouter.use("/quizzes", adminQuizzesRouter);
adminRouter.use("/stats", adminStatsRouter);
adminRouter.use("/", adminCheckInRouter);
apiRouter.use("/admin", adminRouter);
