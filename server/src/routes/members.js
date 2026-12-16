import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const membersRouter = Router();

membersRouter.get("/", async (req, res) => {
  const [shown, memberCount] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, showOnSite: true },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true, program: true, interest: true },
    }),
    prisma.user.count({ where: { isActive: true } }),
  ]);

  res.json({
    memberCount,
    members: shown.map((user) => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName.charAt(0)}.`,
      program: user.program,
      interest: user.interest,
    })),
  });
});
