// Admin: the list of announcements (drafts included).
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate } from "../../utils/dates.js";
import { Badge } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminAnnouncementsPage() {
  const { language, t, pick } = useLanguage();
  const { data, error, loading } = useApi("/admin/announcements");
  const announcements = data?.announcements ?? [];

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <div className="page-head">
        <h1>{t("adminNews.title")}</h1>
        <Link to="/admin/announcements/new" className="button">
          + {t("adminNews.new")}
        </Link>
      </div>
      <ErrorMessage error={error} />
      {loading && !data && <p>{t("common.loading")}</p>}
      {data && announcements.length === 0 && <p>{t("adminNews.empty")}</p>}

      {announcements.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("admin.table.title")}</th>
                <th scope="col">{t("adminNews.audience")}</th>
                <th scope="col">{t("admin.table.status")}</th>
              </tr>
            </thead>
            <tbody>
              {announcements.map((announcement) => (
                <tr key={announcement.id}>
                  <td>
                    <Link to={`/admin/announcements/${announcement.id}`}>
                      {pick(announcement.titleEn, announcement.titleFr)}
                    </Link>
                  </td>
                  <td>{announcement.isPublic ? t("adminNews.public") : t("news.membersOnly")}</td>
                  <td>
                    {announcement.publishedAt ? (
                      <Badge tone="success">
                        {t("adminNews.publishedOn", { date: formatDate(announcement.publishedAt, language) })}
                      </Badge>
                    ) : (
                      <Badge>{t("adminNews.draft")}</Badge>
                    )}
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
