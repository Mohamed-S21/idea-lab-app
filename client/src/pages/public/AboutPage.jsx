// About the club, like my midterm page: mission, values, club roles (from the database), contact,
// official registration on MyDAUST.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { CONTACT_EMAIL, MYDAUST_URL } from "../../constants.js";
import { useApi } from "../../hooks/useApi.js";
import { PositionCard } from "../../components/PositionCard.jsx";
import { useSiteContent } from "../../content/SiteContentContext.jsx";

export function AboutPage() {
  const { t } = useLanguage();
  const { text, image } = useSiteContent();
  const positions = useApi("/positions");

  return (
    <div className="container page">
      <h1>{t("about.title")}</h1>

      <section className="two-columns">
        <div>
          <h2>{t("about.missionTitle")}</h2>
          <p className="pre-line">{text("about.mission")}</p>
          <p className="pre-line">{text("about.history")}</p>
        </div>
        <img className="photo" src={image("about.picture", "/images/campus.jpg")} alt={t("about.campusAlt")} width="1200" height="900" />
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
        {/* The roles come from the database: the admin edits them and opens applications. */}
        <div className="card-grid">
          {(positions.data?.positions ?? []).map((position) => (
            <PositionCard key={position.id} position={position} />
          ))}
        </div>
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
