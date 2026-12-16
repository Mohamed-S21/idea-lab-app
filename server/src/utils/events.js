// Helpers about events: reading the admin form, deciding if an event is over,
// and building the JSON we send to React.
import { createValidator } from "./validation.js";
import { publicImageUrl } from "../services/storage.js";

export const EVENT_TYPES = ["WORKSHOP", "PITCH", "NETWORKING", "HACKATHON", "TALK", "MEETUP", "COMPETITION", "OTHER"];
export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"];

// An event is over when its end (or its start) is in the past.
// An event without a date ("Date to be announced") is never over.
export function isPastEvent(event, now = new Date()) {
  const lastMoment = event.endsAt ?? event.startsAt;
  return lastMoment !== null && lastMoment < now;
}

// Order for lists: upcoming events (soonest first), then "date to be announced",
// then past events (most recent first).
export function sortEvents(events, now = new Date()) {
  const rank = (event) => (isPastEvent(event, now) ? 2 : event.startsAt ? 0 : 1);
  return [...events].sort((a, b) => {
    const byRank = rank(a) - rank(b);
    if (byRank !== 0) return byRank;
    if (rank(a) === 0) return a.startsAt - b.startsAt;
    if (rank(a) === 2) return (b.startsAt ?? 0) - (a.startsAt ?? 0);
    return a.id - b.id;
  });
}

// Reads and checks the admin event form. Returns the data for Prisma.
export function readEventInput(body) {
  const check = createValidator(body);
  const data = {
    titleEn: check.string("titleEn", { required: false, max: 150 }),
    titleFr: check.string("titleFr", { required: false, max: 150 }),
    type: check.oneOf("type", EVENT_TYPES),
    status: check.oneOf("status", EVENT_STATUSES),
    descriptionEn: check.string("descriptionEn", { required: false, max: 5000 }),
    descriptionFr: check.string("descriptionFr", { required: false, max: 5000 }),
    agendaEn: check.string("agendaEn", { required: false, max: 5000 }),
    agendaFr: check.string("agendaFr", { required: false, max: 5000 }),
    place: check.string("place", { required: false, max: 200 }),
    startsAt: check.date("startsAt"),
    endsAt: check.date("endsAt"),
    capacity: check.integer("capacity", { required: false, min: 1, max: 10000 }),
  };

  // One title is enough: the site shows the other language when one is empty.
  if (!data.titleEn && !data.titleFr) {
    check.addError("titleEn", "TITLE_REQUIRED");
  }
  if (data.endsAt && !data.startsAt) check.addError("startsAt", "REQUIRED");
  if (data.startsAt && data.endsAt && data.endsAt < data.startsAt) {
    check.addError("endsAt", "END_BEFORE_START");
  }
  check.done();
  return data;
}

// The JSON for one event. counts = { registered, waitlisted }.
// myStatus = the status of the logged-in member (or null).
export function toEventResponse(event, counts, myStatus = null) {
  const registered = counts?.registered ?? 0;
  return {
    id: event.id,
    titleEn: event.titleEn,
    titleFr: event.titleFr,
    type: event.type,
    status: event.status,
    descriptionEn: event.descriptionEn,
    descriptionFr: event.descriptionFr,
    agendaEn: event.agendaEn,
    agendaFr: event.agendaFr,
    place: event.place,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    capacity: event.capacity,
    imageUrl: publicImageUrl(event.imagePath),
    registeredCount: registered,
    waitlistCount: counts?.waitlisted ?? 0,
    spotsLeft: event.capacity === null ? null : Math.max(0, event.capacity - registered),
    isPast: isPastEvent(event),
    myStatus,
  };
}
