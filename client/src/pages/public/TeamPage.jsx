// Our members: members who chose to appear, in their profile (GET /api/members).
// Privacy: first name + initial of the last name only, never the email.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function TeamPage() {
  const { t } = useLanguage();
  const { data, error, loading } = useApi("/members");
  const members = data?.members ?? [];

  return (
    <div className="container page">
      <h1>{t("team.title")}</h1>
      <p>{t("team.intro")}</p>
      <ErrorMessage error={error} />
      {loading && <p>{t("common.loading")}</p>}
      {data && members.length === 0 && <p>{t("team.empty")}</p>}

      <ul className="card-grid">
        {members.map((member) => (
          <li key={member.id} className="card member-card">
            <p className="member-name">{member.name}</p>
            {member.program && <p>{t(`apply.programs.${member.program}`)}</p>}
            {member.interest && <span className="tag">{t(`apply.interests.${member.interest}`)}</span>}
          </li>
        ))}
      </ul>

      <Link to="/about" className="button button-secondary">
        {t("team.rolesLink")}
      </Link>
    </div>
  );
}
