// The forms I can answer (open forms, and the ones of events I am registered to).
import { Link } from "react-router";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function FormsPage() {
  const { t, pick } = useLanguage();
  const { data, error, loading } = useApi("/forms");
  const forms = data?.forms ?? [];

  return (
    <div className="container page">
      <h1>{t("forms.title")}</h1>
      <ErrorMessage error={error} />
      {loading && !data && <p>{t("common.loading")}</p>}
      {data && forms.length === 0 && <p>{t("forms.none")}</p>}
      <ul className="plain-list stack">
        {forms.map((form) => (
          <li key={form.id} className="card document-row">
            <span>
              <Link to={`/forms/${form.id}`}>{pick(form.titleEn, form.titleFr)}</Link>
              {form.event && <span className="label"> · {pick(form.event.titleEn, form.event.titleFr)}</span>}
            </span>
            {form.answered ? <Badge tone="success">{t("forms.answered")}</Badge> : <Badge tone="warning">{t("forms.toAnswer")}</Badge>}
          </li>
        ))}
      </ul>
    </div>
  );
}
