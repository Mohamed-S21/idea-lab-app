import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";
import { imageUpload, requireFile } from "../../middleware/upload.js";
import { deleteImage, uploadImage } from "../../services/storage.js";
import { GALLERY_ORDER, toPhotoResponse } from "../gallery.js";

export const adminGalleryRouter = Router();

function readPhotoInput(body) {
  const check = createValidator(body);
  const data = {
    captionEn: check.string("captionEn", { required: false, max: 300 }),
    captionFr: check.string("captionFr", { required: false, max: 300 }),
    sortOrder: check.integer("sortOrder", { required: false, min: 0, max: 1000 }) ?? 0,
  };
  check.done();
  return data;
}

adminGalleryRouter.get("/", async (req, res) => {
  const photos = await prisma.galleryPhoto.findMany({ orderBy: GALLERY_ORDER });
  res.json({ photos: photos.map(toPhotoResponse) });
});

adminGalleryRouter.post("/", imageUpload, async (req, res) => {
  requireFile(req);
  const data = readPhotoInput(req.body);
  const imagePath = await uploadImage(req.file, "gallery");
  try {
    const photo = await prisma.galleryPhoto.create({ data: { ...data, imagePath } });
    res.status(201).json({ photo: toPhotoResponse(photo) });
  } catch (error) {
    await deleteImage(imagePath);
    throw error;
  }
});

adminGalleryRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const data = readPhotoInput(req.body);
  const exists = await prisma.galleryPhoto.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw notFound("Photo");
  const photo = await prisma.galleryPhoto.update({ where: { id }, data });
  res.json({ photo: toPhotoResponse(photo) });
});

adminGalleryRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const photo = await prisma.galleryPhoto.findUnique({ where: { id } });
  if (!photo) throw notFound("Photo");
  await prisma.galleryPhoto.delete({ where: { id } });
  await deleteImage(photo.imagePath);
  res.json({ ok: true });
});
