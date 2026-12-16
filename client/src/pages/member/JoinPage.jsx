// Join the club (midterm "Join" page), now connected to the server.
// Left: the form (or "create your account first", or the thank-you box).
// Right: the two official steps, with the link to MyDAUST.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { MYDAUST_URL } from "../../constants.js";
import { SEMESTERS, semesterLabel } from "../../utils/semesters.js";

const PROGRAMS = ["COMPUTER_SCIENCE", "MECHANICAL_ENGINEERING", "ELECTRICAL_ENGINEERING", "PETROLEUM_GEOLOGY"];
const INTERESTS = ["ENTREPRENEURSHIP", "TECH", "DESIGN", "COMMUNICATION"];


function MyDaustLink({ secondary = false }) {
  const { t } = useLanguage();
  return (
    <a
      href={MYDAUST_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={secondary ? "button button-secondary" : "button"}
      aria-label={t("common.myDaustLabel")}
    >
      {t("common.myDaust")}
    </a>
  );
}

// Shown after sending, or when the member already applied (like the midterm "Thank you" box).
function ThankYou({ user, application }) {
  const { t } = useLanguage();
  return (
    <div className="card callout" aria-live="polite">
      <h2>{t("join.sentTitle", { name: user.firstName })}</h2>
      <p>{t("join.sentText")}</p>
      <ul>
        <li>
          {t("auth.firstName")} / {t("auth.lastName")}: {user.firstName} {user.lastName}
        </li>
        <li>
          {t("auth.email")}: {user.email}
        </li>
        <li>
          {t("apply.program")}: {t(`apply.programs.${application.program}`)}
        </li>
        <li>
          {t("apply.semester")}: {semesterLabel(application.semester, t)}
        </li>
        <li>
          {t("apply.interest")}: {t(`apply.interests.${application.interest}`)}
        </li>
      </ul>
      <p>{t("join.lastStep")}</p>
      <div className="button-row">
        <MyDaustLink secondary />
        <Link to="/dashboard" className="button">
          {t("join.goToSpace")}
        </Link>
      </div>
    </div>
  );
}

function ApplicationForm({ user, onSent }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ program: "", semester: "", interest: "", motivation: "", agree: false });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const data = await api("/application", {
        method: "POST",
        body: form,
      });
      onSent(data.application);
    } catch (apiError) {
      setError(apiError);
      setSending(false);
    }
  }

  const fieldErrors = error?.details ?? {};

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <ErrorMessage error={error} />
      <p className="label">
        {t("join.you")} <strong>{user.firstName} {user.lastName}</strong> ({user.email})
      </p>

      <FormField as="select" label={t("apply.program")} name="program" required value={form.program} onChange={handleChange} error={fieldErrors.program}>
        <option value="">{t("apply.chooseProgram")}</option>
        {PROGRAMS.map((program) => (
          <option key={program} value={program}>
            {t(`apply.programs.${program}`)}
          </option>
        ))}
      </FormField>

      <FormField as="select" label={t("apply.semester")} name="semester" required value={form.semester} onChange={handleChange} error={fieldErrors.semester}>
        <option value="">{t("apply.chooseSemester")}</option>
        {SEMESTERS.map((semester) => (
          <option key={semester} value={semester}>
            {semesterLabel(semester, t)}
          </option>
        ))}
      </FormField>

      {/* fieldset + legend group the radio buttons under one question.
          They share name="interest", so only one can be chosen. */}
      <fieldset aria-invalid={fieldErrors.interest ? true : undefined} aria-describedby={fieldErrors.interest ? "interest-error" : undefined}>
        <legend>{t("apply.interest")}</legend>
        {INTERESTS.map((interest) => (
          <label key={interest} className="choice">
            <input type="radio" name="interest" value={interest} checked={form.interest === interest} onChange={handleChange} />{" "}
            {t(`apply.interests.${interest}`)}
          </label>
        ))}
        {fieldErrors.interest && (
          <p id="interest-error" className="field-error">
            {t(`fieldErrors.${fieldErrors.interest}`)}
          </p>
        )}
      </fieldset>

      <FormField as="textarea" label={t("apply.motivation")} name="motivation" required value={form.motivation} onChange={handleChange} error={fieldErrors.motivation} />

      <div className="field">
        <label className="checkbox">
          <input type="checkbox" name="agree" checked={form.agree} onChange={handleChange} aria-describedby={fieldErrors.agree ? "agree-error" : undefined} />
          {t("apply.agree")}
        </label>
        {fieldErrors.agree && (
          <p id="agree-error" className="field-error">
            {t(`fieldErrors.${fieldErrors.agree}`)}
          </p>
        )}
      </div>

      <div>
        <button type="submit" className="button" disabled={sending}>
          {sending ? t("common.loading") : t("apply.send")}
        </button>
      </div>
    </form>
  );
}

export function JoinPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  // undefined = not loaded yet, null = no application, object = my application.
  const [application, setApplication] = useState(undefined);

  // Load my application when I am logged in. "active" ignores a late answer
  // if the user changed in the meantime (for example after a logout).
  useEffect(() => {
    setApplication(undefined);
    if (!user) return;
    let active = true;
    api("/application")
      .then((data) => active && setApplication(data.application))
      .catch(() => active && setApplication(null));
    return () => {
      active = false;
    };
  }, [user]);

  let left;
  if (loading || (user && application === undefined)) {
    left = <p>{t("common.loading")}</p>;
  } else if (!user) {
    left = (
      <div className="card">
        <h2>{t("join.accountTitle")}</h2>
        <p>{t("join.accountText")}</p>
        <div className="button-row">
          <Link to="/register?next=%2Fjoin" className="button">
            {t("nav.register")}
          </Link>
          <Link to="/login?next=%2Fjoin" className="button button-secondary">
            {t("nav.login")}
          </Link>
        </div>
      </div>
    );
  } else if (application) {
    left = <ThankYou user={user} application={application} />;
  } else {
    left = <ApplicationForm user={user} onSent={setApplication} />;
  }

  return (
    <div className="container page">
      <h1>{t("join.title")}</h1>
      <p>{t("join.intro")}</p>
      <p>{t("join.contribution")}</p>

      <div className="two-columns">
        <div>{left}</div>
        <aside className="card callout">
          <h2>{t("join.officialTitle")}</h2>
          <p>
            <strong>{t("join.officialStep1")}</strong> {t("join.officialStep1Text")}
          </p>
          <p>
            <strong>{t("join.officialStep2")}</strong> {t("join.officialStep2Text")}
          </p>
          <MyDaustLink />
        </aside>
      </div>
    </div>
  );
}
