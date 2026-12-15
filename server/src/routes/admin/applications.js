// Admin: read and decide on applications. Protected by requireRole("ADMIN").
// (Phase 4 adds the email to the applicant.)
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";
import { memberCode } from "../../utils/users.js";

export const adminApplicationsRouter = Router();

const STATUSES = ["PENDING", "ACCEPTED", "REJECTED"];

function toAdminApplication(application) {
  const { user } = application;
  return {
    id: application.id,
    program: application.program,
    studyYear: application.studyYear,
    interest: application.interest,
    motivation: application.motivation,
    skills: application.skills,
    status: application.status,
    createdAt: application.createdAt,
    reviewedAt: application.reviewedAt,
    user: {
      id: user.id,
      memberCode: memberCode(user.id),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    },
  };
}

// GET /api/admin/applications?status=PENDING
adminApplicationsRouter.get("/", async (req, res) => {
  const status = STATUSES.includes(req.query.status) ? req.query.status : undefined;
  const applications = await prisma.application.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "asc" },
    include: { user: true },
  });
  res.json({ applications: applications.map(toAdminApplication) });
});

// PATCH /api/admin/applications/:id  { status: "ACCEPTED" | "REJECTED" }
adminApplicationsRouter.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const check = createValidator(req.body);
  const status = check.oneOf("status", ["ACCEPTED", "REJECTED"]);
  check.done();

  const exists = await prisma.application.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw notFound("Application");

  const application = await prisma.application.update({
    where: { id },
    data: { status, reviewedAt: new Date(), reviewedById: req.user.id },
    include: { user: true },
  });
  res.json({ application: toAdminApplication(application) });
});
