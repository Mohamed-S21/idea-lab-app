// Builds an .ics file (the standard calendar format read by Google Calendar,
// Outlook and phones). Plain text, so no library is needed.

// 2026-12-20T15:00:00.000Z -> 20261220T150000Z
function icsDate(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

// In .ics text, \ ; , and line breaks must be escaped.
function icsText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// The format wants lines of 75 characters at most: longer lines continue
// on the next line, which starts with a space.
function fold(line) {
  const parts = [];
  for (let start = 0; start < line.length; start += 74) parts.push(line.slice(start, start + 74));
  return parts.join("\r\n ");
}

const TWO_HOURS = 2 * 60 * 60 * 1000;

// event: { id, startsAt, endsAt, place }, title and description already in the chosen language.
export function eventToIcs(event, { title, description, url }) {
  const end = event.endsAt ?? new Date(event.startsAt.getTime() + TWO_HOURS);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DAUST IDEA LAB//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:event-${event.id}@daust-idea-lab`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(event.startsAt)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(description)}`,
    `LOCATION:${icsText(event.place)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
