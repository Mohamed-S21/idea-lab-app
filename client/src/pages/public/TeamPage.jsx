// The club team. Honest content: only the president is known, the other roles are open.
// (Phase 5 moves this list to the CMS so the admin can edit it.)
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

const OPEN_ROLES = ["vicePresident", "secretary", "treasurer", "communications"];

export function TeamPage() {
  const { t } = useLanguage();

  return (
    <div className="container page">
      <h1>{t("team.title")}</h1>
      <p>{t("team.intro")}</p>

      <ul className="card-grid plain-list">
        <li className="card team-card">
          <img src="/images/president.jpg" alt="" width="480" height="600" className="team-photo" />
          <h2 className="team-role">{t("team.president")}</h2>
          <p className="team-name">Mohamed Saly SARR ({t("team.founder")})</p>
        </li>
        {OPEN_ROLES.map((role) => (
          <li key={role} className="card team-card team-card-open">
            <div className="team-photo placeholder" aria-hidden="true">
              ?
            </div>
            <h2 className="team-role">{t(`team.${role}`)}</h2>
            <p className="team-name">{t("team.open")}</p>
          </li>
        ))}
      </ul>

      <p>
        <Link to="/apply" className="button button-primary">
          {t("team.apply")}
        </Link>
      </p>
    </div>
  );
}
