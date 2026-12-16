// Club roles (bureau). Public list, and applications of members for an OPEN position.
// Applying is optional: being a member never needs an application.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError, notFound } from "../utils/AppError.js";
import { createValidator, parseId } from "../utils/validation.js";
import { publicImageUrl } from "../services/storage.js";

export const positionsRouter = Router();

// Order of the bureau on the site: sortOrder first, then creation order.
export const POSITION_ORDER = [{ sortOrder: "asc" }, { id: "asc" }];

// An uploaded photo first, else the picture shipped with the site, else none.
export function positionPhotoUrl(position) {
  return position.photoPath ? publicImageUrl(position.photoPath) : position.photoUrl;
}

// A role is public: the holder's full name is shown (they accepted the role).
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

// GET /api/positions -> every role, with my application status if I am logged in.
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

// POST /api/positions/:id/applications -> apply for an open position.
positionsRouter.post("/:id/applications", requireAuth, async (req, res) => {
  const positionId = parseId(req.params.id);
  const check = createValidator(req.body);
  const motivation = check.string("motivation", { min: 20, max: 2000 });
  const skills = check.string("skills", { required: false, max: 1000 });
  // "I agree to take part respectfully" must be ticked (same as the midterm form).
  if (req.body?.agree !== true) check.addError("agree", "MUST_AGREE");
  check.done();

  const position = await prisma.position.findUnique({ where: { id: positionId } });
  if (!position) throw notFound("Position");
  // The server checks it: a closed position refuses applications even if React shows a button.
  if (!position.isOpen) {
    throw new AppError(409, "POSITION_CLOSED", "Applications for this position are closed.");
  }
  if (position.holderId === req.user.id) {
    throw new AppError(409, "ALREADY_HOLDER", "You already have this role.");
  }

  try {
    const application = await prisma.application.create({
      // userId comes from the session, never from the form.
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
