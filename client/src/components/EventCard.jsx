// One event in a list (midterm style): title, yellow type tag, short description,
// then "place · date". Status badges appear when they matter.
import { Link } from "react-router";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { Badge, STATUS_TONES } from "./Badge.jsx";
import { formatDateTime } from "../utils/dates.js";

// Keeps the card short: the full text is on the event page.
function shorten(text, max = 140) {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function EventCard({ event }) {
  const { language, t, pick } = useLanguage();
  const description = pick(event.descriptionEn, event.descriptionFr);
  const hasPlace = event.myStatus === "REGISTERED" || event.myStatus === "WAITLISTED";
  // Seat info is useful only for people who can still register.
  const showSeats = event.capacity !== null && !event.isPast && event.status === "PUBLISHED" && !hasPlace;
  const when = event.startsAt ? formatDateTime(event.startsAt, language) : t("events.dateTba");

  return (
    <article className={`card event-card${event.isPast ? " is-past" : ""}`}>
      {/* Decorative here (alt=""): the title right below says what the event is. */}
      {event.imageUrl && <img className="card-image" src={event.imageUrl} alt="" loading="lazy" />}
      <h3>
        <Link to={`/events/${event.id}`}>{pick(event.titleEn, event.titleFr)}</Link>
      </h3>
      <div className="tags">
        <span className="tag">{t(`events.types.${event.type}`)}</span>
        {event.status === "CANCELLED" && <Badge tone="danger">{t("events.cancelled")}</Badge>}
        {hasPlace && (
          <Badge tone={STATUS_TONES[event.myStatus]}>{t(`events.myStatuses.${event.myStatus}`)}</Badge>
        )}
      </div>
      {description && <p>{shorten(description)}</p>}
      {showSeats && (
        <p className="details">
          {event.spotsLeft > 0
            ? t("events.spotsLeft", { n: event.spotsLeft, total: event.capacity })
            : t("events.full")}
        </p>
      )}
      <p className="details">
        {event.place || t("events.placeTba")} · {when}
      </p>
    </article>
  );
}
