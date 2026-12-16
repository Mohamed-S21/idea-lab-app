// GET /api/content -> the texts and pictures changed by the admin (public).
// Only the non-empty values are sent; React uses its default for the rest.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { publicImageUrl } from "../services/storage.js";

export const contentRouter = Router();

contentRouter.get("/", async (req, res) => {
  const rows = await prisma.siteContent.findMany();
  const texts = {};
  const images = {};
  for (const row of rows) {
    if (row.valueEn || row.valueFr) texts[row.key] = { en: row.valueEn, fr: row.valueFr };
    if (row.imagePath) images[row.key] = publicImageUrl(row.imagePath);
  }
  res.json({ texts, images });
});
