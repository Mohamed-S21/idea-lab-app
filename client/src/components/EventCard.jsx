// One event in a list: type, title, date, place, seats and my status.
import { Link } from "react-router";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { Badge, STATUS_TONES } from "./Badge.jsx";
import { EventDate } from "./EventDate.jsx";

export function EventCard({ event }) {
  const { t, pick } = useLanguage();
  const title = pick(event.titleEn, event.titleFr);
  const hasPlace = event.myStatus === "REGISTERED" || event.myStatus === "WAITLISTED";
  // Seat info is useful only for people who can still register.
  const showSeats = event.capacity !== null && !event.isPast && event.status === "PUBLISHED" && !hasPlace;

  return (
    <article className={`card event-card${event.isPast ? " is-past" : ""}`}>
      <div className="badges">
        <Badge tone="primary">{t(`events.types.${event.type}`)}</Badge>
        {event.status === "CANCELLED" && <Badge tone="danger">{t("events.cancelled")}</Badge>}
        {event.myStatus && event.myStatus !== "CANCELLED" && (
          <Badge tone={STATUS_TONES[event.myStatus]}>{t(`events.myStatuses.${event.myStatus}`)}</Badge>
        )}
      </div>
      <h3>
        {/* The whole card is described by its title link (good for screen readers). */}
        <Link to={`/events/${event.id}`}>{title}</Link>
      </h3>
      <p className="event-meta">
        <EventDate startsAt={event.startsAt} endsAt={event.endsAt} />
      </p>
      <p className="event-meta">{event.place || t("events.placeTba")}</p>
      {showSeats && (
        <p className="event-meta">
          {event.spotsLeft > 0
            ? t("events.spotsLeft", { n: event.spotsLeft, total: event.capacity })
            : t("events.full")}
        </p>
      )}
    </article>
  );
}
