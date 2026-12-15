// The table of contents of the API: every URL prefix and its router.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { authRouter } from "./auth.js";
import { adminOverviewRouter } from "./admin/overview.js";

export const apiRouter = Router();

// GET /api/health -> used by Render to know the server is alive (also checks the database).
apiRouter.get("/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});

apiRouter.use("/auth", authRouter);

// Everything under /api/admin needs an admin.
const adminRouter = Router();
adminRouter.use(requireRole("ADMIN"));
adminRouter.use("/overview", adminOverviewRouter);
apiRouter.use("/admin", adminRouter);
