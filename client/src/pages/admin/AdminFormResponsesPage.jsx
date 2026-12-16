// Admin: the answers of a form in a table, and the CSV download.
import { Link, useParams } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDateTime } from "../../utils/dates.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminFormResponsesPage() {
  const { id } = useParams();
  const { language, t, pick } = useLanguage();
  const { data, error } = useApi(`/admin/forms/${id}/responses`);

  if (error) return <div className="container page"><ErrorMessage error={error} /></div>;
  if (!data) return <p className="container page">{t("common.loading")}</p>;
  const { form, responses } = data;

  return (
    <div className="container page">
      <p>
        <Link to={`/admin/forms/${id}`}>← {pick(form.titleEn, form.titleFr)}</Link>
      </p>
      <div className="page-head">
        <h1>{t("adminForms.answersTitle", { n: responses.length })}</h1>
        <a href={`/api/admin/forms/${id}/responses.csv`} className="button button-secondary" download>
          {t("adminMembers.exportCsv")}
        </a>
      </div>
      {responses.length === 0 ? (
        <p>{t("adminForms.noAnswers")}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("admin.table.name")}</th>
                {form.fields.map((field) => (
                  <th key={field.id} scope="col">{pick(field.labelEn, field.labelFr)}</th>
                ))}
                <th scope="col">{t("admin.table.date")}</th>
              </tr>
            </thead>
            <tbody>
              {responses.map((response) => (
                <tr key={response.id}>
                  <td>
                    {response.member.name} <span className="label">{response.member.memberCode}</span>
                  </td>
                  {form.fields.map((field) => (
                    <td key={field.id} className="pre-line">{response.answers[field.id] ?? "—"}</td>
                  ))}
                  <td>{formatDateTime(response.updatedAt, language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
