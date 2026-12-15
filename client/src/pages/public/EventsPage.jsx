// List of published events: upcoming (and "date to be announced") first, then past ones.
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { EventCard } from "../../components/EventCard.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function EventsPage() {
  const { t } = useLanguage();
  const { data, error, loading } = useApi("/events");

  const events = data?.events ?? [];
  const upcoming = events.filter((event) => !event.isPast);
  const past = events.filter((event) => event.isPast);

  return (
    <div className="container page">
      <h1>{t("events.title")}</h1>
      <p>{t("events.intro")}</p>
      <ErrorMessage error={error} />
      {loading && <p>{t("common.loading")}</p>}

      {!loading && !error && events.length === 0 && <p>{t("events.empty")}</p>}

      {upcoming.length > 0 && (
        <section>
          <h2>{t("events.upcoming")}</h2>
          <div className="card-grid">
            {upcoming.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="section-tight">
          <h2>{t("events.past")}</h2>
          <div className="card-grid">
            {past.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
