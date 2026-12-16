// Admin: decide on an application for a position. Protected by requireRole("ADMIN").
// Accepting gives the role to the member (position.holderId). (Phase 4 adds the email.)
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";

export const adminApplicationsRouter = Router();

// PATCH /api/admin/applications/:id  { status: "ACCEPTED" | "REJECTED" }
adminApplicationsRouter.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const check = createValidator(req.body);
  const status = check.oneOf("status", ["ACCEPTED", "REJECTED"]);
  check.done();

  const application = await prisma.application.findUnique({ where: { id }, include: { position: true } });
  if (!application) throw notFound("Application");

  // Both changes succeed together or not at all (transaction).
  const [updated] = await prisma.$transaction([
    prisma.application.update({
      where: { id },
      data: { status, reviewedAt: new Date(), reviewedById: req.user.id },
    }),
    status === "ACCEPTED"
      ? // The accepted member now holds the role.
        prisma.position.update({ where: { id: application.positionId }, data: { holderId: application.userId } })
      : // Rejecting the current holder frees the role.
        prisma.position.updateMany({
          where: { id: application.positionId, holderId: application.userId },
          data: { holderId: null },
        }),
  ]);

  res.json({ application: { id: updated.id, status: updated.status } });
});
