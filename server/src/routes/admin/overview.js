// GET /api/admin/overview -> everything the admin home page shows at a glance:
// key numbers, the next events, a "to prepare" list and the recent activity.
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { getEmailQuota } from "../../services/email.js";
import { isPastEvent, sortEvents } from "../../utils/events.js";
import { memberCode } from "../../utils/users.js";

export const adminOverviewRouter = Router();

const DAY = 24 * 60 * 60 * 1000;
const name = (user) => `${user.firstName} ${user.lastName}`;

// The next events (published, not over), with what the admin needs to follow them.
async function upcomingEvents(now) {
  const events = sortEvents(await prisma.event.findMany({ where: { status: "PUBLISHED" } }), now)
    .filter((event) => !isPastEvent(event, now))
    .slice(0, 5);
  return Promise.all(
    events.map(async (event) => {
      const [registered, waitlisted, checklistItems, teams, documents] = await Promise.all([
        prisma.registration.count({ where: { eventId: event.id, status: "REGISTERED" } }),
        prisma.registration.count({ where: { eventId: event.id, status: "WAITLISTED" } }),
        prisma.checklistItem.count({ where: { eventId: event.id } }),
        prisma.team.count({ where: { eventId: event.id } }),
        prisma.document.count({ where: { eventId: event.id } }),
      ]);
      return {
        id: event.id, titleEn: event.titleEn, titleFr: event.titleFr, type: event.type,
        startsAt: event.startsAt, place: event.place, capacity: event.capacity,
        teamsEnabled: event.teamsEnabled, uploadDeadline: event.uploadDeadline,
        registered, waitlisted, checklistItems, teams, documents,
      };
    }),
  );
}

// "To prepare": short reminders computed from the data. Each one has a type
// (translated by React), the values to show, and the admin page to open.
function toPrepare({ upcoming, pendingApplications, drafts, liveQuizzes, quota, openForms }, now) {
  const items = [];
  if (pendingApplications > 0) items.push({ type: "APPLICATIONS", n: pendingApplications, link: "/admin/positions" });
  for (const quiz of liveQuizzes) items.push({ type: "QUIZ_LIVE", titleEn: quiz.titleEn, titleFr: quiz.titleFr, link: `/admin/quizzes/${quiz.id}/live` });
  for (const event of upcoming) {
    const link = `/admin/events/${event.id}`;
    const titles = { titleEn: event.titleEn, titleFr: event.titleFr };
    if (!event.startsAt) {
      items.push({ type: "NO_DATE", ...titles, link });
      continue;
    }
    const daysLeft = Math.ceil((event.startsAt - now) / DAY);
    if (daysLeft <= 7) items.push({ type: "SOON", ...titles, n: daysLeft, registered: event.registered, link });
    if (daysLeft <= 30 && !event.place) items.push({ type: "NO_PLACE", ...titles, link });
    if (daysLeft <= 14 && event.checklistItems === 0) items.push({ type: "NO_CHECKLIST", ...titles, link });
    if (event.uploadDeadline && event.uploadDeadline > now && event.uploadDeadline - now <= 3 * DAY) {
      items.push({ type: "DEADLINE", ...titles, date: event.uploadDeadline, link });
    }
  }
  if (drafts > 0) items.push({ type: "DRAFTS", n: drafts, link: "/admin/events" });
  for (const form of openForms) {
    items.push({ type: "FORM_OPEN", titleEn: form.titleEn, titleFr: form.titleFr, n: form._count.responses, link: `/admin/forms/${form.id}/responses` });
  }
  if (quota.remaining < 20) items.push({ type: "EMAILS_LOW", n: quota.remaining, link: "/admin/emails" });
  return items;
}

adminOverviewRouter.get("/", async (req, res) => {
  const now = new Date();
  const [members, admins, pendingApplications, drafts, quota, upcoming, liveQuizzes, openForms, ideas] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true, role: "ADMIN" } }),
    prisma.application.count({ where: { status: "PENDING" } }),
    prisma.event.count({ where: { status: "DRAFT" } }),
    getEmailQuota(),
    upcomingEvents(now),
    prisma.quiz.findMany({ where: { status: "LIVE" }, select: { id: true, titleEn: true, titleFr: true } }),
    prisma.form.findMany({ where: { isOpen: true }, select: { id: true, titleEn: true, titleFr: true, _count: { select: { responses: true } } } }),
    prisma.idea.count({ where: { isHidden: false } }),
  ]);

  // Recent activity (newest first, a few lines each).
  const [newMembers, registrations, announcements, emails, recentIdeas] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, firstName: true, lastName: true, createdAt: true, isDemo: true } }),
    prisma.registration.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { user: { select: { firstName: true, lastName: true } }, event: { select: { id: true, titleEn: true, titleFr: true } } },
    }),
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 3, select: { id: true, titleEn: true, titleFr: true, publishedAt: true, isPublic: true } }),
    prisma.emailLog.findMany({ where: { kind: "GROUP" }, orderBy: { createdAt: "desc" }, take: 3, select: { id: true, subject: true, recipientCount: true, status: true, createdAt: true } }),
    prisma.idea.findMany({ where: { isHidden: false }, orderBy: { createdAt: "desc" }, take: 3, include: { _count: { select: { votes: true } } } }),
  ]);

  res.json({
    stats: {
      members,
      admins,
      upcomingEvents: upcoming.length,
      pendingApplications,
      emailsLeft: quota.remaining,
      ideas,
    },
    upcoming,
    toPrepare: toPrepare({ upcoming, pendingApplications, drafts, liveQuizzes, quota, openForms }, now),
    recent: {
      members: newMembers.map((user) => ({ id: user.id, name: name(user), memberCode: memberCode(user.id), createdAt: user.createdAt, isDemo: user.isDemo })),
      registrations: registrations.map((r) => ({ id: r.id, name: name(r.user), status: r.status, date: r.updatedAt, event: r.event })),
      announcements,
      emails,
      ideas: recentIdeas.map((idea) => ({ id: idea.id, title: idea.title, votes: idea._count.votes, createdAt: idea.createdAt })),
    },
  });
});
