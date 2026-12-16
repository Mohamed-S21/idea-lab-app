// Admin: create quizzes and run them live (start, next question, close, finish).
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError, notFound } from "../../utils/AppError.js";
import { parseId } from "../../utils/validation.js";
import { isQuestionOpen, readQuestions, readQuizInput } from "../../utils/quizzes.js";
import { leaderboard, lockQuiz, requireStatus } from "../../services/quiz.js";

export const adminQuizzesRouter = Router();

const QUESTION_ORDER = { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] };

async function checkEvent(eventId) {
  if (eventId !== null && !(await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } }))) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { eventId: "INVALID" });
  }
}

async function loadQuiz(id) {
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: QUESTION_ORDER, event: { select: { id: true, titleEn: true, titleFr: true } } },
  });
  if (!quiz) throw notFound("Quiz");
  return quiz;
}

// GET /api/admin/quizzes
adminQuizzesRouter.get("/", async (req, res) => {
  const quizzes = await prisma.quiz.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { questions: true } }, event: { select: { titleEn: true, titleFr: true } } },
  });
  res.json({
    quizzes: quizzes.map((quiz) => ({
      id: quiz.id, titleEn: quiz.titleEn, titleFr: quiz.titleFr, status: quiz.status,
      questionCount: quiz._count.questions, event: quiz.event,
    })),
  });
});

// POST /api/admin/quizzes { titleEn, titleFr, eventId?, questions: [...] }
adminQuizzesRouter.post("/", async (req, res) => {
  const data = readQuizInput(req.body);
  const questions = readQuestions(req.body?.questions);
  await checkEvent(data.eventId);
  const quiz = await prisma.quiz.create({ data: { ...data, questions: { create: questions } } });
  res.status(201).json({ quiz: await loadQuiz(quiz.id) });
});

// GET /api/admin/quizzes/:id -> with the questions and the right answers
adminQuizzesRouter.get("/:id", async (req, res) => {
  res.json({ quiz: await loadQuiz(parseId(req.params.id)) });
});

// PUT /api/admin/quizzes/:id -> only before the quiz starts
adminQuizzesRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const data = readQuizInput(req.body);
  const questions = readQuestions(req.body?.questions);
  await checkEvent(data.eventId);
  await prisma.$transaction(async (tx) => {
    const quiz = await lockQuiz(tx, id);
    requireStatus(quiz, "DRAFT", "QUIZ_NOT_DRAFT");
    await tx.quizQuestion.deleteMany({ where: { quizId: id } });
    await tx.quiz.update({ where: { id }, data: { ...data, questions: { create: questions } } });
  });
  res.json({ quiz: await loadQuiz(id) });
});

// DELETE /api/admin/quizzes/:id (with its questions and answers)
adminQuizzesRouter.delete("/:id", async (req, res) => {
  const quiz = await loadQuiz(parseId(req.params.id));
  await prisma.quiz.delete({ where: { id: quiz.id } });
  res.json({ ok: true });
});

// POST /api/admin/quizzes/:id/start -> players can join (no question yet)
adminQuizzesRouter.post("/:id/start", async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.$transaction(async (tx) => {
    const quiz = await lockQuiz(tx, id);
    requireStatus(quiz, "DRAFT", "QUIZ_NOT_DRAFT");
    await tx.quiz.update({ where: { id }, data: { status: "LIVE" } });
  });
  res.json(await liveState(id));
});

// POST /api/admin/quizzes/:id/next -> opens the next question with its timer
adminQuizzesRouter.post("/:id/next", async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.$transaction(async (tx) => {
    const quiz = await lockQuiz(tx, id);
    requireStatus(quiz, "LIVE", "QUIZ_NOT_LIVE");
    const questions = await tx.quizQuestion.findMany({ where: { quizId: id }, ...QUESTION_ORDER });
    const currentIndex = questions.findIndex((question) => question.id === quiz.currentQuestionId);
    if (currentIndex >= 0 && isQuestionOpen(questions[currentIndex])) {
      throw new AppError(409, "QUESTION_STILL_OPEN", "Close the current question first.");
    }
    const next = questions[currentIndex + 1];
    if (!next) throw new AppError(409, "NO_MORE_QUESTIONS", "This was the last question.");
    const openedAt = new Date();
    await tx.quizQuestion.update({
      where: { id: next.id },
      data: { openedAt, closesAt: new Date(openedAt.getTime() + next.timeLimitSec * 1000) },
    });
    await tx.quiz.update({ where: { id }, data: { currentQuestionId: next.id } });
  });
  res.json(await liveState(id));
});

// Closes the current question now (if it is still open).
async function closeCurrent(tx, quiz) {
  if (!quiz.currentQuestionId) return;
  const now = new Date();
  await tx.quizQuestion.updateMany({
    where: { id: quiz.currentQuestionId, closesAt: { gt: now } },
    data: { closesAt: now },
  });
}

// POST /api/admin/quizzes/:id/close -> ends the timer of the current question
adminQuizzesRouter.post("/:id/close", async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.$transaction(async (tx) => {
    const quiz = await lockQuiz(tx, id);
    requireStatus(quiz, "LIVE", "QUIZ_NOT_LIVE");
    await closeCurrent(tx, quiz);
  });
  res.json(await liveState(id));
});

// POST /api/admin/quizzes/:id/finish -> final results
adminQuizzesRouter.post("/:id/finish", async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.$transaction(async (tx) => {
    const quiz = await lockQuiz(tx, id);
    requireStatus(quiz, "LIVE", "QUIZ_NOT_LIVE");
    await closeCurrent(tx, quiz);
    await tx.quiz.update({ where: { id }, data: { status: "FINISHED" } });
  });
  res.json(await liveState(id));
});

// What the admin screen shows: the question (with the right answer), how many
// answered each option, how many players, the leaderboard.
async function liveState(id) {
  const now = new Date();
  const quiz = await loadQuiz(id);
  const current = quiz.questions.find((question) => question.id === quiz.currentQuestionId) ?? null;
  const [counts, players] = await Promise.all([
    current
      ? prisma.quizAnswer.groupBy({ by: ["choiceIndex"], where: { questionId: current.id }, _count: { _all: true } })
      : [],
    prisma.quizAnswer.findMany({ where: { quizId: id }, distinct: ["userId"], select: { userId: true } }),
  ]);
  const perOption = current ? current.options.map((_, index) => counts.find((c) => c.choiceIndex === index)?._count._all ?? 0) : [];
  return {
    quiz: { id: quiz.id, titleEn: quiz.titleEn, titleFr: quiz.titleFr, status: quiz.status, questionCount: quiz.questions.length },
    serverNow: now,
    question: current
      ? { ...current, number: quiz.questions.indexOf(current) + 1, isOpen: isQuestionOpen(current, now) }
      : null,
    hasNext: quiz.questions.indexOf(current) < quiz.questions.length - 1,
    answersPerOption: perOption,
    answeredCount: perOption.reduce((sum, n) => sum + n, 0),
    playerCount: players.length,
    leaderboard: await leaderboard(id, now),
  };
}

// GET /api/admin/quizzes/:id/live -> asked every 2 seconds by the admin screen
adminQuizzesRouter.get("/:id/live", async (req, res) => {
  res.json(await liveState(parseId(req.params.id)));
});
