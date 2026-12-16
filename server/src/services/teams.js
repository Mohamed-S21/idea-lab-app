// Teams of an event: create, join with a code, leave.
// The rules: only REGISTERED members of an event with teams; one team per member
// and per event; a team has teamMaxSize members at most.
import { randomInt } from "node:crypto";
import { prisma } from "../db/prisma.js";
import { AppError, notFound } from "../utils/AppError.js";
import { isPastEvent } from "../utils/events.js";

// No 0/O or 1/I: the code is easy to read and to type.
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newTeamCode() {
  return Array.from({ length: 6 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
}

// Checks the event and the member's registration for every team action.
export async function requireTeamEvent(tx, userId, eventId) {
  const event = await tx.event.findUnique({ where: { id: eventId } });
  if (!event || event.status === "DRAFT") throw notFound("Event");
  if (!event.teamsEnabled) throw new AppError(409, "TEAMS_DISABLED", "This event has no teams.");
  if (event.status === "CANCELLED") throw new AppError(409, "EVENT_CANCELLED", "This event was cancelled.");
  if (isPastEvent(event)) throw new AppError(409, "EVENT_PAST", "This event is over.");

  const registration = await tx.registration.findUnique({ where: { eventId_userId: { eventId, userId } } });
  if (registration?.status !== "REGISTERED") {
    throw new AppError(403, "NOT_REGISTERED", "Register for the event first.");
  }
  return event;
}

// The member's team for this event, with its members (or null).
export function findMyTeam(userId, eventId) {
  return prisma.team.findFirst({
    where: { eventId, members: { some: { userId } } },
    include: {
      members: {
        orderBy: { joinedAt: "asc" },
        include: { user: { select: { id: true, firstName: true, lastName: true } } },
      },
    },
  });
}

export function createTeam(userId, eventId, name) {
  return prisma.$transaction(async (tx) => {
    await requireTeamEvent(tx, userId, eventId);
    const already = await tx.teamMember.findUnique({ where: { eventId_userId: { eventId, userId } } });
    if (already) throw new AppError(409, "ALREADY_IN_TEAM", "You are already in a team for this event.");

    const taken = await tx.team.findUnique({ where: { eventId_name: { eventId, name } } });
    if (taken) throw new AppError(409, "TEAM_NAME_TAKEN", "Another team already has this name.", { name: "TEAM_NAME_TAKEN" });

    // A collision of two random codes is very unlikely, but we check anyway.
    let code = newTeamCode();
    while (await tx.team.findUnique({ where: { code } })) code = newTeamCode();

    const team = await tx.team.create({ data: { eventId, name, code } });
    // If the same member sends two "create" at once, the database refuses the
    // second membership (@@unique eventId + userId) and this transaction is cancelled.
    await tx.teamMember.create({ data: { teamId: team.id, userId, eventId } });
    return team;
  });
}

export function joinTeam(userId, eventId, code) {
  return prisma.$transaction(async (tx) => {
    const event = await requireTeamEvent(tx, userId, eventId);
    const team = await tx.team.findUnique({ where: { code } });
    if (!team || team.eventId !== eventId) throw new AppError(404, "TEAM_NOT_FOUND", "No team has this code for this event.");

    // Lock the team row: two people cannot take the last place at the same moment.
    await tx.$queryRaw`SELECT id FROM "Team" WHERE id = ${team.id} FOR UPDATE`;
    const already = await tx.teamMember.findUnique({ where: { eventId_userId: { eventId, userId } } });
    if (already) throw new AppError(409, "ALREADY_IN_TEAM", "You are already in a team for this event.");

    const size = await tx.teamMember.count({ where: { teamId: team.id } });
    if (size >= event.teamMaxSize) throw new AppError(409, "TEAM_FULL", "This team is full.");

    await tx.teamMember.create({ data: { teamId: team.id, userId, eventId } });
    return team;
  });
}

// Leaves the team of this event (if any). The last member leaving deletes the team.
// Used by "leave" and when a member cancels their registration.
export async function leaveTeam(tx, userId, eventId) {
  const membership = await tx.teamMember.findUnique({ where: { eventId_userId: { eventId, userId } } });
  if (!membership) return false;
  await tx.$queryRaw`SELECT id FROM "Team" WHERE id = ${membership.teamId} FOR UPDATE`;
  await tx.teamMember.delete({ where: { teamId_userId: { teamId: membership.teamId, userId } } });
  const left = await tx.teamMember.count({ where: { teamId: membership.teamId } });
  if (left === 0) await tx.team.delete({ where: { id: membership.teamId } });
  return true;
}

// The JSON for my team. The code is shown only to its members (it is the invitation).
export function toTeamResponse(team, maxSize) {
  return {
    id: team.id,
    name: team.name,
    code: team.code,
    maxSize,
    members: team.members.map((member) => ({
      id: member.user.id,
      name: `${member.user.firstName} ${member.user.lastName}`,
    })),
  };
}
