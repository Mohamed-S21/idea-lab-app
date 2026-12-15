// Application to join the club (one per member). The server checks every field.
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const INTERESTS = ["ENTREPRENEURSHIP", "TECH", "DESIGN", "COMMUNICATION"];
const YEARS = [1, 2, 3, 4, 5];

export function ApplyPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const existing = useApi("/application");
  const [form, setForm] = useState({ program: "", studyYear: "", interest: "", motivation: "", skills: "" });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (existing.loading) return <p className="container page">{t("common.loading")}</p>;
  if (existing.data?.application) {
    return (
      <div className="container page narrow">
        <h1>{t("apply.title")}</h1>
        <p>{t("apply.already")}</p>
        <Link to="/dashboard">{t("nav.dashboard")}</Link>
      </div>
    );
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await api("/application", {
        method: "POST",
        body: { ...form, studyYear: form.studyYear === "" ? "" : Number(form.studyYear) },
      });
      navigate("/dashboard");
    } catch (apiError) {
      setError(apiError);
      setSending(false);
    }
  }

  const fieldErrors = error?.details ?? {};

  return (
    <div className="container page narrow">
      <h1>{t("apply.title")}</h1>
      <p>{t("apply.intro")}</p>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <ErrorMessage error={error} />
        <FormField
          label={t("apply.program")}
          name="program"
          required
          value={form.program}
          onChange={handleChange}
          error={fieldErrors.program}
        />
        <div className="form-row">
          <FormField
            as="select"
            label={t("apply.studyYear")}
            name="studyYear"
            required
            value={form.studyYear}
            onChange={handleChange}
            error={fieldErrors.studyYear}
          >
            <option value="">{t("apply.chooseYear")}</option>
            {YEARS.map((n) => (
              <option key={n} value={n}>
                {t("apply.year", { n })}
              </option>
            ))}
          </FormField>
          <FormField
            as="select"
            label={t("apply.interest")}
            name="interest"
            required
            value={form.interest}
            onChange={handleChange}
            error={fieldErrors.interest}
          >
            <option value="">{t("apply.chooseInterest")}</option>
            {INTERESTS.map((interest) => (
              <option key={interest} value={interest}>
                {t(`apply.interests.${interest}`)}
              </option>
            ))}
          </FormField>
        </div>
        <FormField
          as="textarea"
          label={t("apply.motivation")}
          name="motivation"
          required
          hint={t("apply.motivationHint")}
          value={form.motivation}
          onChange={handleChange}
          error={fieldErrors.motivation}
        />
        <FormField
          as="textarea"
          label={`${t("apply.skills")} (${t("common.optional")})`}
          name="skills"
          rows={3}
          value={form.skills}
          onChange={handleChange}
          error={fieldErrors.skills}
        />
        <button type="submit" className="button button-primary" disabled={sending}>
          {sending ? t("common.loading") : t("apply.send")}
        </button>
      </form>
    </div>
  );
}
