// Member space: member code, next event, my registrations, my profile,
// and my applications for club roles (optional).
// and the latest announcements. (Later phases add teams, documents and the checklist.)
import { Link } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate } from "../../utils/dates.js";
import { semesterLabel } from "../../utils/semesters.js";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { EventCard } from "../../components/EventCard.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { AnnouncementCard } from "../../components/AnnouncementCard.jsx";

function ProfileSummary() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const notGiven = <span className="label">{t("dashboard.notGiven")}</span>;

  return (
    <section className="card dashboard-side">
      <h2>{t("dashboard.profileTitle")}</h2>
      <dl className="facts">
        <dt>{t("apply.program")}</dt>
        <dd>{user.program ? t(`apply.programs.${user.program}`) : notGiven}</dd>
        <dt>{t("apply.semester")}</dt>
        <dd>{user.semester ? semesterLabel(user.semester, t) : notGiven}</dd>
        <dt>{t("apply.interest")}</dt>
        <dd>{user.interest ? t(`apply.interests.${user.interest}`) : notGiven}</dd>
      </dl>
      <p className="label">{user.showOnSite ? t("dashboard.shownOnSite") : t("dashboard.hiddenOnSite")}</p>
      <Link to="/account" className="button button-secondary">
        {t("dashboard.editProfile")}
      </Link>
    </section>
  );
}

function MyApplications({ applications, openPositions }) {
  const { language, t, pick } = useLanguage();
  return (
    <section className="card dashboard-side">
      <h2>{t("dashboard.applicationsTitle")}</h2>
      {applications.length === 0 && <p>{t("dashboard.noApplications")}</p>}
      <ul className="plain-list stack">
        {applications.map((application) => (
          <li key={application.id}>
            <strong>{pick(application.position.titleEn, application.position.titleFr)}</strong>{" "}
            <Badge tone={STATUS_TONES[application.status]}>{t(`positions.statuses.${application.status}`)}</Badge>
            <br />
            <span className="label">{t("dashboard.sentOn", { date: formatDate(application.createdAt, language) })}</span>
          </li>
        ))}
      </ul>
      {openPositions > 0 && (
        <Link to="/join#roles" className="button">
          {t("dashboard.seeRoles")} ({openPositions})
        </Link>
      )}
    </section>
  );
}

// Under the next event: my checklist progress and my team, with a link to the event.
function NextEventTools({ event }) {
  const { t } = useLanguage();
  const { checklist, teamName } = event;
  if (!checklist?.total && !event.teamsEnabled && !event.uploadDeadline) return null;
  return (
    <p className="details">
      {checklist?.total > 0 && <>{t("eventTools.checklistProgress", { done: checklist.done, total: checklist.total })} · </>}
      {event.teamsEnabled && <>{teamName ? t("eventTools.myTeam", { name: teamName }) : t("eventTools.noTeamYet")} · </>}
      <Link to={`/events/${event.id}`}>{t("eventTools.openEventSpace")}</Link>
    </p>
  );
}

// The 3 newest announcements (members also see the members-only ones).
function LatestNews() {
  const { t } = useLanguage();
  const { data } = useApi("/announcements");
  const latest = (data?.announcements ?? []).slice(0, 3);
  if (latest.length === 0) return null;
  return (
    <section>
      <h2>{t("dashboard.newsTitle")}</h2>
      <div className="stack">
        {latest.map((announcement) => (
          <AnnouncementCard key={announcement.id} announcement={announcement} />
        ))}
      </div>
      <p>
        <Link to="/news">{t("dashboard.allNews")}</Link>
      </p>
    </section>
  );
}

// A live quiz is running: a big button to join it.
function LiveQuizzes() {
  const { t, pick } = useLanguage();
  const { data } = useApi("/quizzes");
  const quizzes = data?.quizzes ?? [];
  if (quizzes.length === 0) return null;
  return (
    <section className="card callout">
      <h2>{t("quiz.liveNow")}</h2>
      <div className="button-row">
        {quizzes.map((quiz) => (
          <Link key={quiz.id} to={`/quizzes/${quiz.id}`} className="button">
            {t("quiz.join")}: {pick(quiz.titleEn, quiz.titleFr)}
          </Link>
        ))}
      </div>
    </section>
  );
}

// Forms waiting for my answer (a link to the forms page).
function FormsToAnswer() {
  const { t } = useLanguage();
  const { data } = useApi("/forms");
  const waiting = (data?.forms ?? []).filter((form) => !form.answered).length;
  if (!data || data.forms.length === 0) return null;
  return (
    <section className="card dashboard-side">
      <h2>{t("forms.title")}</h2>
      <p>{waiting > 0 ? t("forms.waiting", { n: waiting }) : t("forms.allDone")}</p>
      <Link to="/forms" className="button button-secondary">{t("forms.open")}</Link>
    </section>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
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

      <LiveQuizzes />
      <ErrorMessage error={error} />
      {loading && !data && <p>{t("common.loading")}</p>}

      {data && (
        <div className="two-columns">
          <section>
            <h2>{t("dashboard.nextEvent")}</h2>
            {data.nextEvent ? (
              <>
                <EventCard event={data.nextEvent} />
                <NextEventTools event={data.nextEvent} />
              </>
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

            <LatestNews />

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

          <div className="stack">
            <FormsToAnswer />
            <ProfileSummary />
            <MyApplications applications={data.applications} openPositions={data.openPositions} />
          </div>
        </div>
      )}
    </div>
  );
}
