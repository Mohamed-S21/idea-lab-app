// Forms: checking the questions written by the admin and the answers of members.
import { AppError } from "./AppError.js";
import { createValidator } from "./validation.js";

// TEXT = one line, LONG_TEXT = a paragraph, CHOICE = one option, RATING = 1 to 5.
export const FIELD_TYPES = ["TEXT", "LONG_TEXT", "CHOICE", "RATING"];
const MAX_FIELDS = 30;
const MAX_LENGTH = { TEXT: 500, LONG_TEXT: 5000 };

function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// Reads the title, description, open/closed and the optional event of a form.
export function readFormInput(body) {
  const check = createValidator(body);
  const data = {
    titleEn: check.string("titleEn", { required: false, max: 150 }),
    titleFr: check.string("titleFr", { required: false, max: 150 }),
    descriptionEn: check.string("descriptionEn", { required: false, max: 2000 }),
    descriptionFr: check.string("descriptionFr", { required: false, max: 2000 }),
    isOpen: check.boolean("isOpen"),
    eventId: check.integer("eventId", { required: false, min: 1 }),
  };
  if (!data.titleEn && !data.titleFr) check.addError("titleEn", "TITLE_REQUIRED");
  check.done();
  return data;
}

// Reads the list of questions. Each one gets a simple id: q1, q2, q3...
// Errors are returned per question: { "fields.2": "OPTIONS_REQUIRED" }.
export function readFields(input) {
  if (!Array.isArray(input) || input.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { fields: "REQUIRED" });
  }
  if (input.length > MAX_FIELDS) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { fields: "TOO_LONG" });
  }
  const errors = {};
  const fields = input.map((raw, index) => {
    const field = {
      id: `q${index + 1}`,
      labelEn: cleanText(raw?.labelEn, 300),
      labelFr: cleanText(raw?.labelFr, 300),
      type: FIELD_TYPES.includes(raw?.type) ? raw.type : null,
      required: raw?.required === true,
      options: [],
    };
    if (!field.type) errors[`fields.${index}`] = "INVALID";
    else if (!field.labelEn && !field.labelFr) errors[`fields.${index}`] = "TITLE_REQUIRED";
    if (field.type === "CHOICE") {
      field.options = (Array.isArray(raw.options) ? raw.options : [])
        .map((option) => cleanText(option, 100))
        .filter(Boolean)
        .slice(0, 20);
      if (field.options.length < 2) errors[`fields.${index}`] = "OPTIONS_REQUIRED";
    }
    return field;
  });
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", errors);
  }
  return fields;
}

// Checks the answers against the questions. Unknown keys are ignored.
// Returns { q1: "...", q2: 4, ... } with only the answered questions.
export function readAnswers(fields, answers) {
  const input = answers && typeof answers === "object" && !Array.isArray(answers) ? answers : {};
  const errors = {};
  const clean = {};
  for (const field of fields) {
    const value = input[field.id];
    const empty = value === undefined || value === null || value === "";
    if (empty) {
      if (field.required) errors[field.id] = "REQUIRED";
      continue;
    }
    if (field.type === "RATING") {
      const rating = Number(value);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors[field.id] = "INVALID";
      else clean[field.id] = rating;
    } else if (typeof value !== "string") {
      errors[field.id] = "INVALID";
    } else if (field.type === "CHOICE") {
      if (!field.options.includes(value)) errors[field.id] = "INVALID";
      else clean[field.id] = value;
    } else {
      const text = value.trim();
      if (text.length > MAX_LENGTH[field.type]) errors[field.id] = "TOO_LONG";
      else if (text === "" && field.required) errors[field.id] = "REQUIRED";
      else if (text !== "") clean[field.id] = text;
    }
  }
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", errors);
  }
  return clean;
}

export function toFormResponse(form, extra = {}) {
  return {
    id: form.id,
    titleEn: form.titleEn,
    titleFr: form.titleFr,
    descriptionEn: form.descriptionEn,
    descriptionFr: form.descriptionFr,
    fields: form.fields,
    isOpen: form.isOpen,
    eventId: form.eventId,
    event: form.event ? { id: form.event.id, titleEn: form.event.titleEn, titleFr: form.event.titleFr } : null,
    createdAt: form.createdAt,
    ...extra,
  };
}
