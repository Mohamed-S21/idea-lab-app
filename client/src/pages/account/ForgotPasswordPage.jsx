// "Forgot your password?": asks for the email and sends a reset link.
// The answer is the same whether the email has an account or not (privacy).
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch (apiError) {
      setError(apiError);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="container page narrow">
      <h1>{t("password.forgotTitle")}</h1>
      {sent ? (
        <p className="alert alert-success" role="status">
          {t("password.forgotSent")}
        </p>
      ) : (
        <form className="card form" onSubmit={handleSubmit} noValidate>
          <p>{t("password.forgotIntro")}</p>
          <ErrorMessage error={error} />
          <FormField
            label={t("auth.email")}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={error?.details?.email}
          />
          <button type="submit" className="button" disabled={sending}>
            {sending ? t("common.loading") : t("password.sendLink")}
          </button>
        </form>
      )}
      <p>
        <Link to="/login">← {t("auth.loginTitle")}</Link>
      </p>
    </div>
  );
}
