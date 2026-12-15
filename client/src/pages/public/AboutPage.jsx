// About the club: mission, history and values (texts from my midterm).
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="container page">
      <h1>{t("about.title")}</h1>

      <div className="two-columns">
        <section>
          <h2>{t("about.missionTitle")}</h2>
          <p>{t("about.mission")}</p>
          <p>{t("about.history")}</p>
        </section>
        <img className="rounded" src="/images/logo-square.png" alt="" width="640" height="640" />
      </div>

      <section className="section-tight">
        <h2>{t("about.valuesTitle")}</h2>
        <ul className="card-grid plain-list">
          {[1, 2, 3, 4].map((n) => (
            <li key={n} className="card value">
              <h3>{t(`about.value${n}Title`)}</h3>
              <p>{t(`about.value${n}`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card callout">
        <h2>{t("about.joinTitle")}</h2>
        <p>{t("about.joinText")}</p>
        <Link to="/register" className="button button-primary">
          {t("home.ctaJoin")}
        </Link>
      </section>
    </div>
  );
}
