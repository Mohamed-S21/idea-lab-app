import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";

export const adminApplicationsRouter = Router();

adminApplicationsRouter.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const check = createValidator(req.body);
  const status = check.oneOf("status", ["ACCEPTED", "REJECTED"]);
  check.done();

  const application = await prisma.application.findUnique({ where: { id }, include: { position: true } });
  if (!application) throw notFound("Application");

  const [updated] = await prisma.$transaction([
    prisma.application.update({
      where: { id },
      data: { status, reviewedAt: new Date(), reviewedById: req.user.id },
    }),
    status === "ACCEPTED"
      ?
        prisma.position.update({ where: { id: application.positionId }, data: { holderId: application.userId } })
      :
        prisma.position.updateMany({
          where: { id: application.positionId, holderId: application.userId },
          data: { holderId: null },
        }),
  ]);

  res.json({ application: { id: updated.id, status: updated.status } });
});
