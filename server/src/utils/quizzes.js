// Quizzes: checking the admin's questions, scoring, and the JSON for players.
import { AppError } from "./AppError.js";
import { createValidator } from "./validation.js";

const MAX_QUESTIONS = 50;

export function readQuizInput(body) {
  const check = createValidator(body);
  const data = {
    titleEn: check.string("titleEn", { required: false, max: 150 }),
    titleFr: check.string("titleFr", { required: false, max: 150 }),
    eventId: check.integer("eventId", { required: false, min: 1 }),
  };
  if (!data.titleEn && !data.titleFr) check.addError("titleEn", "TITLE_REQUIRED");
  check.done();
  return data;
}

// Each question: a text (EN and/or FR), 2 to 4 options, the index of the
// right option, and a time limit (5 to 120 seconds). Errors per question.
export function readQuestions(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_QUESTIONS) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { questions: "REQUIRED" });
  }
  const errors = {};
  const questions = input.map((raw, index) => {
    const options = (Array.isArray(raw?.options) ? raw.options : [])
      .map((option) => (typeof option === "string" ? option.trim().slice(0, 100) : ""))
      .filter(Boolean);
    const question = {
      textEn: typeof raw?.textEn === "string" ? raw.textEn.trim().slice(0, 300) : "",
      textFr: typeof raw?.textFr === "string" ? raw.textFr.trim().slice(0, 300) : "",
      options,
      correctIndex: Number(raw?.correctIndex),
      timeLimitSec: raw?.timeLimitSec === undefined || raw?.timeLimitSec === "" ? 20 : Number(raw.timeLimitSec),
      sortOrder: index,
    };
    if (!question.textEn && !question.textFr) errors[`questions.${index}`] = "TITLE_REQUIRED";
    else if (options.length < 2 || options.length > 4) errors[`questions.${index}`] = "OPTIONS_REQUIRED";
    else if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= options.length) {
      errors[`questions.${index}`] = "CORRECT_REQUIRED";
    } else if (!Number.isInteger(question.timeLimitSec) || question.timeLimitSec < 5 || question.timeLimitSec > 120) {
      errors[`questions.${index}`] = "INVALID_TIME";
    }
    return question;
  });
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", errors);
  }
  return questions;
}

// Open = started and its time is not over (server clock, never the phone's).
export function isQuestionOpen(question, now = new Date()) {
  return Boolean(question?.openedAt && question?.closesAt && now < question.closesAt);
}

// A right answer gives 500 points, plus up to 500 more for speed.
// A wrong answer gives 0. The time comes from the server, not the browser.
export function pointsFor(question, isCorrect, answeredAt) {
  if (!isCorrect) return 0;
  const total = question.closesAt - question.openedAt;
  const left = Math.max(0, question.closesAt - answeredAt);
  return 500 + Math.round((500 * left) / total);
}

// The question for players. correctIndex only once the question is closed.
export function toPlayerQuestion(question, number, total, now = new Date()) {
  const open = isQuestionOpen(question, now);
  return {
    id: question.id,
    number,
    total,
    textEn: question.textEn,
    textFr: question.textFr,
    options: question.options,
    timeLimitSec: question.timeLimitSec,
    closesAt: question.closesAt,
    isOpen: open,
    ...(open ? {} : { correctIndex: question.correctIndex }),
  };
}
