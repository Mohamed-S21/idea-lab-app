// The member tools under an event: check-in code, checklist, team, documents.
// Shown only to people registered (or on the waiting list for the checklist).
import { ChecklistBox } from "./ChecklistBox.jsx";
import { TeamBox } from "./TeamBox.jsx";
import { DocumentsBox } from "./DocumentsBox.jsx";
import { CheckInBox } from "./CheckInBox.jsx";

export function EventSpace({ event, onChange }) {
  const registered = event.myStatus === "REGISTERED";
  if (!registered && event.myStatus !== "WAITLISTED") return null;
  const active = event.status === "PUBLISHED" && !event.isPast;

  return (
    <div className="stack section">
      {registered && active && <CheckInBox eventId={event.id} />}
      <ChecklistBox eventId={event.id} />
      {registered && event.teamsEnabled && active && <TeamBox event={event} onChange={onChange} />}
      {registered && event.uploadDeadline && <DocumentsBox event={event} />}
    </div>
  );
}
