import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError, notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";
import { memberCode } from "../../utils/users.js";
import { POSITION_ORDER, positionPhotoUrl } from "../positions.js";
import { imageUpload, requireFile } from "../../middleware/upload.js";
import { deleteImage, replaceImage } from "../../services/storage.js";

export const adminPositionsRouter = Router();

function readPositionInput(body) {
  const check = createValidator(body);
  const data = {
    titleEn: check.string("titleEn", { required: false, max: 100 }),
    titleFr: check.string("titleFr", { required: false, max: 100 }),
    descriptionEn: check.string("descriptionEn", { required: false, max: 2000 }),
    descriptionFr: check.string("descriptionFr", { required: false, max: 2000 }),
    isOpen: check.boolean("isOpen"),
    sortOrder: check.integer("sortOrder", { required: false, min: 0, max: 1000 }) ?? 0,
  };
  if (!data.titleEn && !data.titleFr) check.addError("titleEn", "TITLE_REQUIRED");
  if (body?.removeHolder === true) data.holderId = null;
  check.done();
  return data;
}

function toAdminPosition(position) {
  return {
    id: position.id,
    titleEn: position.titleEn,
    titleFr: position.titleFr,
    descriptionEn: position.descriptionEn,
    descriptionFr: position.descriptionFr,
    isOpen: position.isOpen,
    sortOrder: position.sortOrder,
    photoUrl: positionPhotoUrl(position),
    hasUploadedPhoto: position.photoPath !== "",
    holder: position.holder
      ? { id: position.holder.id, name: `${position.holder.firstName} ${position.holder.lastName}` }
      : null,
    pendingCount: position._count?.applications ?? 0,
  };
}

const WITH_HOLDER_AND_PENDING = {
  holder: { select: { id: true, firstName: true, lastName: true } },
  _count: { select: { applications: { where: { status: "PENDING" } } } },
};

adminPositionsRouter.get("/", async (req, res) => {
  const positions = await prisma.position.findMany({ orderBy: POSITION_ORDER, include: WITH_HOLDER_AND_PENDING });
  res.json({ positions: positions.map(toAdminPosition) });
});

adminPositionsRouter.post("/", async (req, res) => {
  const position = await prisma.position.create({
    data: readPositionInput(req.body),
    include: WITH_HOLDER_AND_PENDING,
  });
  res.status(201).json({ position: toAdminPosition(position) });
});

adminPositionsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const position = await prisma.position.findUnique({ where: { id }, include: WITH_HOLDER_AND_PENDING });
  if (!position) throw notFound("Position");

  const applications = await prisma.application.findMany({
    where: { positionId: id },
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true, program: true, semester: true, interest: true } },
    },
  });

  res.json({
    position: toAdminPosition(position),
    applications: applications.map((a) => ({
      id: a.id,
      status: a.status,
      motivation: a.motivation,
      skills: a.skills,
      createdAt: a.createdAt,
      user: { ...a.user, memberCode: memberCode(a.user.id) },
    })),
  });
});

adminPositionsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const data = readPositionInput(req.body);
  const exists = await prisma.position.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw notFound("Position");

  const position = await prisma.position.update({ where: { id }, data, include: WITH_HOLDER_AND_PENDING });
  res.json({ position: toAdminPosition(position) });
});

adminPositionsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const position = await prisma.position.findUnique({
    where: { id },
    include: { _count: { select: { applications: true } } },
  });
  if (!position) throw notFound("Position");
  if (position.holderId !== null || position._count.applications > 0) {
    throw new AppError(409, "POSITION_NOT_DELETABLE", "Only a role without holder and without applications can be deleted.");
  }
  await prisma.position.delete({ where: { id } });
  await deleteImage(position.photoPath);
  res.json({ ok: true });
});

adminPositionsRouter.post("/:id/photo", imageUpload, async (req, res) => {
  const id = parseId(req.params.id);
  requireFile(req);
  const current = await prisma.position.findUnique({ where: { id } });
  if (!current) throw notFound("Position");

  const position = await replaceImage(req.file, "positions", current.photoPath, (photoPath) =>
    prisma.position.update({ where: { id }, data: { photoPath }, include: WITH_HOLDER_AND_PENDING }),
  );
  res.json({ position: toAdminPosition(position) });
});

adminPositionsRouter.delete("/:id/photo", async (req, res) => {
  const id = parseId(req.params.id);
  const current = await prisma.position.findUnique({ where: { id } });
  if (!current) throw notFound("Position");

  const position = await prisma.position.update({ where: { id }, data: { photoPath: "" }, include: WITH_HOLDER_AND_PENDING });
  await deleteImage(current.photoPath);
  res.json({ position: toAdminPosition(position) });
});
