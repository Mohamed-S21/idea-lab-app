// Home page, built like my midterm home page, with live data from the API:
// the real first meetup, the next activities and the number of accepted members.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { EventCard } from "../../components/EventCard.jsx";
import { MYDAUST_URL } from "../../constants.js";
import { useSiteContent } from "../../content/SiteContentContext.jsx";

export function HomePage() {
  const { t } = useLanguage();
  // text() and image(): what the admin wrote in the CMS, or the default.
  const { text, image } = useSiteContent();
  const events = useApi("/events");
  const members = useApi("/members");

  const upcoming = (events.data?.events ?? []).filter(
    (event) => !event.isPast && event.status === "PUBLISHED",
  );

  return (
    <div className="container page">
      {/* Intro: text on the left, the square logo on the right. */}
      <section className="two-columns intro">
        <div>
          <h1>{t("common.appName")}</h1>
          <p className="tagline">{text("home.tagline")}</p>
          <p className="pre-line">{text("home.relaunch")}</p>
          <div className="button-row">
            <Link to="/join" className="button">
              {t("home.joinClub")}
            </Link>
            {/* External link: new tab, and rel="noopener" so the other site cannot control ours. */}
            <a
              href={MYDAUST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-secondary"
              aria-label={t("common.myDaustLabel")}
            >
              {t("common.myDaust")}
            </a>
          </div>
        </div>
        <img src={image("home.picture", "/images/logo-square.png")} alt="" width="640" height="640" />
      </section>

      <section className="section">
        <h2>{t("home.whatTitle")}</h2>
        <p className="pre-line">{text("home.what1")}</p>
        <p className="pre-line">{text("home.what2")}</p>
      </section>

      <section className="section">
        <h2>{t("home.howTitle")}</h2>
        <p>{t("home.howIntro")}</p>
        {/* An ordered list: the steps happen in this order. */}
        <ol className="steps">
          {[1, 2, 3].map((n) => (
            <li key={n} className="card">
              <h3>{t("home.stepLabel", { n })}</h3>
              <p>{t(`home.step${n}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section card callout">
        <h2>{text("home.meetupTitle")}</h2>
        <p className="pre-line">{text("home.meetupText")}</p>
        {/* Real numbers, counted in the database. */}
        {members.data && events.data && (
          <ul className="stat-grid">
            <li>
              <span className="stat-number">{members.data.memberCount}</span>
              {t("home.memberCount")}
            </li>
            <li>
              <span className="stat-number">{upcoming.length}</span>
              {t("home.activities")}
            </li>
          </ul>
        )}
      </section>

      <section className="section">
        <h2>{t("home.nextTitle")}</h2>
        <p>{t("home.nextText")}</p>
        <div className="card-grid">
          {upcoming.slice(0, 3).map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
        <Link to="/events" className="button button-secondary">
          {t("home.allEvents")}
        </Link>
      </section>
    </div>
  );
}
