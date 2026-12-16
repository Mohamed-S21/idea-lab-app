import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError, notFound } from "../utils/AppError.js";
import { createValidator, parseId } from "../utils/validation.js";
import { publicImageUrl } from "../services/storage.js";

export const positionsRouter = Router();

export const POSITION_ORDER = [{ sortOrder: "asc" }, { id: "asc" }];

export function positionPhotoUrl(position) {
  return position.photoPath ? publicImageUrl(position.photoPath) : position.photoUrl;
}

export function toPositionResponse(position, myStatus = null, userId = null) {
  return {
    id: position.id,
    titleEn: position.titleEn,
    titleFr: position.titleFr,
    descriptionEn: position.descriptionEn,
    descriptionFr: position.descriptionFr,
    isOpen: position.isOpen,
    photoUrl: positionPhotoUrl(position),
    holder: position.holder ? { name: `${position.holder.firstName} ${position.holder.lastName}` } : null,
    isMyRole: userId !== null && position.holderId === userId,
    myStatus,
  };
}

positionsRouter.get("/", async (req, res) => {
  const positions = await prisma.position.findMany({
    orderBy: POSITION_ORDER,
    include: { holder: { select: { firstName: true, lastName: true } } },
  });

  let myStatuses = new Map();
  if (req.user) {
    const mine = await prisma.application.findMany({
      where: { userId: req.user.id },
      select: { positionId: true, status: true },
    });
    myStatuses = new Map(mine.map((a) => [a.positionId, a.status]));
  }

  res.json({ positions: positions.map((p) => toPositionResponse(p, myStatuses.get(p.id) ?? null, req.user?.id ?? null)) });
});

positionsRouter.post("/:id/applications", requireAuth, async (req, res) => {
  const positionId = parseId(req.params.id);
  const check = createValidator(req.body);
  const motivation = check.string("motivation", { min: 20, max: 2000 });
  const skills = check.string("skills", { required: false, max: 1000 });
  if (req.body?.agree !== true) check.addError("agree", "MUST_AGREE");
  check.done();

  const position = await prisma.position.findUnique({ where: { id: positionId } });
  if (!position) throw notFound("Position");
  if (!position.isOpen) {
    throw new AppError(409, "POSITION_CLOSED", "Applications for this position are closed.");
  }
  if (position.holderId === req.user.id) {
    throw new AppError(409, "ALREADY_HOLDER", "You already have this role.");
  }

  try {
    const application = await prisma.application.create({
      data: { positionId, userId: req.user.id, motivation, skills },
    });
    res.status(201).json({ application: { id: application.id, status: application.status } });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(409, "ALREADY_APPLIED", "You have already applied for this position.");
    }
    throw error;
  }
});
