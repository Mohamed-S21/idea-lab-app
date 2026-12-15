// Shows when an event happens, or "Date to be announced" when there is no date.
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { formatDateTime, formatTime } from "../utils/dates.js";

export function EventDate({ startsAt, endsAt }) {
  const { language, t } = useLanguage();
  if (!startsAt) return <span>{t("events.dateTba")}</span>;

  const sameDay = endsAt && new Date(startsAt).toDateString() === new Date(endsAt).toDateString();
  return (
    <time dateTime={startsAt}>
      {formatDateTime(startsAt, language)}
      {endsAt && (sameDay ? ` – ${formatTime(endsAt, language)}` : ` – ${formatDateTime(endsAt, language)}`)}
    </time>
  );
}
