// The idea board (logged-in members: requireAuth in routes/index.js).
// Share an idea, vote for others' ideas, delete my own. Admins can hide an idea.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { AppError, notFound } from "../utils/AppError.js";
import { createValidator, parseId } from "../utils/validation.js";

export const ideasRouter = Router();

const IDEAS_PER_DAY = 5;

function toIdeaResponse(idea, user) {
  return {
    id: idea.id,
    title: idea.title,
    description: idea.description,
    author: `${idea.author.firstName} ${idea.author.lastName.charAt(0)}.`,
    isMine: idea.authorId === user.id,
    isHidden: idea.isHidden,
    voteCount: idea._count.votes,
    votedByMe: idea.votes.length > 0,
    createdAt: idea.createdAt,
  };
}

function ideaInclude(userId) {
  return {
    author: { select: { firstName: true, lastName: true } },
    _count: { select: { votes: true } },
    votes: { where: { userId }, select: { userId: true } },
  };
}

async function findIdea(id, user) {
  const idea = await prisma.idea.findUnique({ where: { id }, include: ideaInclude(user.id) });
  // A hidden idea does not exist for members (only admins see it).
  if (!idea || (idea.isHidden && user.role !== "ADMIN")) throw notFound("Idea");
  return idea;
}

// GET /api/ideas -> most voted first
ideasRouter.get("/", async (req, res) => {
  const ideas = await prisma.idea.findMany({
    where: req.user.role === "ADMIN" ? {} : { isHidden: false },
    orderBy: [{ votes: { _count: "desc" } }, { createdAt: "desc" }],
    include: ideaInclude(req.user.id),
    take: 100,
  });
  res.json({ ideas: ideas.map((idea) => toIdeaResponse(idea, req.user)) });
});

// POST /api/ideas { title, description }
ideasRouter.post("/", async (req, res) => {
  const check = createValidator(req.body);
  const title = check.string("title", { min: 5, max: 120 });
  const description = check.string("description", { required: false, max: 2000 });
  check.done();

  // At most 5 ideas a day per member, so nobody can flood the board.
  // The count and the insert happen in one transaction with a lock on THIS
  // member (an "advisory lock": key 1 = ideas, then the user id). Ten requests
  // sent at the same moment wait for each other, so they cannot all pass the count.
  const created = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(1, ${req.user.id})`;
    const today = await tx.idea.count({ where: { authorId: req.user.id, createdAt: { gte: new Date(Date.now() - 86400e3) } } });
    if (today >= IDEAS_PER_DAY) throw new AppError(429, "TOO_MANY_IDEAS", "5 ideas a day at most.");
    return tx.idea.create({ data: { title, description, authorId: req.user.id } });
  });

  const idea = await prisma.idea.findUnique({ where: { id: created.id }, include: ideaInclude(req.user.id) });
  res.status(201).json({ idea: toIdeaResponse(idea, req.user) });
});

// POST /api/ideas/:id/vote and DELETE /api/ideas/:id/vote
ideasRouter.post("/:id/vote", async (req, res) => {
  const idea = await findIdea(parseId(req.params.id), req.user);
  if (idea.authorId === req.user.id) throw new AppError(409, "OWN_IDEA", "You cannot vote for your own idea.");
  // upsert: voting twice is harmless (still one vote).
  await prisma.ideaVote.upsert({
    where: { ideaId_userId: { ideaId: idea.id, userId: req.user.id } },
    create: { ideaId: idea.id, userId: req.user.id },
    update: {},
  });
  res.json({ idea: toIdeaResponse(await findIdea(idea.id, req.user), req.user) });
});

ideasRouter.delete("/:id/vote", async (req, res) => {
  const idea = await findIdea(parseId(req.params.id), req.user);
  await prisma.ideaVote.deleteMany({ where: { ideaId: idea.id, userId: req.user.id } });
  res.json({ idea: toIdeaResponse(await findIdea(idea.id, req.user), req.user) });
});

// DELETE /api/ideas/:id -> the author or an admin
ideasRouter.delete("/:id", async (req, res) => {
  const idea = await findIdea(parseId(req.params.id), req.user);
  if (idea.authorId !== req.user.id && req.user.role !== "ADMIN") {
    throw new AppError(403, "FORBIDDEN", "Only the author can delete this idea.");
  }
  await prisma.idea.delete({ where: { id: idea.id } });
  res.json({ ok: true });
});

// PATCH /api/ideas/:id { isHidden } -> admins only (for example a rude message)
ideasRouter.patch("/:id", requireRole("ADMIN"), async (req, res) => {
  const idea = await findIdea(parseId(req.params.id), req.user);
  const check = createValidator(req.body);
  const isHidden = check.boolean("isHidden");
  check.done();
  await prisma.idea.update({ where: { id: idea.id }, data: { isHidden } });
  res.json({ idea: toIdeaResponse(await findIdea(idea.id, req.user), req.user) });
});
