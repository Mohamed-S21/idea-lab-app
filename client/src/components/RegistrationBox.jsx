// The box on an event page: register, join the waiting list, or cancel.
// The server decides REGISTERED or WAITLISTED; React only shows the result.
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { ErrorMessage } from "./ErrorMessage.jsx";

// "Add to my calendar": a normal link to the .ics file (opens the phone's calendar).
function CalendarLink({ event }) {
  const { language, t } = useLanguage();
  if (!event.startsAt || event.isPast || event.status !== "PUBLISHED") return null;
  return (
    <a href={`/api/events/${event.id}/calendar.ics?lang=${language}`} className="button button-secondary" download>
      {t("events.addToCalendar")}
    </a>
  );
}

export function RegistrationBox({ event, onChange }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  if (event.status === "CANCELLED") {
    return <aside className="card side-box">{t("errors.EVENT_CANCELLED")}</aside>;
  }
  if (event.isPast) {
    return <aside className="card side-box">{t("events.over")}</aside>;
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname);
    return (
      <aside className="card side-box">
        <Link to={`/login?next=${next}`} className="button">
          {t("events.loginToRegister")}
        </Link>
        <CalendarLink event={event} />
      </aside>
    );
  }

  async function send(method, successText) {
    setSending(true);
    setError(null);
    setMessage("");
    try {
      const result = await api(`/events/${event.id}/registration`, { method });
      setMessage(successText(result.status));
      await onChange();
    } catch (apiError) {
      setError(apiError);
    } finally {
      setSending(false);
    }
  }

  const register = () =>
    send("POST", (status) => (status === "WAITLISTED" ? t("events.waitlistedNow") : t("events.registeredNow")));
  const cancel = () => send("DELETE", () => t("events.cancelledNow"));

  const active = event.myStatus === "REGISTERED" || event.myStatus === "WAITLISTED";
  const isFull = event.capacity !== null && event.spotsLeft === 0;

  return (
    <aside className="card side-box">
      {/* aria-live: screen readers announce the message when it appears. */}
      <div aria-live="polite">
        {message && <p className="alert alert-success">{message}</p>}
      </div>
      <ErrorMessage error={error} />

      {event.myStatus === "REGISTERED" && <p>{t("events.youAreRegistered")}</p>}
      {event.myStatus === "WAITLISTED" && <p>{t("events.youAreWaitlisted")}</p>}

      {active ? (
        <button type="button" className="button button-secondary" onClick={cancel} disabled={sending}>
          {t("events.cancelRegistration")}
        </button>
      ) : (
        <>
          {isFull && <p>{t("events.full")}</p>}
          <button type="button" className="button" onClick={register} disabled={sending}>
            {isFull ? t("events.joinWaitlist") : t("events.register")}
          </button>
        </>
      )}
      <CalendarLink event={event} />
    </aside>
  );
}
