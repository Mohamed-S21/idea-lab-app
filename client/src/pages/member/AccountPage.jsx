// My account: profile, club emails, password.
import { Link } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { ProfileForm } from "../../components/ProfileForm.jsx";
import { EmailPreferencesForm } from "../../components/EmailPreferencesForm.jsx";
import { ChangePasswordForm } from "../../components/ChangePasswordForm.jsx";

export function AccountPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="container page">
      <p>
        <Link to="/dashboard">← {t("nav.dashboard")}</Link>
      </p>
      <h1>{t("account.title")}</h1>
      <p className="label">
        {user.firstName} {user.lastName} · {user.email} · {user.memberCode}
      </p>
      <div className="two-columns">
        <ProfileForm />
        <div className="stack">
          <EmailPreferencesForm />
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
