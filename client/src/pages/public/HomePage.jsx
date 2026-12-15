// Home page. Phase 2 adds the events, and phase 5 lets the admin edit these texts.
import { Link } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export function HomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-text">
          <h1>{t("home.title")}</h1>
          <p className="hero-intro">{t("home.intro")}</p>
          <p className="hero-note">{t("home.firstMeetup")}</p>
          <p>
            {user ? (
              <Link to="/dashboard" className="button button-accent">
                {t("home.ctaDashboard")}
              </Link>
            ) : (
              <Link to="/register" className="button button-accent">
                {t("home.ctaJoin")}
              </Link>
            )}
          </p>
        </div>
        <img
          className="hero-image"
          src="/images/campus.jpg"
          alt=""
          width="1200"
          height="900"
        />
      </div>
    </section>
  );
}
