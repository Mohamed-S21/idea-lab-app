// GET /api/members -> the club members shown on the public Team page.
// Privacy: only members who were ACCEPTED in the club AND chose to appear
// (showOnSite). We send the first name and the initial of the last name only,
// never the email.
import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const membersRouter = Router();

membersRouter.get("/", async (req, res) => {
  const [shown, acceptedCount] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, showOnSite: true, application: { status: "ACCEPTED" } },
      orderBy: { firstName: "asc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        application: { select: { program: true, interest: true } },
      },
    }),
    prisma.application.count({ where: { status: "ACCEPTED", user: { isActive: true } } }),
  ]);

  res.json({
    acceptedCount,
    members: shown.map((user) => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName.charAt(0)}.`,
      program: user.application.program,
      interest: user.application.interest,
    })),
  });
});
