// Admin: the list of forms, with the number of answers.
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminFormsPage() {
  const { t, pick } = useLanguage();
  const { data, error } = useApi("/admin/forms");
  const forms = data?.forms ?? [];

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <div className="page-head">
        <h1>{t("adminForms.title")}</h1>
        <Link to="/admin/forms/new" className="button">+ {t("adminForms.new")}</Link>
      </div>
      <ErrorMessage error={error} />
      {data && forms.length === 0 && <p>{t("adminForms.none")}</p>}
      {forms.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("admin.table.title")}</th>
                <th scope="col">{t("admin.table.status")}</th>
                <th scope="col">{t("adminForms.answers")}</th>
              </tr>
            </thead>
            <tbody>
              {forms.map((form) => (
                <tr key={form.id}>
                  <td>
                    <Link to={`/admin/forms/${form.id}`}>{pick(form.titleEn, form.titleFr)}</Link>
                    {form.event && <span className="label"> · {pick(form.event.titleEn, form.event.titleFr)}</span>}
                  </td>
                  <td>{form.isOpen ? <Badge tone="success">{t("adminForms.open")}</Badge> : <Badge>{t("adminForms.closed")}</Badge>}</td>
                  <td>
                    <Link to={`/admin/forms/${form.id}/responses`}>{form.responseCount}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
