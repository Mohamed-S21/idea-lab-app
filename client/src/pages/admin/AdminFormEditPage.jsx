// Admin: create or edit a form and its questions.
// After the first answer, the questions are locked (the server refuses changes).
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const TYPES = ["TEXT", "LONG_TEXT", "CHOICE", "RATING"];
const EMPTY_FORM = { titleEn: "", titleFr: "", descriptionEn: "", descriptionFr: "", isOpen: false, eventId: "" };
const newQuestion = () => ({ labelEn: "", labelFr: "", type: "TEXT", required: false, optionsText: "" });

// The options of a CHOICE question are typed one per line.
const toQuestion = (field) => ({ ...field, optionsText: (field.options ?? []).join("\n") });
const toField = (question) => ({ ...question, options: question.optionsText.split("\n") });

export function AdminFormEditPage() {
  const { id } = useParams();
  const isNew = id === undefined;
  const { t, pick } = useLanguage();
  const navigate = useNavigate();
  const { data: eventsData } = useApi("/admin/events");
  const [form, setForm] = useState(EMPTY_FORM);
  const [questions, setQuestions] = useState([newQuestion()]);
  const [responseCount, setResponseCount] = useState(0);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isNew) return;
    api(`/admin/forms/${id}`)
      .then(({ form: loaded }) => {
        setForm({ ...Object.fromEntries(Object.keys(EMPTY_FORM).map((key) => [key, loaded[key] ?? ""])), isOpen: loaded.isOpen });
        setQuestions(loaded.fields.map(toQuestion));
        setResponseCount(loaded.responseCount);
      })
      .catch(setError);
  }, [id, isNew]);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
    setMessage("");
  }

  function changeQuestion(index, values) {
    setQuestions(questions.map((question, i) => (i === index ? { ...question, ...values } : question)));
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    const body = { ...form, eventId: form.eventId === "" ? "" : Number(form.eventId), fields: questions.map(toField) };
    try {
      if (isNew) {
        const data = await api("/admin/forms", { method: "POST", body });
        navigate(`/admin/forms/${data.form.id}`, { replace: true });
        return;
      }
      await api(`/admin/forms/${id}`, { method: "PUT", body });
      setMessage(t("common.saved"));
    } catch (apiError) {
      setError(apiError);
    }
  }

  async function handleDelete() {
    if (!window.confirm(t("adminForms.confirmDelete", { n: responseCount }))) return;
    try {
      await api(`/admin/forms/${id}`, { method: "DELETE" });
      navigate("/admin/forms");
    } catch (apiError) {
      setError(apiError);
    }
  }

  const fieldErrors = error?.details ?? {};
  const locked = responseCount > 0;
  const field = (name) => ({ name, label: t(`adminForms.${name}`), value: form[name], onChange: handleChange, error: fieldErrors[name] });

  return (
    <div className="container page">
      <p>
        <Link to="/admin/forms">← {t("adminForms.title")}</Link>
      </p>
      <h1>{isNew ? t("adminForms.new") : t("adminForms.edit")}</h1>
      {!isNew && (
        <p>
          <Link to={`/admin/forms/${id}/responses`}>{t("adminForms.seeAnswers", { n: responseCount })}</Link>
        </p>
      )}
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div aria-live="polite">{message && <p className="alert alert-success">{message}</p>}</div>
        <ErrorMessage error={error} />
        <div className="form-row">
          <FormField {...field("titleEn")} hint={t("admin.eventForm.titleHint")} />
          <FormField {...field("titleFr")} />
        </div>
        <div className="form-row">
          <FormField as="textarea" rows={3} {...field("descriptionEn")} />
          <FormField as="textarea" rows={3} {...field("descriptionFr")} />
        </div>
        <div className="form-row">
          <FormField as="select" {...field("eventId")} hint={t("adminForms.eventHint")}>
            <option value="">{t("adminForms.allMembers")}</option>
            {(eventsData?.events ?? []).map((item) => (
              <option key={item.id} value={item.id}>{pick(item.titleEn, item.titleFr)}</option>
            ))}
          </FormField>
          <div className="field">
            <label className="checkbox">
              <input type="checkbox" name="isOpen" checked={form.isOpen} onChange={handleChange} />
              {t("adminForms.isOpen")}
            </label>
          </div>
        </div>

        <h2>{t("adminForms.questions")}</h2>
        {locked && <p className="alert alert-error">{t("adminForms.lockedHint")}</p>}
        {fieldErrors.fields && <p className="field-error">{t(`fieldErrors.${fieldErrors.fields}`)}</p>}
        {questions.map((question, index) => {
          const questionError = fieldErrors[`fields.${index}`];
          return (
            <fieldset key={index} disabled={locked}>
              <legend>{t("adminForms.questionNumber", { n: index + 1 })}</legend>
              {questionError && <p className="field-error">{t(`fieldErrors.${questionError}`)}</p>}
              <div className="form-row">
                <FormField label={t("adminForms.labelEn")} value={question.labelEn} onChange={(e) => changeQuestion(index, { labelEn: e.target.value })} />
                <FormField label={t("adminForms.labelFr")} value={question.labelFr} onChange={(e) => changeQuestion(index, { labelFr: e.target.value })} />
              </div>
              <div className="form-row">
                <FormField as="select" label={t("adminForms.type")} value={question.type} onChange={(e) => changeQuestion(index, { type: e.target.value })}>
                  {TYPES.map((type) => (
                    <option key={type} value={type}>{t(`adminForms.types.${type}`)}</option>
                  ))}
                </FormField>
                <div className="field">
                  <label className="checkbox">
                    <input type="checkbox" checked={question.required} onChange={(e) => changeQuestion(index, { required: e.target.checked })} />
                    {t("adminForms.required")}
                  </label>
                </div>
              </div>
              {question.type === "CHOICE" && (
                <FormField as="textarea" rows={3} label={t("adminForms.options")} hint={t("adminForms.optionsHint")} value={question.optionsText} onChange={(e) => changeQuestion(index, { optionsText: e.target.value })} />
              )}
              {questions.length > 1 && (
                <button type="button" className="button button-secondary button-small" onClick={() => setQuestions(questions.filter((_, i) => i !== index))}>
                  {t("adminForms.removeQuestion")}
                </button>
              )}
            </fieldset>
          );
        })}
        {!locked && (
          <div>
            <button type="button" className="button button-secondary" onClick={() => setQuestions([...questions, newQuestion()])}>
              + {t("adminForms.addQuestion")}
            </button>
          </div>
        )}
        <div className="button-row">
          <button type="submit" className="button">{isNew ? t("adminForms.create") : t("common.save")}</button>
          {!isNew && (
            <button type="button" className="button button-danger" onClick={handleDelete}>{t("common.delete")}</button>
          )}
        </div>
      </form>
    </div>
  );
}
