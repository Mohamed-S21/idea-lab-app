import { prisma } from "../db/prisma.js";
import { AppError, notFound } from "../utils/AppError.js";
import { isQuestionOpen, toPlayerQuestion } from "../utils/quizzes.js";

export async function canPlay(userId, quiz) {
  if (quiz.status === "DRAFT") return false;
  if (quiz.eventId === null) return true;
  const registration = await prisma.registration.findUnique({
    where: { eventId_userId: { eventId: quiz.eventId, userId } },
    select: { status: true },
  });
  return registration?.status === "REGISTERED";
}

export async function findPlayableQuiz(userId, id) {
  const quiz = await prisma.quiz.findUnique({ where: { id } });
  if (!quiz || !(await canPlay(userId, quiz))) throw notFound("Quiz");
  return quiz;
}

export async function leaderboard(quizId, now = new Date(), limit = 10) {
  const groups = await prisma.quizAnswer.groupBy({
    by: ["userId"],
    where: { quizId, question: { closesAt: { lte: now } } },
    _sum: { points: true },
    orderBy: { _sum: { points: "desc" } },
    take: limit,
  });
  const users = await prisma.user.findMany({
    where: { id: { in: groups.map((group) => group.userId) } },
    select: { id: true, firstName: true, lastName: true },
  });
  const names = new Map(users.map((user) => [user.id, `${user.firstName} ${user.lastName.charAt(0)}.`]));
  return groups.map((group, index) => ({
    rank: index + 1,
    userId: group.userId,
    name: names.get(group.userId) ?? "?",
    points: group._sum.points ?? 0,
  }));
}

async function myScore(quizId, userId, now) {
  const result = await prisma.quizAnswer.aggregate({
    where: { quizId, userId, question: { closesAt: { lte: now } } },
    _sum: { points: true },
  });
  return result._sum.points ?? 0;
}

export async function playerState(quiz, userId) {
  const now = new Date();
  const total = await prisma.quizQuestion.count({ where: { quizId: quiz.id } });
  let question = null;
  let myAnswer = null;
  if (quiz.currentQuestionId) {
    const current = await prisma.quizQuestion.findUnique({ where: { id: quiz.currentQuestionId } });
    const before = await prisma.quizQuestion.count({ where: { quizId: quiz.id, sortOrder: { lt: current.sortOrder } } });
    question = toPlayerQuestion(current, before + 1, total, now);
    const answer = await prisma.quizAnswer.findUnique({ where: { questionId_userId: { questionId: current.id, userId } } });
    if (answer) {
      myAnswer = question.isOpen
        ? { choiceIndex: answer.choiceIndex }
        : { choiceIndex: answer.choiceIndex, isCorrect: answer.isCorrect, points: answer.points };
    }
  }
  const showBoard = quiz.status === "FINISHED" || (question && !question.isOpen);
  return {
    quiz: { id: quiz.id, titleEn: quiz.titleEn, titleFr: quiz.titleFr, status: quiz.status },
    serverNow: now,
    question,
    myAnswer,
    myScore: await myScore(quiz.id, userId, now),
    leaderboard: showBoard ? await leaderboard(quiz.id, now) : null,
  };
}

export async function lockQuiz(tx, id) {
  await tx.$queryRaw`SELECT id FROM "Quiz" WHERE id = ${id} FOR UPDATE`;
  const quiz = await tx.quiz.findUnique({ where: { id } });
  if (!quiz) throw notFound("Quiz");
  return quiz;
}

export function requireStatus(quiz, status, code) {
  if (quiz.status !== status) throw new AppError(409, code, `The quiz must be ${status}.`);
}

export { isQuestionOpen };
