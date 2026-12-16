// Admin: run the quiz live (to show on the projector). Refreshed every 2 seconds.
import { useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { usePolling, useSecondsLeft } from "../../hooks/usePolling.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { Leaderboard } from "../../components/quiz/Leaderboard.jsx";

export function AdminQuizLivePage() {
  const { id } = useParams();
  const { t, pick } = useLanguage();
  const { data, error, refresh, clockOffset } = usePolling(`/admin/quizzes/${id}/live`);
  const [actionError, setActionError] = useState(null);
  const secondsLeft = useSecondsLeft(data?.question?.isOpen ? data.question.closesAt : null, clockOffset);

  async function action(name) {
    setActionError(null);
    try {
      await api(`/admin/quizzes/${id}/${name}`, { method: "POST" });
    } catch (apiError) {
      setActionError(apiError);
    }
    refresh();
  }

  if (error && !data) return <div className="container page"><ErrorMessage error={error} /></div>;
  if (!data) return <p className="container page">{t("common.loading")}</p>;
  const { quiz, question } = data;
  const isOpen = question?.isOpen && secondsLeft > 0;

  return (
    <div className="container page quiz-page">
      <p>
        <Link to="/admin/quizzes">← {t("adminQuiz.title")}</Link>
      </p>
      <h1>{pick(quiz.titleEn, quiz.titleFr)}</h1>
      <p className="label">
        {t(`adminQuiz.statuses.${quiz.status}`)} · {t("adminQuiz.playerCount", { n: data.playerCount })} · {t("adminQuiz.joinAt")}
      </p>
      <ErrorMessage error={actionError} />

      <div className="button-row">
        {quiz.status === "DRAFT" && <button type="button" className="button" onClick={() => action("start")}>{t("adminQuiz.start")}</button>}
        {quiz.status === "LIVE" && !isOpen && data.hasNext && <button type="button" className="button" onClick={() => action("next")}>{question ? t("adminQuiz.next") : t("adminQuiz.first")}</button>}
        {quiz.status === "LIVE" && isOpen && <button type="button" className="button button-secondary" onClick={() => action("close")}>{t("adminQuiz.closeNow")}</button>}
        {quiz.status === "LIVE" && <button type="button" className="button button-danger" onClick={() => window.confirm(t("adminQuiz.confirmFinish")) && action("finish")}>{t("adminQuiz.finish")}</button>}
      </div>

      {question && (
        <section className="card stack" aria-live="polite">
          <p className="label">
            {t("quiz.questionOf", { n: question.number, total: quiz.questionCount })}
            {isOpen ? ` · ${t("quiz.secondsLeft", { n: secondsLeft })}` : ` · ${t("adminQuiz.closed")}`}
          </p>
          <h2>{pick(question.textEn, question.textFr)}</h2>
          <ul className="plain-list stack">
            {question.options.map((option, index) => (
              <li key={option} className={!isOpen && index === question.correctIndex ? "quiz-option is-correct" : "quiz-option"}>
                {option} {!isOpen && <strong>· {t("adminQuiz.answerCount", { n: data.answersPerOption[index] })}</strong>}
              </li>
            ))}
          </ul>
          <p>{t("adminQuiz.answered", { n: data.answeredCount })}</p>
        </section>
      )}

      <section className="card">
        <h2>{t("quiz.leaderboard")}</h2>
        <Leaderboard rows={data.leaderboard} />
      </section>
    </div>
  );
}
