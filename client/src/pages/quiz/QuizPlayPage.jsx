// Play a live quiz on the phone. The page asks the server for the state every
// 2 seconds. The server decides everything: which question, the time left,
// the points. The right answer only arrives once the question is closed.
import { useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { usePolling, useSecondsLeft } from "../../hooks/usePolling.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { Leaderboard } from "../../components/quiz/Leaderboard.jsx";

function optionClass(index, question, myAnswer) {
  const classes = ["quiz-option"];
  if (myAnswer?.choiceIndex === index) classes.push("is-chosen");
  if (!question.isOpen && question.correctIndex === index) classes.push("is-correct");
  return classes.join(" ");
}

export function QuizPlayPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, pick } = useLanguage();
  const { data, error, refresh, clockOffset } = usePolling(`/quizzes/${id}/state`);
  const [answerError, setAnswerError] = useState(null);
  const secondsLeft = useSecondsLeft(data?.question?.isOpen ? data.question.closesAt : null, clockOffset);

  async function answer(choiceIndex) {
    setAnswerError(null);
    try {
      await api(`/quizzes/${id}/answer`, { method: "POST", body: { questionId: data.question.id, choiceIndex } });
    } catch (apiError) {
      setAnswerError(apiError);
    }
    refresh();
  }

  if (error && !data) {
    return (
      <div className="container page narrow">
        <ErrorMessage error={error} />
        <Link to="/quizzes">← {t("quiz.title")}</Link>
      </div>
    );
  }
  if (!data) return <p className="container page">{t("common.loading")}</p>;

  const { quiz, question, myAnswer } = data;
  // Open on the server, but our countdown says 0: we wait for the next refresh.
  const canAnswer = question?.isOpen && !myAnswer && secondsLeft > 0;

  return (
    <div className="container page narrow quiz-page">
      <h1>{pick(quiz.titleEn, quiz.titleFr)}</h1>
      <p className="label">{t("quiz.myScore", { n: data.myScore })}</p>

      {quiz.status === "FINISHED" && <p className="alert alert-success">{t("quiz.finished")}</p>}
      {quiz.status === "LIVE" && !question && <p className="card">{t("quiz.waitingStart")}</p>}

      {question && quiz.status === "LIVE" && (
        <section className="card stack" aria-live="polite">
          <p className="label">
            {t("quiz.questionOf", { n: question.number, total: question.total })}
            {question.isOpen && ` · ${t("quiz.secondsLeft", { n: secondsLeft })}`}
          </p>
          <h2>{pick(question.textEn, question.textFr)}</h2>
          <ErrorMessage error={answerError} />
          <div className="quiz-options">
            {question.options.map((option, index) => (
              <button key={option} type="button" className={optionClass(index, question, myAnswer)} disabled={!canAnswer} onClick={() => answer(index)} aria-pressed={myAnswer?.choiceIndex === index}>
                {option}
              </button>
            ))}
          </div>
          {question.isOpen && myAnswer && <p>{t("quiz.answerSent")}</p>}
          {!question.isOpen && myAnswer && (
            <p className={myAnswer.isCorrect ? "alert alert-success" : "alert alert-error"}>
              {myAnswer.isCorrect ? t("quiz.right", { n: myAnswer.points }) : t("quiz.wrong")}
            </p>
          )}
          {!question.isOpen && !myAnswer && <p>{t("quiz.noAnswer")}</p>}
        </section>
      )}

      {data.leaderboard && (
        <section className="card">
          <h2>{t("quiz.leaderboard")}</h2>
          <Leaderboard rows={data.leaderboard} highlightUserId={user.id} />
        </section>
      )}
    </div>
  );
}
