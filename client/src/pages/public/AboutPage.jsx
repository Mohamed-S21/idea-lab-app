// About the club, like my midterm page: mission, values, club roles, contact,
// official registration on MyDAUST.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { CONTACT_EMAIL, MYDAUST_URL } from "../../constants.js";

const OPEN_ROLES = ["vicePresident", "secretary", "treasurer", "communications"];

export function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="container page">
      <h1>{t("about.title")}</h1>

      <section className="two-columns">
        <div>
          <h2>{t("about.missionTitle")}</h2>
          <p>{t("about.mission")}</p>
          <p>{t("about.history")}</p>
        </div>
        <img className="photo" src="/images/campus.jpg" alt={t("about.campusAlt")} width="1200" height="900" />
      </section>

      <section className="section">
        <h2>{t("about.valuesTitle")}</h2>
        <ul className="values">
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>
              <strong>{t(`about.value${n}Title`)}</strong> {t(`about.value${n}`)}
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h2>{t("about.rolesTitle")}</h2>
        <p>
          {t("about.rolesIntro")} <Link to="/join">{t("about.joinForm")}</Link>.
        </p>
        <ul className="card-grid">
          <li className="card role-card">
            <h3>{t("about.president")}</h3>
            <img className="president-photo" src="/images/president.jpg" alt="" width="480" height="600" />
            <p>Mohamed Saly SARR ({t("about.founder")})</p>
          </li>
          {OPEN_ROLES.map((role) => (
            <li key={role} className="card role-card">
              <h3>{t(`about.${role}`)}</h3>
              <p className="open-role">{t("about.open")}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h2>{t("about.contactTitle")}</h2>
        <p>
          {t("about.contactEmail")} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{" "}
          {t("about.toBeConfirmed")}
        </p>
      </section>

      <section className="section">
        <h2>{t("about.officialTitle")}</h2>
        <p>{t("about.officialText")}</p>
        <a
          href={MYDAUST_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="button button-secondary"
          aria-label={t("common.myDaustLabel")}
        >
          {t("common.myDaust")}
        </a>
      </section>
    </div>
  );
}
