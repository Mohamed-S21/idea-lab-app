// Member space: member code, next event, my registrations, my application.
// (Later phases add teams, documents, announcements and the checklist.)
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate } from "../../utils/dates.js";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { EventCard } from "../../components/EventCard.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

// An accepted member chooses to appear (or not) on the public Team page.
// The server saves the choice; nobody appears there without ticking this box.
function ShowOnSiteToggle() {
  const { user, setUser } = useAuth();
  const { t } = useLanguage();
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleChange(event) {
    setSaving(true);
    setError(null);
    try {
      const data = await api("/auth/me/show-on-site", {
        method: "PUT",
        body: { showOnSite: event.target.checked },
      });
      setUser(data.user);
    } catch (apiError) {
      setError(apiError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="field">
      <label className="checkbox">
        <input type="checkbox" checked={user.showOnSite} onChange={handleChange} disabled={saving} />
        {t("dashboard.showOnSite")}
      </label>
      <p className="field-hint">{t("dashboard.showOnSiteHint")}</p>
      <ErrorMessage error={error} />
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { data, error, loading } = useApi("/dashboard");
  // The next event is already shown on top: do not repeat it in the list.
  const otherUpcoming = (data?.upcoming ?? []).filter((event) => event.id !== data?.nextEvent?.id);

  return (
    <div className="container page">
      <h1>{t("dashboard.title", { name: user.firstName })}</h1>
      <div className="card code-card">
        <p className="label">{t("dashboard.memberCode")}</p>
        <p className="member-code">{user.memberCode}</p>
      </div>

      <ErrorMessage error={error} />
      {loading && !data && <p>{t("common.loading")}</p>}

      {data && (
        <div className="two-columns">
          <section className="dashboard-main">
            <h2>{t("dashboard.nextEvent")}</h2>
            {data.nextEvent ? (
              <EventCard event={data.nextEvent} />
            ) : (
              <p>
                {t("dashboard.noNextEvent")} <Link to="/events">{t("dashboard.browseEvents")}</Link>
              </p>
            )}

            {otherUpcoming.length > 0 && (
              <>
                <h2>{t("dashboard.myRegistrations")}</h2>
                <div className="card-grid">
                  {otherUpcoming.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
              </>
            )}

            {data.past.length > 0 && (
              <>
                <h2>{t("dashboard.pastRegistrations")}</h2>
                <div className="card-grid">
                  {data.past.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
              </>
            )}
          </section>

          <aside className="card dashboard-side">
            <h2>{t("dashboard.applicationTitle")}</h2>
            {data.application ? (
              <>
                <Badge tone={STATUS_TONES[data.application.status]}>
                  {t(`admin.applications.statuses.${data.application.status}`)}
                </Badge>
                <p>{t(`dashboard.applicationStatuses.${data.application.status}`)}</p>
                <p className="label">
                  {t("dashboard.applicationSentOn", {
                    date: formatDate(data.application.createdAt, language),
                  })}
                </p>
                {data.application.status === "ACCEPTED" && <ShowOnSiteToggle />}
              </>
            ) : (
              <>
                <p>{t("dashboard.noApplication")}</p>
                <Link to="/join" className="button">
                  {t("dashboard.applyNow")}
                </Link>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
