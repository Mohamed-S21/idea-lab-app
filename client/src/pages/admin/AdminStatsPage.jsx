// Admin: attendance of each event (registered, present, rate).
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate } from "../../utils/dates.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminStatsPage() {
  const { language, t, pick } = useLanguage();
  const { data, error } = useApi("/admin/stats");

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <h1>{t("stats.title")}</h1>
      <ErrorMessage error={error} />
      {data && (
        <>
          <ul className="stat-grid">
            <li className="card stat">
              <span className="stat-number">{data.totals.registered}</span>
              <span>{t("stats.registered")}</span>
            </li>
            <li className="card stat">
              <span className="stat-number">{data.totals.checkedIn}</span>
              <span>{t("stats.present")}</span>
            </li>
            <li className="card stat">
              <span className="stat-number">{data.totals.attendanceRate ?? "—"}{data.totals.attendanceRate !== null && "%"}</span>
              <span>{t("stats.rate")}</span>
            </li>
            <li className="card stat">
              <span className="stat-number">{data.totals.quizPlayers}</span>
              <span>{t("stats.quizPlayers")}</span>
            </li>
          </ul>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t("admin.table.title")}</th>
                  <th scope="col">{t("admin.table.date")}</th>
                  <th scope="col">{t("stats.registered")}</th>
                  <th scope="col">{t("stats.waitlisted")}</th>
                  <th scope="col">{t("stats.present")}</th>
                  <th scope="col">{t("stats.rate")}</th>
                </tr>
              </thead>
              <tbody>
                {data.events.map((event) => (
                  <tr key={event.id}>
                    <td>
                      <Link to={`/admin/events/${event.id}`}>{pick(event.titleEn, event.titleFr)}</Link>
                    </td>
                    <td>{event.startsAt ? formatDate(event.startsAt, language) : t("events.dateTba")}</td>
                    <td>{event.registered}</td>
                    <td>{event.waitlisted}</td>
                    <td>{event.checkedIn}</td>
                    <td>
                      {event.attendanceRate === null ? "—" : (
                        // A bar drawn with <meter>: the browser shows it, and screen readers read the value.
                        <span className="rate">
                          <meter min="0" max="100" value={event.attendanceRate} aria-label={t("stats.rate")} /> {event.attendanceRate}%
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
