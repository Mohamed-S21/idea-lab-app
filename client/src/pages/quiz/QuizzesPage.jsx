// The live quizzes I can join now.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function QuizzesPage() {
  const { t, pick } = useLanguage();
  const { data, error } = useApi("/quizzes");
  const quizzes = data?.quizzes ?? [];
  return (
    <div className="container page narrow">
      <h1>{t("quiz.title")}</h1>
      <ErrorMessage error={error} />
      {data && quizzes.length === 0 && <p>{t("quiz.noLive")}</p>}
      <ul className="plain-list stack">
        {quizzes.map((quiz) => (
          <li key={quiz.id}>
            <Link to={`/quizzes/${quiz.id}`} className="button">
              {t("quiz.join")}: {pick(quiz.titleEn, quiz.titleFr)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
