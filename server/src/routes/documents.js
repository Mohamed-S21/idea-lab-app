// Documents of an event (slides, report...): upload before the deadline,
// list, download with a short signed link, delete. Every route needs a login (requireAuth).
// Who may see a document: its owner, their CURRENT teammates, and the admins.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError, notFound } from "../utils/AppError.js";
import { parseId } from "../utils/validation.js";
import { areUploadsOpen } from "../utils/events.js";
import { documentUpload, requireFile } from "../middleware/upload.js";
import { deleteDocument, signedDocumentUrl, uploadDocument } from "../services/storage.js";

// Mounted on /api/events (the documents of one event) and /api/documents (one document).
export const eventDocumentsRouter = Router();
export const documentsRouter = Router();

const MAX_DOCUMENTS_PER_MEMBER = 5;

export function toDocumentResponse(document) {
  return {
    id: document.id,
    fileName: document.fileName,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    createdAt: document.createdAt,
    owner: document.user ? { id: document.user.id, name: `${document.user.firstName} ${document.user.lastName}` } : undefined,
  };
}

const WITH_OWNER = { user: { select: { id: true, firstName: true, lastName: true } } };

// The ids of the people whose documents I may see for this event: me and my teammates.
async function visibleOwners(userId, eventId) {
  const membership = await prisma.teamMember.findUnique({ where: { eventId_userId: { eventId, userId } } });
  if (!membership) return [userId];
  const team = await prisma.teamMember.findMany({ where: { teamId: membership.teamId }, select: { userId: true } });
  return team.map((member) => member.userId);
}

// A clean file name for the download: no folders, no strange characters,
// and the extension of the REAL type.
function cleanFileName(original, extension) {
  const base = String(original || "document")
    .replace(/\.[^.]*$/, "")
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .slice(0, 100);
  return `${base || "document"}.${extension}`;
}

// GET /api/events/:id/documents -> my documents and my teammates' documents
eventDocumentsRouter.get("/:id/documents", requireAuth, async (req, res) => {
  const eventId = parseId(req.params.id);
  const owners = await visibleOwners(req.user.id, eventId);
  const documents = await prisma.document.findMany({
    where: { eventId, userId: { in: owners } },
    orderBy: { createdAt: "desc" },
    include: WITH_OWNER,
  });
  res.json({ documents: documents.map(toDocumentResponse) });
});

// POST /api/events/:id/documents (form field "file")
eventDocumentsRouter.post("/:id/documents", requireAuth, documentUpload, async (req, res) => {
  const eventId = parseId(req.params.id);
  requireFile(req);

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.status === "DRAFT") throw notFound("Event");
  const registration = await prisma.registration.findUnique({ where: { eventId_userId: { eventId, userId: req.user.id } } });
  if (registration?.status !== "REGISTERED") throw new AppError(403, "NOT_REGISTERED", "Register for the event first.");
  if (!areUploadsOpen(event)) throw new AppError(409, "UPLOADS_CLOSED", "Uploads are closed for this event.");

  const count = await prisma.document.count({ where: { eventId, userId: req.user.id } });
  if (count >= MAX_DOCUMENTS_PER_MEMBER) {
    throw new AppError(409, "TOO_MANY_DOCUMENTS", `${MAX_DOCUMENTS_PER_MEMBER} documents at most per event.`);
  }

  const stored = await uploadDocument(req.file, `events/${eventId}`);
  try {
    const document = await prisma.document.create({
      data: {
        eventId,
        userId: req.user.id,
        storagePath: stored.path,
        fileName: cleanFileName(req.file.originalname, stored.extension),
        mimeType: stored.mimeType,
        sizeBytes: req.file.size,
      },
      include: WITH_OWNER,
    });
    res.status(201).json({ document: toDocumentResponse(document) });
  } catch (error) {
    await deleteDocument(stored.path);
    throw error;
  }
});

// Finds a document the logged-in person may see. Otherwise 404:
// we do not even say that the document exists.
async function findVisibleDocument(user, id) {
  const document = await prisma.document.findUnique({ where: { id }, include: { event: true } });
  if (!document) throw notFound("Document");
  if (user.role === "ADMIN" || document.userId === user.id) return document;
  const owners = await visibleOwners(user.id, document.eventId);
  if (!owners.includes(document.userId)) throw notFound("Document");
  return document;
}

// GET /api/documents/:id/link -> { url } valid 60 seconds
documentsRouter.get("/:id/link", requireAuth, async (req, res) => {
  const document = await findVisibleDocument(req.user, parseId(req.params.id));
  res.json({ url: await signedDocumentUrl(document.storagePath, document.fileName) });
});

// DELETE /api/documents/:id -> the owner while uploads are open, or an admin
documentsRouter.delete("/:id", requireAuth, async (req, res) => {
  const document = await findVisibleDocument(req.user, parseId(req.params.id));
  const isAdmin = req.user.role === "ADMIN";
  if (!isAdmin && document.userId !== req.user.id) throw new AppError(403, "FORBIDDEN", "Only the owner can delete this document.");
  if (!isAdmin && !areUploadsOpen(document.event)) throw new AppError(409, "UPLOADS_CLOSED", "Uploads are closed for this event.");

  await prisma.document.delete({ where: { id: document.id } });
  await deleteDocument(document.storagePath);
  res.json({ ok: true });
});
