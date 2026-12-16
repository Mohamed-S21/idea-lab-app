// The page opened from the reset email: /reset-password?token=...
// The member chooses a new password; all their sessions are then closed.
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function ResetPasswordPage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState(null);
  const [mismatch, setMismatch] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setMismatch(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    // Typing the password twice catches typos (the server cannot check this).
    if (form.password !== form.confirm) {
      setMismatch(true);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password: form.password } });
      setDone(true);
    } catch (apiError) {
      setError(apiError);
    } finally {
      setSending(false);
    }
  }

  if (!token) {
    return (
      <div className="container page narrow">
        <h1>{t("password.resetTitle")}</h1>
        <p className="alert alert-error">{t("errors.INVALID_RESET_LINK")}</p>
        <Link to="/forgot-password">{t("password.askNewLink")}</Link>
      </div>
    );
  }

  return (
    <div className="container page narrow">
      <h1>{t("password.resetTitle")}</h1>
      {done ? (
        <>
          <p className="alert alert-success" role="status">
            {t("password.resetDone")}
          </p>
          <Link to="/login" className="button">
            {t("auth.loginButton")}
          </Link>
        </>
      ) : (
        <form className="card form" onSubmit={handleSubmit} noValidate>
          <ErrorMessage error={error} />
          {error?.code === "INVALID_RESET_LINK" && <Link to="/forgot-password">{t("password.askNewLink")}</Link>}
          <FormField
            label={t("password.newPassword")}
            name="password"
            type="password"
            autoComplete="new-password"
            hint={t("auth.passwordHint")}
            required
            value={form.password}
            onChange={handleChange}
            error={error?.details?.password}
          />
          <FormField
            label={t("password.confirmPassword")}
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={form.confirm}
            onChange={handleChange}
            error={mismatch ? "PASSWORDS_DIFFERENT" : undefined}
          />
          <button type="submit" className="button" disabled={sending}>
            {sending ? t("common.loading") : t("password.resetButton")}
          </button>
        </form>
      )}
    </div>
  );
}
