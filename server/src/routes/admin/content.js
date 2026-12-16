// Admin: change the texts (EN/FR) and pictures of the home and about pages.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { imageUpload, requireFile } from "../../middleware/upload.js";
import { deleteImage, publicImageUrl, replaceImage } from "../../services/storage.js";
import { CONTENT_IMAGES, CONTENT_TEXTS } from "../../utils/siteContent.js";

export const adminContentRouter = Router();

const MAX_TEXT = 2000;

// GET /api/admin/content -> every key, filled or not
adminContentRouter.get("/", async (req, res) => {
  const rows = new Map((await prisma.siteContent.findMany()).map((row) => [row.key, row]));
  res.json({
    texts: CONTENT_TEXTS.map((key) => ({
      key,
      valueEn: rows.get(key)?.valueEn ?? "",
      valueFr: rows.get(key)?.valueFr ?? "",
    })),
    images: CONTENT_IMAGES.map((key) => ({ key, url: publicImageUrl(rows.get(key)?.imagePath) })),
  });
});

// PUT /api/admin/content/texts { texts: { "home.tagline": { valueEn, valueFr }, ... } }
adminContentRouter.put("/texts", async (req, res) => {
  const texts = req.body?.texts;
  if (!texts || typeof texts !== "object" || Array.isArray(texts)) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { texts: "REQUIRED" });
  }

  // Only known keys and short strings: the admin cannot create random keys.
  const errors = {};
  const updates = [];
  for (const [key, value] of Object.entries(texts)) {
    if (!CONTENT_TEXTS.includes(key)) {
      errors[key] = "INVALID";
      continue;
    }
    const valueEn = typeof value?.valueEn === "string" ? value.valueEn.trim() : "";
    const valueFr = typeof value?.valueFr === "string" ? value.valueFr.trim() : "";
    if (valueEn.length > MAX_TEXT || valueFr.length > MAX_TEXT) errors[key] = "TOO_LONG";
    else updates.push({ key, valueEn, valueFr });
  }
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", errors);
  }

  // All the texts are saved together, or none of them.
  await prisma.$transaction(
    updates.map(({ key, valueEn, valueFr }) =>
      prisma.siteContent.upsert({
        where: { key },
        create: { key, valueEn, valueFr },
        update: { valueEn, valueFr },
      }),
    ),
  );
  res.json({ ok: true, saved: updates.length });
});

function readImageKey(req) {
  const { key } = req.params;
  if (!CONTENT_IMAGES.includes(key)) throw new AppError(404, "NOT_FOUND", "Unknown picture.");
  return key;
}

// POST /api/admin/content/images/:key (form field "file")
adminContentRouter.post("/images/:key", imageUpload, async (req, res) => {
  const key = readImageKey(req);
  requireFile(req);
  const current = await prisma.siteContent.findUnique({ where: { key } });
  const row = await replaceImage(req.file, "site", current?.imagePath, (imagePath) =>
    prisma.siteContent.upsert({ where: { key }, create: { key, imagePath }, update: { imagePath } }),
  );
  res.json({ key, url: publicImageUrl(row.imagePath) });
});

// DELETE /api/admin/content/images/:key -> back to the default picture
adminContentRouter.delete("/images/:key", async (req, res) => {
  const key = readImageKey(req);
  const current = await prisma.siteContent.findUnique({ where: { key } });
  if (current?.imagePath) {
    await prisma.siteContent.update({ where: { key }, data: { imagePath: "" } });
    await deleteImage(current.imagePath);
  }
  res.json({ key, url: "" });
});
