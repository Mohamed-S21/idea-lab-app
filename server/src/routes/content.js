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
