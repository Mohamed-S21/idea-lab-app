// Live quiz for players (login required: requireAuth in routes/index.js).
// The page asks GET /state every 2 seconds; answers go to POST /answer.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/AppError.js";
import { createValidator, parseId } from "../utils/validation.js";
import { pointsFor, isQuestionOpen } from "../utils/quizzes.js";
import { canPlay, findPlayableQuiz, playerState } from "../services/quiz.js";

export const quizzesRouter = Router();

// GET /api/quizzes -> the live quizzes I can play
quizzesRouter.get("/", async (req, res) => {
  const quizzes = await prisma.quiz.findMany({ where: { status: "LIVE" }, orderBy: { updatedAt: "desc" } });
  const mine = [];
  for (const quiz of quizzes) {
    if (await canPlay(req.user.id, quiz)) mine.push({ id: quiz.id, titleEn: quiz.titleEn, titleFr: quiz.titleFr, status: quiz.status });
  }
  res.json({ quizzes: mine });
});

// GET /api/quizzes/:id/state
quizzesRouter.get("/:id/state", async (req, res) => {
  const quiz = await findPlayableQuiz(req.user.id, parseId(req.params.id));
  res.json(await playerState(quiz, req.user.id));
});

// POST /api/quizzes/:id/answer { questionId, choiceIndex }
quizzesRouter.post("/:id/answer", async (req, res) => {
  const quiz = await findPlayableQuiz(req.user.id, parseId(req.params.id));
  const check = createValidator(req.body);
  const questionId = check.integer("questionId", { min: 1 });
  const choiceIndex = check.integer("choiceIndex", { min: 0, max: 3 });
  check.done();

  // The time of the answer is the SERVER's time, taken right now.
  const now = new Date();
  const question = await prisma.quizQuestion.findUnique({ where: { id: questionId } });
  if (quiz.status !== "LIVE" || !question || question.id !== quiz.currentQuestionId || !isQuestionOpen(question, now)) {
    throw new AppError(409, "QUESTION_CLOSED", "This question is closed.");
  }
  if (choiceIndex >= question.options.length) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { choiceIndex: "INVALID" });
  }

  const isCorrect = choiceIndex === question.correctIndex;
  try {
    await prisma.quizAnswer.create({
      data: { quizId: quiz.id, questionId, userId: req.user.id, choiceIndex, isCorrect, points: pointsFor(question, isCorrect, now), answeredAt: now },
    });
  } catch (error) {
    // The database refuses a second answer (@@unique questionId + userId), even
    // if two clicks arrive at the same moment.
    if (error.code === "P2002") throw new AppError(409, "ALREADY_ANSWERED", "You already answered this question.");
    throw error;
  }
  // We do not say if it is right: that comes when the question closes.
  res.status(201).json({ choiceIndex });
});
