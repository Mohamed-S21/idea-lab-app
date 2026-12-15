// Admin home: a few numbers from GET /api/admin/overview and links to the tools.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminHomePage() {
  const { t } = useLanguage();
  const { data: stats, error } = useApi("/admin/overview");

  return (
    <div className="container page">
      <h1>{t("admin.title")}</h1>
      <ErrorMessage error={error} />
      {!stats && !error && <p>{t("common.loading")}</p>}
      {stats && (
        <ul className="stat-grid">
          <li className="card stat">
            <span className="stat-number">{stats.members}</span>
            <span>{t("admin.members")}</span>
          </li>
          <li className="card stat">
            <span className="stat-number">{stats.admins}</span>
            <span>{t("admin.admins")}</span>
          </li>
          <li className="card stat">
            <span className="stat-number">{stats.events}</span>
            <span>{t("admin.events")}</span>
          </li>
          <li className="card stat">
            <span className="stat-number">{stats.pendingApplications}</span>
            <span>{t("admin.pendingApplications")}</span>
          </li>
        </ul>
      )}
      <p className="button-row">
        <Link to="/admin/events" className="button button-primary">
          {t("admin.manageEvents")}
        </Link>
        <Link to="/admin/applications" className="button button-primary">
          {t("admin.manageApplications")}
        </Link>
      </p>
    </div>
  );
}
