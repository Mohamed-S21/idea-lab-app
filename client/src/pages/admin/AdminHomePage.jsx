// Admin overview: key numbers, quick actions, the next events, what to prepare,
// and the recent activity (members, registrations, posts, emails, ideas).
// The sections themselves are in the panel on the left (DashboardLayout).
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate, formatDateTime } from "../../utils/dates.js";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

function StatCard({ label, value, link, highlight }) {
  return (
    <li className={highlight ? "card overview-stat is-highlight" : "card overview-stat"}>
      <Link to={link}>
        <span className="overview-stat-label">{label}</span>
        <span className="overview-stat-value">{value}</span>
      </Link>
    </li>
  );
}

function Panel({ title, link, linkLabel, children }) {
  return (
    <section className="card overview-panel">
      <div className="page-head">
        <h2>{title}</h2>
        {link && <Link to={link}>{linkLabel}</Link>}
      </div>
      {children}
    </section>
  );
}

function PrepareItem({ item }) {
  const { language, t, pick } = useLanguage();
  const title = pick(item.titleEn, item.titleFr);
  const text = t(`overview.prepare.${item.type}`, {
    n: item.n,
    title,
    registered: item.registered,
    date: item.date ? formatDateTime(item.date, language) : "",
  });
  return (
    <li className="overview-row">
      <span className="overview-dot" aria-hidden="true" />
      <Link to={item.link}>{text}</Link>
    </li>
  );
}

export function AdminHomePage() {
  const { language, t, pick } = useLanguage();
  const { data, error } = useApi("/admin/overview");

  if (error) return <div className="container page"><ErrorMessage error={error} /></div>;
  if (!data) return <p className="container page">{t("common.loading")}</p>;
  const { stats, upcoming, toPrepare, recent } = data;

  return (
    <div className="container page overview">
      <h1>{t("overview.title")}</h1>
      <p className="label">{t("overview.subtitle")}</p>

      <ul className="overview-stats">
        <StatCard label={t("admin.members")} value={stats.members} link="/admin/members" />
        <StatCard label={t("overview.upcomingCount")} value={stats.upcomingEvents} link="/admin/events" />
        <StatCard label={t("admin.pendingApplications")} value={stats.pendingApplications} link="/admin/positions" highlight={stats.pendingApplications > 0} />
        <StatCard label={t("admin.emailsLeft")} value={stats.emailsLeft} link="/admin/emails" highlight={stats.emailsLeft < 20} />
        <StatCard label={t("overview.ideas")} value={stats.ideas} link="/ideas" />
        <StatCard label={t("admin.admins")} value={stats.admins} link="/admin/members" />
      </ul>

      <div className="button-row">
        <Link to="/admin/events/new" className="button">+ {t("admin.newEvent")}</Link>
        <Link to="/admin/announcements/new" className="button button-secondary">+ {t("adminNews.new")}</Link>
        <Link to="/admin/emails" className="button button-secondary">{t("overview.writeEmail")}</Link>
        <Link to="/admin/quizzes/new" className="button button-secondary">+ {t("adminQuiz.new")}</Link>
      </div>

      <div className="overview-grid">
        <Panel title={t("overview.upcoming")} link="/admin/events" linkLabel={t("overview.seeAll")}>
          {upcoming.length === 0 && <p>{t("overview.noUpcoming")}</p>}
          <ul className="plain-list">
            {upcoming.map((event) => (
              <li key={event.id} className="overview-row overview-event">
                <div>
                  <Link to={`/admin/events/${event.id}`}><strong>{pick(event.titleEn, event.titleFr)}</strong></Link>
                  <p className="label">
                    {event.startsAt ? formatDateTime(event.startsAt, language) : t("events.dateTba")} · {event.place || t("events.placeTba")}
                  </p>
                </div>
                <div className="overview-event-facts">
                  <span>{t("overview.registered", { n: event.registered })}{event.capacity !== null && ` / ${event.capacity}`}</span>
                  {event.waitlisted > 0 && <Badge tone="warning">{t("overview.waitlisted", { n: event.waitlisted })}</Badge>}
                  <span className="label">{t("overview.checklistItems", { n: event.checklistItems })}</span>
                  {event.teamsEnabled && <span className="label">{t("overview.teams", { n: event.teams })}</span>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("overview.toPrepare")}>
          {toPrepare.length === 0 ? <p>{t("overview.allGood")}</p> : (
            <ul className="plain-list">
              {toPrepare.map((item, index) => <PrepareItem key={index} item={item} />)}
            </ul>
          )}
        </Panel>

        <Panel title={t("overview.recentRegistrations")} link="/admin/stats" linkLabel={t("admin.stats")}>
          {recent.registrations.length === 0 && <p>{t("overview.nothingYet")}</p>}
          <ul className="plain-list">
            {recent.registrations.map((r) => (
              <li key={r.id} className="overview-row">
                <span>
                  <strong>{r.name}</strong> · <Link to={`/admin/events/${r.event.id}`}>{pick(r.event.titleEn, r.event.titleFr)}</Link>
                  <br />
                  <span className="label">{formatDate(r.date, language)}</span>
                </span>
                <Badge tone={STATUS_TONES[r.status]}>{t(`events.myStatuses.${r.status}`)}</Badge>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("overview.newMembers")} link="/admin/members" linkLabel={t("overview.seeAll")}>
          <ul className="plain-list">
            {recent.members.map((member) => (
              <li key={member.id} className="overview-row">
                <span>
                  <strong>{member.name}</strong> <span className="label">{member.memberCode}</span>
                  {member.isDemo && <> <Badge>{t("adminMembers.demo")}</Badge></>}
                </span>
                <span className="label">{formatDate(member.createdAt, language)}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("overview.latestPosts")} link="/admin/announcements" linkLabel={t("overview.seeAll")}>
          {recent.announcements.length === 0 && <p>{t("adminNews.empty")}</p>}
          <ul className="plain-list">
            {recent.announcements.map((post) => (
              <li key={post.id} className="overview-row">
                <Link to={`/admin/announcements/${post.id}`}>{pick(post.titleEn, post.titleFr)}</Link>
                {post.publishedAt ? <Badge tone="success">{t("adminNews.publishedOn", { date: formatDate(post.publishedAt, language) })}</Badge> : <Badge>{t("adminNews.draft")}</Badge>}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("overview.latestEmails")} link="/admin/emails" linkLabel={t("overview.seeAll")}>
          {recent.emails.length === 0 && <p>{t("adminEmails.noLog")}</p>}
          <ul className="plain-list">
            {recent.emails.map((email) => (
              <li key={email.id} className="overview-row">
                <span>
                  {email.subject}
                  <br />
                  <span className="label">{formatDateTime(email.createdAt, language)} · {t("adminEmails.recipients", { n: email.recipientCount })}</span>
                </span>
                <Badge tone={email.status === "SENT" ? "success" : "danger"}>{t(`adminEmails.statuses.${email.status}`)}</Badge>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("ideas.title")} link="/ideas" linkLabel={t("overview.seeAll")}>
          {recent.ideas.length === 0 && <p>{t("ideas.none")}</p>}
          <ul className="plain-list">
            {recent.ideas.map((idea) => (
              <li key={idea.id} className="overview-row">
                <span>{idea.title}</span>
                <span className="label">{t("overview.votes", { n: idea.votes })}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
