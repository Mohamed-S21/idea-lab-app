// The club news. Visitors see the public announcements; members see all of them.
import { Link } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { AnnouncementCard } from "../../components/AnnouncementCard.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function NewsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  // The list depends on who is logged in, so we load it again after a login or logout.
  const { data, error, loading } = useApi(`/announcements?for=${user?.id ?? "visitor"}`);
  const announcements = data?.announcements ?? [];

  return (
    <div className="container page">
      <h1>{t("news.title")}</h1>
      {!user && (
        <p>
          {t("news.visitorNote")} <Link to="/login?next=/news">{t("nav.login")}</Link>
        </p>
      )}
      <ErrorMessage error={error} />
      {loading && !data && <p>{t("common.loading")}</p>}
      {data && announcements.length === 0 && <p>{t("news.empty")}</p>}
      <div className="stack">
        {announcements.map((announcement) => (
          <AnnouncementCard key={announcement.id} announcement={announcement} />
        ))}
      </div>
    </div>
  );
}
