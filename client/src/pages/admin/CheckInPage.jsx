// The page opened by scanning a member's QR code: /check-in/:token
// Only an admin can confirm. Anyone else is told to show the code at the entrance.
import { useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatTime } from "../../utils/dates.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

function AdminCheckIn({ token }) {
  const { language, t, pick } = useLanguage();
  const { data, error } = useApi(`/admin/check-in/${encodeURIComponent(token)}`);
  const [result, setResult] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function confirm() {
    setActionError(null);
    try {
      setResult(await api(`/admin/check-in/${encodeURIComponent(token)}`, { method: "POST" }));
    } catch (apiError) {
      setActionError(apiError);
    }
  }

  if (error) return <ErrorMessage error={error} />;
  if (!data) return <p>{t("common.loading")}</p>;
  const current = result ?? data;
  const alreadyAt = actionError?.details?.checkedInAt ?? data.checkedInAt;

  return (
    <div className="card stack">
      <p className="label">{pick(current.event.titleEn, current.event.titleFr)}</p>
      <p className="check-in-name">{current.member.name}</p>
      <p className="label">{current.member.memberCode}</p>
      {result ? (
        <p className="alert alert-success" role="status">{t("checkIn.done", { name: current.member.name })}</p>
      ) : alreadyAt ? (
        <p className="alert alert-error" role="alert">{t("checkIn.already", { time: formatTime(alreadyAt, language) })}</p>
      ) : (
        <>
          <ErrorMessage error={actionError} />
          <div>
            <button type="button" className="button" onClick={confirm}>
              {t("checkIn.confirm")}
            </button>
          </div>
        </>
      )}
      <Link to={`/admin/events/${current.event.id}`}>{t("checkIn.backToEvent")}</Link>
    </div>
  );
}

export function CheckInPage() {
  const { token } = useParams();
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="container page narrow">
      <h1>{t("checkIn.title")}</h1>
      {user?.role === "ADMIN" ? <AdminCheckIn token={token} /> : <p className="card">{t("checkIn.notAdmin")}</p>}
    </div>
  );
}
