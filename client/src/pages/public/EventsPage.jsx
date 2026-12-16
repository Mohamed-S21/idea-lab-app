// Events, like the midterm page: filter buttons by type and a counter.
// The difference: the events now come from the database (GET /api/events).
import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { EventCard } from "../../components/EventCard.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function EventsPage() {
  const { t } = useLanguage();
  const { data, error, loading } = useApi("/events");
  const [filter, setFilter] = useState("ALL");

  const events = data?.events ?? [];
  // One button per type that really exists in the list.
  const types = [...new Set(events.map((event) => event.type))];
  const shown = filter === "ALL" ? events : events.filter((event) => event.type === filter);
  const upcoming = shown.filter((event) => !event.isPast);
  const past = shown.filter((event) => event.isPast);

  return (
    <div className="container page">
      <h1>{t("events.title")}</h1>
      <p>{t("events.intro")}</p>
      <ErrorMessage error={error} />
      {loading && <p>{t("common.loading")}</p>}
      {!loading && !error && events.length === 0 && <p>{t("events.empty")}</p>}

      {events.length > 0 && (
        <>
          {/* aria-pressed tells screen readers which filter is active. */}
          <div className="button-row" role="group" aria-label={t("events.filters")}>
            {["ALL", ...types].map((type) => (
              <button
                key={type}
                type="button"
                className="filter-button"
                aria-pressed={filter === type}
                onClick={() => setFilter(type)}
              >
                {type === "ALL" ? t("events.all") : t(`events.types.${type}`)}
              </button>
            ))}
          </div>
          {/* aria-live: the new count is read aloud when a filter changes. */}
          <p aria-live="polite">
            {shown.length === 1 ? t("events.countOne") : t("events.count", { n: shown.length })}
          </p>
        </>
      )}

      {upcoming.length > 0 && (
        <section>
          <h2>{t("events.planned")}</h2>
          <div className="card-grid">
            {upcoming.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="section">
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
