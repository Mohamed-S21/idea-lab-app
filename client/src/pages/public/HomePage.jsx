// Home page: who we are, how a session works, the next events.
// (Phase 5 lets the admin edit these texts and the banner picture.)
import { Link } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { EventCard } from "../../components/EventCard.jsx";

export function HomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { data } = useApi("/events");

  // The next 3 events that are not over and not cancelled.
  const nextEvents = (data?.events ?? [])
    .filter((event) => !event.isPast && event.status === "PUBLISHED")
    .slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <h1>{t("home.title")}</h1>
            <p className="hero-intro">{t("home.intro")}</p>
            <p className="hero-note">{t("home.firstMeetup")}</p>
            <p className="button-row">
              {user ? (
                <Link to="/dashboard" className="button button-accent">
                  {t("home.ctaDashboard")}
                </Link>
              ) : (
                <Link to="/register" className="button button-accent">
                  {t("home.ctaJoin")}
                </Link>
              )}
              <Link to="/events" className="button button-ghost">
                {t("home.ctaEvents")}
              </Link>
            </p>
          </div>
          <img className="hero-image" src="/images/campus.jpg" alt="" width="1200" height="900" />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>{t("home.howTitle")}</h2>
          <p>{t("home.howIntro")}</p>
          {/* An ordered list: the steps happen in this order. */}
          <ol className="steps">
            {[1, 2, 3].map((n) => (
              <li key={n} className="card step">
                <span className="step-label">{t("home.stepLabel", { n })}</span>
                <p>{t(`home.step${n}`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section-white">
        <div className="container">
          <h2>{t("home.nextEvents")}</h2>
          {nextEvents.length === 0 ? (
            <p>{t("home.noEvents")}</p>
          ) : (
            <div className="card-grid">
              {nextEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
          <p>
            <Link to="/events">{t("home.allEvents")} →</Link>
          </p>
        </div>
      </section>
    </>
  );
}
