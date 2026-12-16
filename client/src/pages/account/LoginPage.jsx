// Login form. After success, goes back to the page asked before (?next=...).
import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { safeNextPath } from "../../auth/RouteGuards.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function LoginPage() {
  const { user, login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  // Already logged in: nothing to do here.
  if (user) return <Navigate to={next} replace />;

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await login(form.email, form.password);
      navigate(next, { replace: true });
    } catch (apiError) {
      setError(apiError);
      setSending(false);
    }
  }

  const fieldErrors = error?.details ?? {};
  const registerLink = `/register${searchParams.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="container page narrow">
      <h1>{t("auth.loginTitle")}</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <ErrorMessage error={error} />
        <FormField
          label={t("auth.email")}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <FormField
          label={t("auth.password")}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />
        <button type="submit" className="button" disabled={sending}>
          {sending ? t("common.loading") : t("auth.loginButton")}
        </button>
        <Link to="/forgot-password">{t("password.forgotLink")}</Link>
        <p className="form-note">{t("auth.sessionNote")}</p>
      </form>
      <p>
        {t("auth.noAccount")} <Link to={registerLink}>{t("nav.register")}</Link>
      </p>
    </div>
  );
}
