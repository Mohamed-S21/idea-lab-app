// One event: all its information, the registration box,
// and for registered members the checklist, the team and the documents.
import { useParams } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge } from "../../components/Badge.jsx";
import { EventDate } from "../../components/EventDate.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { RegistrationBox } from "../../components/RegistrationBox.jsx";
import { EventSpace } from "../../components/event/EventSpace.jsx";

export function EventDetailsPage() {
  const { id } = useParams();
  const { t, pick } = useLanguage();
  const { data, error, loading, reload } = useApi(`/events/${id}`);

  if (loading && !data) return <p className="container page">{t("common.loading")}</p>;
  if (error?.status === 404) {
    return (
      <div className="container page narrow">
        <h1>{t("notFound.title")}</h1>
        <p>{t("events.notFound")}</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="container page">
        <ErrorMessage error={error} />
      </div>
    );
  }

  const { event } = data;
  const description = pick(event.descriptionEn, event.descriptionFr);
  const agenda = pick(event.agendaEn, event.agendaFr);

  return (
    <div className="container page">
      <div className="tags">
        <span className="tag">{t(`events.types.${event.type}`)}</span>
        {event.status === "CANCELLED" && <Badge tone="danger">{t("events.cancelled")}</Badge>}
      </div>
      <h1>{pick(event.titleEn, event.titleFr)}</h1>
      {event.imageUrl && <img className="photo event-photo" src={event.imageUrl} alt="" />}

      <div className="two-columns">
        <div>
          <dl className="facts">
            <dt>{t("events.when")}</dt>
            <dd>
              <EventDate startsAt={event.startsAt} endsAt={event.endsAt} />
            </dd>
            <dt>{t("events.where")}</dt>
            <dd>{event.place || t("events.placeTba")}</dd>
            <dt>{t("events.seats")}</dt>
            <dd>
              {event.capacity === null
                ? t("events.unlimited")
                : t("events.spotsLeft", { n: event.spotsLeft, total: event.capacity })}
              {event.waitlistCount > 0 && ` · ${t("events.waitlistSize", { n: event.waitlistCount })}`}
            </dd>
          </dl>

          {description && (
            <section>
              <h2>{t("events.description")}</h2>
              {/* pre-line keeps the line breaks typed by the admin. React escapes the text. */}
              <p className="pre-line">{description}</p>
            </section>
          )}
          {agenda && (
            <section>
              <h2>{t("events.agenda")}</h2>
              <p className="pre-line">{agenda}</p>
            </section>
          )}
        </div>

        <RegistrationBox event={event} onChange={reload} />
      </div>

      {/* Checklist, team and documents: only for registered members. */}
      <EventSpace event={event} onChange={reload} />
    </div>
  );
}
