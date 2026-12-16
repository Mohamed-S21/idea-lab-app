// Do I want the club's group emails? (Password reset emails always arrive.)
import { useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { ErrorMessage } from "./ErrorMessage.jsx";

export function EmailPreferencesForm() {
  const { user, setUser } = useAuth();
  const { t } = useLanguage();
  const [error, setError] = useState(null);

  async function handleChange(event) {
    setError(null);
    try {
      const data = await api("/auth/me/email-preferences", {
        method: "PUT",
        body: { emailOptOut: !event.target.checked },
      });
      setUser(data.user);
    } catch (apiError) {
      setError(apiError);
    }
  }

  return (
    <section className="card form">
      <h2>{t("account.emailsTitle")}</h2>
      <ErrorMessage error={error} />
      <div className="field">
        <label className="checkbox">
          <input type="checkbox" checked={!user.emailOptOut} onChange={handleChange} />
          {t("account.receiveEmails")}
        </label>
        <p className="field-hint">{t("account.emailsHint")}</p>
      </div>
    </section>
  );
}
