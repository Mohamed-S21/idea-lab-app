// Forms for members: list the open ones, read one, send or change my answers.
// Every route needs a login (requireAuth in routes/index.js).
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { notFound } from "../utils/AppError.js";
import { parseId } from "../utils/validation.js";
import { readAnswers, toFormResponse } from "../utils/forms.js";

export const formsRouter = Router();

const WITH_EVENT = { event: { select: { id: true, titleEn: true, titleFr: true } } };

// An open form, for everybody or for the people registered to its event.
async function canAnswer(userId, form) {
  if (!form.isOpen) return false;
  if (form.eventId === null) return true;
  const registration = await prisma.registration.findUnique({
    where: { eventId_userId: { eventId: form.eventId, userId } },
    select: { status: true },
  });
  return registration?.status === "REGISTERED";
}

// Closed, unknown and not-for-me forms all answer 404.
async function findAnswerableForm(userId, id) {
  const form = await prisma.form.findUnique({ where: { id }, include: WITH_EVENT });
  if (!form || !(await canAnswer(userId, form))) throw notFound("Form");
  return form;
}

// GET /api/forms -> the forms I can answer, and whether I already did
formsRouter.get("/", async (req, res) => {
  const forms = await prisma.form.findMany({ where: { isOpen: true }, orderBy: { createdAt: "desc" }, include: WITH_EVENT });
  const mine = await prisma.formResponse.findMany({ where: { userId: req.user.id }, select: { formId: true } });
  const answered = new Set(mine.map((response) => response.formId));
  const visible = [];
  for (const form of forms) {
    if (await canAnswer(req.user.id, form)) visible.push(toFormResponse(form, { answered: answered.has(form.id) }));
  }
  res.json({ forms: visible });
});

// GET /api/forms/:id -> the form and my answers (or null)
formsRouter.get("/:id", async (req, res) => {
  const form = await findAnswerableForm(req.user.id, parseId(req.params.id));
  const response = await prisma.formResponse.findUnique({ where: { formId_userId: { formId: form.id, userId: req.user.id } } });
  res.json({ form: toFormResponse(form), answers: response?.answers ?? null });
});

// PUT /api/forms/:id/response { answers: { q1: "...", q2: 4 } } -> send or replace
formsRouter.put("/:id/response", async (req, res) => {
  const form = await findAnswerableForm(req.user.id, parseId(req.params.id));
  const answers = readAnswers(form.fields, req.body?.answers);
  const key = { formId_userId: { formId: form.id, userId: req.user.id } };
  await prisma.formResponse.upsert({
    where: key,
    create: { formId: form.id, userId: req.user.id, answers },
    update: { answers },
  });
  res.json({ answers });
});
