// Admin, on the event page: check people in by email or member code,
// see who is present, and undo a mistake.
import { useState } from "react";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatTime } from "../../utils/dates.js";
import { ErrorMessage } from "../ErrorMessage.jsx";

export function CheckInPanel({ eventId }) {
  const { language, t } = useLanguage();
  const { data, reload } = useApi(`/admin/events/${eventId}`);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);

  async function send(request, success) {
    setError(null);
    setMessage("");
    try {
      const result = await request();
      setMessage(success(result));
      setQuery("");
      await reload();
    } catch (apiError) {
      setError(apiError);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    send(
      () => api(`/admin/events/${eventId}/check-in`, { method: "POST", body: { query } }),
      (result) => t("checkIn.done", { name: result.member.name }),
    );
  }

  const registered = (data?.registrations ?? []).filter((r) => r.status === "REGISTERED");
  const present = registered.filter((r) => r.checkedInAt);

  return (
    <section className="card">
      <h2>{t("checkIn.panelTitle", { n: present.length, total: registered.length })}</h2>
      <p className="field-hint">{t("checkIn.panelHint")}</p>
      <form className="search-form" onSubmit={handleSubmit}>
        <label htmlFor="check-in-query">{t("checkIn.manualLabel")}</label>
        <input id="check-in-query" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
        <button type="submit" className="button">{t("checkIn.confirm")}</button>
      </form>
      <div aria-live="polite">
        {message && <p className="alert alert-success">{message}</p>}
        <ErrorMessage error={error} />
      </div>
      {registered.length > 0 && (
        <ul className="plain-list stack">
          {registered.map((registration) => (
            <li key={registration.id} className="document-row">
              <span>
                {registration.user.firstName} {registration.user.lastName} <span className="label">{registration.user.memberCode}</span>
              </span>
              {registration.checkedInAt ? (
                <span className="button-row">
                  <span className="badge badge-success">{t("checkIn.presentAt", { time: formatTime(registration.checkedInAt, language) })}</span>
                  <button type="button" className="button button-secondary button-small" onClick={() => send(() => api(`/admin/events/${eventId}/check-in/${registration.user.id}`, { method: "DELETE" }), () => t("checkIn.undone"))}>
                    {t("checkIn.undo")}
                  </button>
                </span>
              ) : (
                <span className="label">{t("checkIn.notYet")}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
