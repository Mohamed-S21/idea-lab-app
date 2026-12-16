// Admin: create forms, open or close them, read the answers, export them as CSV.
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError, notFound } from "../../utils/AppError.js";
import { parseId } from "../../utils/validation.js";
import { memberCode } from "../../utils/users.js";
import { sendCsv } from "../../utils/csv.js";
import { readFields, readFormInput, toFormResponse } from "../../utils/forms.js";

export const adminFormsRouter = Router();

const WITH_EVENT_AND_COUNT = {
  event: { select: { id: true, titleEn: true, titleFr: true } },
  _count: { select: { responses: true } },
};

async function findForm(id) {
  const form = await prisma.form.findUnique({ where: { id }, include: WITH_EVENT_AND_COUNT });
  if (!form) throw notFound("Form");
  return form;
}

async function checkEvent(eventId) {
  if (eventId !== null && !(await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } }))) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { eventId: "INVALID" });
  }
}

// Same questions? Compared property by property: Postgres (JSONB) does not keep
// the order of the keys, so comparing two JSON strings would see false changes.
function sameFields(a, b) {
  const describe = (field) => [field.id, field.labelEn, field.labelFr, field.type, field.required, (field.options ?? []).join("\n")].join("|");
  return a.length === b.length && a.every((field, index) => describe(field) === describe(b[index]));
}

const withCount = (form) => toFormResponse(form, { responseCount: form._count.responses });

// GET /api/admin/forms
adminFormsRouter.get("/", async (req, res) => {
  const forms = await prisma.form.findMany({ orderBy: { createdAt: "desc" }, include: WITH_EVENT_AND_COUNT });
  res.json({ forms: forms.map(withCount) });
});

// POST /api/admin/forms { title..., isOpen, eventId?, fields: [...] }
adminFormsRouter.post("/", async (req, res) => {
  const data = readFormInput(req.body);
  const fields = readFields(req.body?.fields);
  await checkEvent(data.eventId);
  const form = await prisma.form.create({ data: { ...data, fields }, include: WITH_EVENT_AND_COUNT });
  res.status(201).json({ form: withCount(form) });
});

// GET /api/admin/forms/:id
adminFormsRouter.get("/:id", async (req, res) => {
  res.json({ form: withCount(await findForm(parseId(req.params.id))) });
});

// PUT /api/admin/forms/:id -> the questions can change only while nobody answered
adminFormsRouter.put("/:id", async (req, res) => {
  const current = await findForm(parseId(req.params.id));
  const data = readFormInput(req.body);
  const fields = readFields(req.body?.fields);
  await checkEvent(data.eventId);
  if (current._count.responses > 0 && !sameFields(fields, current.fields)) {
    throw new AppError(409, "FORM_LOCKED", "Questions cannot change after the first answer.");
  }
  const form = await prisma.form.update({ where: { id: current.id }, data: { ...data, fields }, include: WITH_EVENT_AND_COUNT });
  res.json({ form: withCount(form) });
});

// DELETE /api/admin/forms/:id -> the form and all its answers
adminFormsRouter.delete("/:id", async (req, res) => {
  const form = await findForm(parseId(req.params.id));
  await prisma.form.delete({ where: { id: form.id } });
  res.json({ ok: true });
});

async function loadResponses(formId) {
  return prisma.formResponse.findMany({
    where: { formId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
  });
}

// GET /api/admin/forms/:id/responses
adminFormsRouter.get("/:id/responses", async (req, res) => {
  const form = await findForm(parseId(req.params.id));
  const responses = await loadResponses(form.id);
  res.json({
    form: withCount(form),
    responses: responses.map((response) => ({
      id: response.id,
      member: { name: `${response.user.firstName} ${response.user.lastName}`, email: response.user.email, memberCode: memberCode(response.user.id) },
      answers: response.answers,
      updatedAt: response.updatedAt,
    })),
  });
});

// GET /api/admin/forms/:id/responses.csv -> one line per member, one column per question
adminFormsRouter.get("/:id/responses.csv", async (req, res) => {
  const form = await findForm(parseId(req.params.id));
  const responses = await loadResponses(form.id);
  const header = ["Member code", "Name", "Email", "Answered", ...form.fields.map((field) => field.labelEn || field.labelFr)];
  const rows = responses.map((response) => [
    memberCode(response.user.id),
    `${response.user.firstName} ${response.user.lastName}`,
    response.user.email,
    response.updatedAt.toISOString().slice(0, 16).replace("T", " "),
    ...form.fields.map((field) => response.answers[field.id] ?? ""),
  ]);
  sendCsv(res, `form-${form.id}-answers.csv`, header, rows);
});
