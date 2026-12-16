// The top 10 of a quiz (points of the closed questions only).
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export function Leaderboard({ rows, highlightUserId }) {
  const { t } = useLanguage();
  if (!rows || rows.length === 0) return <p>{t("quiz.noScores")}</p>;
  return (
    <ol className="plain-list leaderboard">
      {rows.map((row) => (
        <li key={row.userId} className={row.userId === highlightUserId ? "is-me" : undefined}>
          <span>
            {row.rank}. {row.name}
          </span>
          <strong>{t("quiz.points", { n: row.points })}</strong>
        </li>
      ))}
    </ol>
  );
}
