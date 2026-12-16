// Admin: the list of quizzes.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const TONES = { DRAFT: "neutral", LIVE: "success", FINISHED: "warning" };

export function AdminQuizzesPage() {
  const { t, pick } = useLanguage();
  const { data, error } = useApi("/admin/quizzes");
  const quizzes = data?.quizzes ?? [];
  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <div className="page-head">
        <h1>{t("adminQuiz.title")}</h1>
        <Link to="/admin/quizzes/new" className="button">+ {t("adminQuiz.new")}</Link>
      </div>
      <ErrorMessage error={error} />
      {data && quizzes.length === 0 && <p>{t("adminQuiz.none")}</p>}
      <ul className="plain-list stack">
        {quizzes.map((quiz) => (
          <li key={quiz.id} className="card document-row">
            <span>
              <strong>{pick(quiz.titleEn, quiz.titleFr)}</strong>{" "}
              <span className="label">
                {t("adminQuiz.questionCount", { n: quiz.questionCount })}
                {quiz.event && ` · ${pick(quiz.event.titleEn, quiz.event.titleFr)}`}
              </span>{" "}
              <Badge tone={TONES[quiz.status]}>{t(`adminQuiz.statuses.${quiz.status}`)}</Badge>
            </span>
            <span className="button-row">
              {quiz.status === "DRAFT" && <Link to={`/admin/quizzes/${quiz.id}`} className="button button-secondary button-small">{t("adminQuiz.edit")}</Link>}
              <Link to={`/admin/quizzes/${quiz.id}/live`} className="button button-small">{t("adminQuiz.liveScreen")}</Link>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
