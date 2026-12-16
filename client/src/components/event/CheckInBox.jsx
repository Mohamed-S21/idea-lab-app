// My QR code for the event day. An organizer scans it at the entrance.
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatTime } from "../../utils/dates.js";

export function CheckInBox({ eventId }) {
  const { language, t } = useLanguage();
  const { data } = useApi(`/events/${eventId}/check-in-qr`);
  if (!data) return null;

  return (
    <section className="card check-in-box">
      <h2>{t("checkIn.myCodeTitle")}</h2>
      {data.checkedInAt ? (
        <p className="alert alert-success">{t("checkIn.youAreIn", { time: formatTime(data.checkedInAt, language) })}</p>
      ) : (
        <>
          <img src={data.qr} alt={t("checkIn.qrAlt")} width="240" height="240" />
          <p>{t("checkIn.showCode")}</p>
        </>
      )}
    </section>
  );
}
