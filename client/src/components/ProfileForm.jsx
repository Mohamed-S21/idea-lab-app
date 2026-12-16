// The member profile: major, semester, area of interest, and the choice to
// appear on the public Team page. Every field is optional (PUT /api/auth/me/profile).
import { useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { FormField } from "./FormField.jsx";
import { ErrorMessage } from "./ErrorMessage.jsx";
import { SEMESTERS, semesterLabel } from "../utils/semesters.js";

const PROGRAMS = ["COMPUTER_SCIENCE", "MECHANICAL_ENGINEERING", "ELECTRICAL_ENGINEERING", "PETROLEUM_GEOLOGY"];
const INTERESTS = ["ENTREPRENEURSHIP", "TECH", "DESIGN", "COMMUNICATION"];

export function ProfileForm() {
  const { user, setUser } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    program: user.program,
    semester: user.semester,
    interest: user.interest,
    showOnSite: user.showOnSite,
  });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
    setSaved(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const data = await api("/auth/me/profile", { method: "PUT", body: form });
      setUser(data.user);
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
      <h2>{t("join.profileTitle")}</h2>
      <p className="label">{t("join.profileIntro")}</p>
      <div aria-live="polite">{saved && <p className="alert alert-success">{t("join.profileSaved")}</p>}</div>
      <ErrorMessage error={error} />

      <FormField as="select" label={t("apply.program")} name="program" value={form.program} onChange={handleChange} error={fieldErrors.program}>
        <option value="">{t("apply.chooseProgram")}</option>
        {PROGRAMS.map((program) => (
          <option key={program} value={program}>
            {t(`apply.programs.${program}`)}
          </option>
        ))}
      </FormField>

      <FormField as="select" label={t("apply.semester")} name="semester" value={form.semester} onChange={handleChange} error={fieldErrors.semester}>
        <option value="">{t("apply.chooseSemester")}</option>
        {SEMESTERS.map((semester) => (
          <option key={semester} value={semester}>
            {semesterLabel(semester, t)}
          </option>
        ))}
      </FormField>

      {/* fieldset + legend group the radio buttons under one question (like the midterm). */}
      <fieldset>
        <legend>{t("apply.interest")}</legend>
        {[...INTERESTS, ""].map((interest) => (
          <label key={interest || "none"} className="choice">
            <input type="radio" name="interest" value={interest} checked={form.interest === interest} onChange={handleChange} />{" "}
            {interest ? t(`apply.interests.${interest}`) : t("apply.noInterest")}
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label className="checkbox">
          <input type="checkbox" name="showOnSite" checked={form.showOnSite} onChange={handleChange} />
          {t("apply.showOnSite")}
        </label>
        <p className="field-hint">{t("apply.showOnSiteHint")}</p>
      </div>

      <div>
        <button type="submit" className="button" disabled={sending}>
          {sending ? t("common.loading") : t("join.saveProfile")}
        </button>
      </div>
    </form>
  );
}
