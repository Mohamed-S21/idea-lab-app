import { Link } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { ProfileForm } from "../../components/ProfileForm.jsx";
import { PositionCard } from "../../components/PositionCard.jsx";
import { MYDAUST_URL } from "../../constants.js";

export function JoinPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const positions = useApi(`/positions?for=${user?.id ?? "visitor"}`);
  const openRoles = (positions.data?.positions ?? []).filter((position) => position.isOpen);

  let left;
  if (loading) {
    left = <p>{t("common.loading")}</p>;
  } else if (!user) {
    left = (
      <div className="card">
        <h2>{t("join.accountTitle")}</h2>
        <p>{t("join.accountText")}</p>
        <div className="button-row">
          <Link to="/register?next=%2Fjoin" className="button">
            {t("nav.register")}
          </Link>
          <Link to="/login?next=%2Fjoin" className="button button-secondary">
            {t("nav.login")}
          </Link>
        </div>
      </div>
    );
  } else {
    left = (
      <div className="stack">
        <p className="alert alert-success">{t("join.memberYes")}</p>
        <ProfileForm />
      </div>
    );
  }

  return (
    <div className="container page">
      <h1>{t("join.title")}</h1>
      <p>{t("join.intro")}</p>
      <p>{t("join.contribution")}</p>

      <div className="two-columns">
        <div>{left}</div>
        <aside className="card callout">
          <h2>{t("join.officialTitle")}</h2>
          <p>
            <strong>{t("join.officialStep1")}</strong> {t("join.officialStep1Text")}
          </p>
          <p>
            <strong>{t("join.officialStep2")}</strong> {t("join.officialStep2Text")}
          </p>
          <a
            href={MYDAUST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="button"
            aria-label={t("common.myDaustLabel")}
          >
            {t("common.myDaust")}
          </a>
        </aside>
      </div>

      <section className="section" id="roles">
        <h2>{t("join.rolesTitle")}</h2>
        <p>{t("join.rolesIntro")}</p>
        {positions.data && openRoles.length === 0 && <p>{t("join.noOpenRoles")}</p>}
        <div className="card-grid">
          {openRoles.map((position) => (
            <PositionCard key={position.id} position={position} canApply onChange={positions.reload} />
          ))}
        </div>
      </section>
    </div>
  );
}
