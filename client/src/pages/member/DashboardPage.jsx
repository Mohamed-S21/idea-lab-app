// Member space. Phase 1: welcome + member code. Phase 2 adds events and the application.
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="container page">
      <h1>{t("dashboard.title", { name: user.firstName })}</h1>
      <div className="card member-card">
        <p className="label">{t("dashboard.memberCode")}</p>
        <p className="member-code">{user.memberCode}</p>
      </div>
      <p>{t("dashboard.comingSoon")}</p>
    </div>
  );
}
