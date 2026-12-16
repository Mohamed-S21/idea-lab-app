// Answer a form. Sending again replaces my answers while the form is open.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { FormQuestion } from "../../components/forms/FormQuestion.jsx";

export function FormPage() {
  const { id } = useParams();
  const { t, pick } = useLanguage();
  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api(`/forms/${id}`)
      .then((data) => {
        setForm(data.form);
        setAnswers(data.answers ?? {});
      })
      .catch(setLoadError);
  }, [id]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    try {
      const data = await api(`/forms/${id}/response`, { method: "PUT", body: { answers } });
      setAnswers(data.answers);
      setSaved(true);
    } catch (apiError) {
      setError(apiError);
    }
  }

  if (loadError) {
    return (
      <div className="container page narrow">
        <ErrorMessage error={loadError} />
        <Link to="/forms">← {t("forms.title")}</Link>
      </div>
    );
  }
  if (!form) return <p className="container page">{t("common.loading")}</p>;

  const description = pick(form.descriptionEn, form.descriptionFr);
  return (
    <div className="container page narrow">
      <p>
        <Link to="/forms">← {t("forms.title")}</Link>
      </p>
      <h1>{pick(form.titleEn, form.titleFr)}</h1>
      {description && <p className="pre-line">{description}</p>}
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div aria-live="polite">{saved && <p className="alert alert-success">{t("forms.saved")}</p>}</div>
        <ErrorMessage error={error} />
        <p className="field-hint">{t("forms.requiredHint")}</p>
        {form.fields.map((field) => (
          <FormQuestion key={field.id} field={field} value={answers[field.id]} onChange={(value) => setAnswers({ ...answers, [field.id]: value })} error={error?.details?.[field.id]} />
        ))}
        <div>
          <button type="submit" className="button">{t("forms.send")}</button>
        </div>
      </form>
    </div>
  );
}
