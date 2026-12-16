// The member tools under an event: checklist, team, documents.
// Shown only to people registered (or on the waiting list for the checklist).
import { ChecklistBox } from "./ChecklistBox.jsx";
import { TeamBox } from "./TeamBox.jsx";
import { DocumentsBox } from "./DocumentsBox.jsx";

export function EventSpace({ event, onChange }) {
  const registered = event.myStatus === "REGISTERED";
  if (!registered && event.myStatus !== "WAITLISTED") return null;
  const active = event.status === "PUBLISHED" && !event.isPast;

  return (
    <div className="stack section">
      <ChecklistBox eventId={event.id} />
      {registered && event.teamsEnabled && active && <TeamBox event={event} onChange={onChange} />}
      {registered && event.uploadDeadline && <DocumentsBox event={event} />}
    </div>
  );
}
