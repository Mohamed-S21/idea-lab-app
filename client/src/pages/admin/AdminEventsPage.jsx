// Admin list of all events (drafts included).
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { formatDate } from "../../utils/dates.js";

export function AdminEventsPage() {
  const { language, t, pick } = useLanguage();
  const { data, error, loading } = useApi("/admin/events");
  const events = data?.events ?? [];

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <div className="page-head">
        <h1>{t("admin.events")}</h1>
        <Link to="/admin/events/new" className="button button-primary">
          + {t("admin.newEvent")}
        </Link>
      </div>
      <ErrorMessage error={error} />
      {loading && <p>{t("common.loading")}</p>}
      {!loading && events.length === 0 && <p>{t("admin.noEvents")}</p>}

      {events.length > 0 && (
        // On a phone the table scrolls sideways instead of breaking the page.
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("admin.table.title")}</th>
                <th scope="col">{t("admin.table.date")}</th>
                <th scope="col">{t("admin.table.status")}</th>
                <th scope="col">{t("admin.table.seats")}</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>
                    <Link to={`/admin/events/${event.id}`}>{pick(event.titleEn, event.titleFr)}</Link>
                  </td>
                  <td>{event.startsAt ? formatDate(event.startsAt, language) : t("events.dateTba")}</td>
                  <td>
                    <Badge tone={STATUS_TONES[event.status]}>{t(`events.statuses.${event.status}`)}</Badge>
                  </td>
                  <td>
                    {event.registeredCount}
                    {event.capacity !== null && ` / ${event.capacity}`}
                    {event.waitlistCount > 0 && ` (+${event.waitlistCount})`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
