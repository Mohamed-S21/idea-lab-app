import { createValidator } from "./validation.js";

export function readAnnouncementInput(body, current = null) {
  const check = createValidator(body);
  const data = {
    titleEn: check.string("titleEn", { required: false, max: 150 }),
    titleFr: check.string("titleFr", { required: false, max: 150 }),
    bodyEn: check.string("bodyEn", { required: false, max: 5000 }),
    bodyFr: check.string("bodyFr", { required: false, max: 5000 }),
    isPublic: check.boolean("isPublic"),
  };
  const published = check.boolean("published");

  if (!data.titleEn && !data.titleFr) check.addError("titleEn", "TITLE_REQUIRED");
  check.done();

  data.publishedAt = published ? (current?.publishedAt ?? new Date()) : null;
  return data;
}

export function toAnnouncementResponse(announcement) {
  return {
    id: announcement.id,
    titleEn: announcement.titleEn,
    titleFr: announcement.titleFr,
    bodyEn: announcement.bodyEn,
    bodyFr: announcement.bodyFr,
    isPublic: announcement.isPublic,
    publishedAt: announcement.publishedAt,
    createdAt: announcement.createdAt,
    updatedAt: announcement.updatedAt,
  };
}
