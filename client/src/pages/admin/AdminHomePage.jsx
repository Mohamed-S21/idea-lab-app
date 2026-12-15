// Admin home: a few numbers from GET /api/admin/overview (server checks the ADMIN role).
import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminHomePage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api("/admin/overview").then(setStats).catch(setError);
  }, []);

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
        </ul>
      )}
    </div>
  );
}
