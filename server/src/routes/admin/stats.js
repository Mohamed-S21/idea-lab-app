import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { sortEvents } from "../../utils/events.js";

export const adminStatsRouter = Router();

adminStatsRouter.get("/", async (req, res) => {
  const events = sortEvents(await prisma.event.findMany({ where: { status: { not: "DRAFT" } } }));
  const ids = events.map((event) => event.id);
  const [byStatus, present, quizPlayers] = await Promise.all([
    prisma.registration.groupBy({ by: ["eventId", "status"], where: { eventId: { in: ids } }, _count: { _all: true } }),
    prisma.registration.groupBy({ by: ["eventId"], where: { eventId: { in: ids }, checkedInAt: { not: null } }, _count: { _all: true } }),
    prisma.user.count({ where: { quizAnswers: { some: {} } } }),
  ]);

  const count = (eventId, status) => byStatus.find((g) => g.eventId === eventId && g.status === status)?._count._all ?? 0;
  const rows = events.map((event) => {
    const registered = count(event.id, "REGISTERED");
    const checkedIn = present.find((g) => g.eventId === event.id)?._count._all ?? 0;
    return {
      id: event.id,
      titleEn: event.titleEn,
      titleFr: event.titleFr,
      startsAt: event.startsAt,
      status: event.status,
      registered,
      waitlisted: count(event.id, "WAITLISTED"),
      cancelled: count(event.id, "CANCELLED"),
      checkedIn,
      attendanceRate: registered > 0 ? Math.round((checkedIn / registered) * 100) : null,
    };
  });

  const totalRegistered = rows.reduce((sum, row) => sum + row.registered, 0);
  const totalCheckedIn = rows.reduce((sum, row) => sum + row.checkedIn, 0);
  res.json({
    events: rows,
    totals: {
      registered: totalRegistered,
      checkedIn: totalCheckedIn,
      attendanceRate: totalRegistered > 0 ? Math.round((totalCheckedIn / totalRegistered) * 100) : null,
      quizPlayers,
    },
  });
});
