// GET /api/gallery -> the pictures of the Gallery page (public).
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { publicImageUrl } from "../services/storage.js";

export const galleryRouter = Router();

export const GALLERY_ORDER = [{ sortOrder: "asc" }, { createdAt: "desc" }];

export function toPhotoResponse(photo) {
  return {
    id: photo.id,
    url: publicImageUrl(photo.imagePath),
    captionEn: photo.captionEn,
    captionFr: photo.captionFr,
    sortOrder: photo.sortOrder,
    createdAt: photo.createdAt,
  };
}

galleryRouter.get("/", async (req, res) => {
  const photos = await prisma.galleryPhoto.findMany({ orderBy: GALLERY_ORDER });
  res.json({ photos: photos.map(toPhotoResponse) });
});
