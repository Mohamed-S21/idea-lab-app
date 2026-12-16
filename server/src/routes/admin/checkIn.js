import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";
import { checkIn, findByMember, findByToken, toCheckInResponse } from "../../services/checkIn.js";

export const adminCheckInRouter = Router();

adminCheckInRouter.get("/check-in/:token", async (req, res) => {
  res.json(toCheckInResponse(await findByToken(req.params.token)));
});

adminCheckInRouter.post("/check-in/:token", async (req, res) => {
  const registration = await checkIn(await findByToken(req.params.token));
  res.json(toCheckInResponse(registration));
});

adminCheckInRouter.post("/events/:id/check-in", async (req, res) => {
  const eventId = parseId(req.params.id);
  const check = createValidator(req.body);
  const query = check.string("query", { max: 254 });
  check.done();
  const registration = await checkIn(await findByMember(eventId, query));
  res.json(toCheckInResponse(registration));
});

adminCheckInRouter.delete("/events/:id/check-in/:userId", async (req, res) => {
  const eventId = parseId(req.params.id);
  const userId = parseId(req.params.userId);
  const result = await prisma.registration.updateMany({
    where: { eventId, userId },
    data: { checkedInAt: null },
  });
  if (result.count === 0) throw notFound("Registration");
  res.json({ ok: true });
});
