// One announcement: title, date, text (line breaks kept), "members only" label.
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { formatDate } from "../utils/dates.js";
import { Badge } from "./Badge.jsx";

export function AnnouncementCard({ announcement }) {
  const { language, t, pick } = useLanguage();
  return (
    <article className="card">
      <h3>{pick(announcement.titleEn, announcement.titleFr)}</h3>
      <p className="label">
        {formatDate(announcement.publishedAt, language)}{" "}
        {!announcement.isPublic && <Badge tone="warning">{t("news.membersOnly")}</Badge>}
      </p>
      <p className="pre-line">{pick(announcement.bodyEn, announcement.bodyFr)}</p>
    </article>
  );
}
