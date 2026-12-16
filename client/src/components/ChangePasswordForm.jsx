// Change my password (logged in). The other devices are logged out after the change.
import { useState } from "react";
import { api } from "../api/client.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { FormField } from "./FormField.jsx";
import { ErrorMessage } from "./ErrorMessage.jsx";

const EMPTY = { currentPassword: "", newPassword: "", confirm: "" };

export function ChangePasswordForm() {
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [mismatch, setMismatch] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setMismatch(false);
    setSaved(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.newPassword !== form.confirm) {
      setMismatch(true);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await api("/auth/me/password", {
        method: "PUT",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setForm(EMPTY);
      setSaved(true);
    } catch (apiError) {
      setError(apiError);
    } finally {
      setSending(false);
    }
  }

  const fieldErrors = error?.details ?? {};

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>{t("password.changeTitle")}</h2>
      <div aria-live="polite">{saved && <p className="alert alert-success">{t("password.changed")}</p>}</div>
      <ErrorMessage error={error} />
      <FormField
        label={t("password.currentPassword")}
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        value={form.currentPassword}
        onChange={handleChange}
        error={fieldErrors.currentPassword}
      />
      <FormField
        label={t("password.newPassword")}
        name="newPassword"
        type="password"
        autoComplete="new-password"
        hint={t("auth.passwordHint")}
        required
        value={form.newPassword}
        onChange={handleChange}
        error={fieldErrors.newPassword}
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
      <div>
        <button type="submit" className="button" disabled={sending}>
          {sending ? t("common.loading") : t("password.changeButton")}
        </button>
      </div>
    </form>
  );
}
