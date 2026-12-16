// Admin: write a quiz (only while it is a draft).
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const newQuestion = () => ({ textEn: "", textFr: "", options: ["", "", "", ""], correctIndex: 0, timeLimitSec: 20 });

export function AdminQuizEditPage() {
  const { id } = useParams();
  const isNew = id === undefined;
  const { t, pick } = useLanguage();
  const navigate = useNavigate();
  const { data: eventsData } = useApi("/admin/events");
  const [form, setForm] = useState({ titleEn: "", titleFr: "", eventId: "" });
  const [questions, setQuestions] = useState([newQuestion()]);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isNew) return;
    api(`/admin/quizzes/${id}`)
      .then(({ quiz }) => {
        setForm({ titleEn: quiz.titleEn, titleFr: quiz.titleFr, eventId: quiz.eventId ?? "" });
        // Always 4 option boxes in the editor; empty ones are ignored by the server.
        setQuestions(quiz.questions.map((q) => ({ ...q, options: [...q.options, "", "", ""].slice(0, 4) })));
      })
      .catch(setError);
  }, [id, isNew]);

  function changeQuestion(index, values) {
    setQuestions(questions.map((question, i) => (i === index ? { ...question, ...values } : question)));
    setMessage("");
  }

  function changeOption(index, optionIndex, value) {
    const options = [...questions[index].options];
    options[optionIndex] = value;
    changeQuestion(index, { options });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    // Empty boxes are removed, so the index of the right answer must follow.
    const cleaned = questions.map((question) => {
      const filled = question.options.map((text, index) => ({ text: text.trim(), index })).filter((o) => o.text);
      return {
        textEn: question.textEn,
        textFr: question.textFr,
        options: filled.map((o) => o.text),
        correctIndex: filled.findIndex((o) => o.index === Number(question.correctIndex)),
        timeLimitSec: question.timeLimitSec === "" ? "" : Number(question.timeLimitSec),
      };
    });
    const body = { ...form, eventId: form.eventId === "" ? "" : Number(form.eventId), questions: cleaned };
    try {
      if (isNew) {
        const data = await api("/admin/quizzes", { method: "POST", body });
        navigate(`/admin/quizzes/${data.quiz.id}`, { replace: true });
        return;
      }
      await api(`/admin/quizzes/${id}`, { method: "PUT", body });
      setMessage(t("common.saved"));
    } catch (apiError) {
      setError(apiError);
    }
  }

  async function handleDelete() {
    if (!window.confirm(t("adminQuiz.confirmDelete"))) return;
    try {
      await api(`/admin/quizzes/${id}`, { method: "DELETE" });
      navigate("/admin/quizzes");
    } catch (apiError) {
      setError(apiError);
    }
  }

  const fieldErrors = error?.details ?? {};

  return (
    <div className="container page">
      <p>
        <Link to="/admin/quizzes">← {t("adminQuiz.title")}</Link>
      </p>
      <h1>{isNew ? t("adminQuiz.new") : t("adminQuiz.edit")}</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div aria-live="polite">{message && <p className="alert alert-success">{message}</p>}</div>
        <ErrorMessage error={error} />
        <div className="form-row">
          <FormField label={t("adminForms.titleEn")} name="titleEn" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} error={fieldErrors.titleEn} />
          <FormField label={t("adminForms.titleFr")} name="titleFr" value={form.titleFr} onChange={(e) => setForm({ ...form, titleFr: e.target.value })} />
        </div>
        <FormField as="select" label={t("adminQuiz.players")} name="eventId" value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value })} error={fieldErrors.eventId}>
          <option value="">{t("adminForms.allMembers")}</option>
          {(eventsData?.events ?? []).map((item) => (
            <option key={item.id} value={item.id}>{pick(item.titleEn, item.titleFr)}</option>
          ))}
        </FormField>

        {questions.map((question, index) => {
          const questionError = fieldErrors[`questions.${index}`];
          return (
            <fieldset key={index}>
              <legend>{t("adminForms.questionNumber", { n: index + 1 })}</legend>
              {questionError && <p className="field-error">{t(`fieldErrors.${questionError}`)}</p>}
              <div className="form-row">
                <FormField label={t("adminForms.labelEn")} value={question.textEn} onChange={(e) => changeQuestion(index, { textEn: e.target.value })} />
                <FormField label={t("adminForms.labelFr")} value={question.textFr} onChange={(e) => changeQuestion(index, { textFr: e.target.value })} />
              </div>
              <p className="field-hint">{t("adminQuiz.optionsHint")}</p>
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="quiz-option-edit">
                  <input type="radio" name={`correct-${index}`} checked={Number(question.correctIndex) === optionIndex} onChange={() => changeQuestion(index, { correctIndex: optionIndex })} aria-label={t("adminQuiz.markCorrect", { n: optionIndex + 1 })} />
                  <FormField label={t("adminQuiz.option", { n: optionIndex + 1 })} value={option} onChange={(e) => changeOption(index, optionIndex, e.target.value)} />
                </div>
              ))}
              <FormField type="number" min="5" max="120" label={t("adminQuiz.timeLimit")} value={question.timeLimitSec} onChange={(e) => changeQuestion(index, { timeLimitSec: e.target.value })} />
              {questions.length > 1 && (
                <button type="button" className="button button-secondary button-small" onClick={() => setQuestions(questions.filter((_, i) => i !== index))}>
                  {t("adminForms.removeQuestion")}
                </button>
              )}
            </fieldset>
          );
        })}
        <div>
          <button type="button" className="button button-secondary" onClick={() => setQuestions([...questions, newQuestion()])}>
            + {t("adminForms.addQuestion")}
          </button>
        </div>
        <div className="button-row">
          <button type="submit" className="button">{isNew ? t("adminQuiz.create") : t("common.save")}</button>
          {!isNew && <button type="button" className="button button-danger" onClick={handleDelete}>{t("common.delete")}</button>}
        </div>
      </form>
    </div>
  );
}
