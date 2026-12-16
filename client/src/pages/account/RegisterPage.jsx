// Registration form. The server creates a MEMBER account and logs the person in.
import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../../auth/AuthContext.jsx";
import { safeNextPath } from "../../auth/RouteGuards.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function RegisterPage() {
  const { user, register } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (user) return <Navigate to={next} replace />;

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await register({ ...form, language: language.toUpperCase() });
      navigate(next, { replace: true });
    } catch (apiError) {
      setError(apiError);
      setSending(false);
    }
  }

  const fieldErrors = error?.details ?? {};

  return (
    <div className="container page narrow">
      <h1>{t("auth.registerTitle")}</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <ErrorMessage error={error} />
        <div className="form-row">
          <FormField
            label={t("auth.firstName")}
            name="firstName"
            autoComplete="given-name"
            required
            value={form.firstName}
            onChange={handleChange}
            error={fieldErrors.firstName}
          />
          <FormField
            label={t("auth.lastName")}
            name="lastName"
            autoComplete="family-name"
            required
            value={form.lastName}
            onChange={handleChange}
            error={fieldErrors.lastName}
          />
        </div>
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
          autoComplete="new-password"
          required
          minLength={8}
          hint={t("auth.passwordHint")}
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />
        <button type="submit" className="button" disabled={sending}>
          {sending ? t("common.loading") : t("auth.registerButton")}
        </button>
      </form>
      <p>
        {t("auth.haveAccount")} <Link to={`/login${searchParams.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}>{t("nav.login")}</Link>
      </p>
    </div>
  );
}
