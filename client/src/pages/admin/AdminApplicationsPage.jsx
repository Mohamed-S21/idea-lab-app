// Admin: read applications and accept or reject them.
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { formatDate } from "../../utils/dates.js";
import { semesterLabel } from "../../utils/semesters.js";

const FILTERS = ["PENDING", "ACCEPTED", "REJECTED", ""];

export function AdminApplicationsPage() {
  const { language, t } = useLanguage();
  const [filter, setFilter] = useState("PENDING");
  const { data, error, loading, reload } = useApi(`/admin/applications?status=${filter}`);
  const [actionError, setActionError] = useState(null);

  async function decide(id, status) {
    setActionError(null);
    try {
      await api(`/admin/applications/${id}`, { method: "PATCH", body: { status } });
      await reload();
    } catch (apiError) {
      setActionError(apiError);
    }
  }

  const applications = data?.applications ?? [];

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <h1>{t("admin.applications.title")}</h1>

      {/* Filter buttons. aria-pressed tells screen readers which one is active. */}
      <div className="button-row" role="group" aria-label={t("admin.table.status")}>
        {FILTERS.map((value) => (
          <button
            key={value || "all"}
            type="button"
            className="filter-button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value ? t(`admin.applications.statuses.${value}`) : t("admin.applications.filterAll")}
          </button>
        ))}
      </div>

      <ErrorMessage error={error || actionError} />
      {loading && !data && <p>{t("common.loading")}</p>}
      {data && applications.length === 0 && <p>{t("admin.applications.empty")}</p>}

      <div className="stack">
        {applications.map((application) => (
          <article key={application.id} className="card application-card">
            <div className="page-head">
              <h2>
                {application.user.firstName} {application.user.lastName}{" "}
                <span className="label">({application.user.memberCode})</span>
              </h2>
              <Badge tone={STATUS_TONES[application.status]}>
                {t(`admin.applications.statuses.${application.status}`)}
              </Badge>
            </div>
            <p className="label">
              {application.user.email} ·{" "}
              {t("admin.applications.receivedOn", { date: formatDate(application.createdAt, language) })}
            </p>
            <dl className="facts">
              <dt>{t("apply.program")}</dt>
              <dd>{application.program ? t(`apply.programs.${application.program}`) : "—"}</dd>
              <dt>{t("apply.semester")}</dt>
              <dd>{application.semester ? semesterLabel(application.semester, t) : "—"}</dd>
              <dt>{t("apply.interest")}</dt>
              <dd>{application.interest ? t(`apply.interests.${application.interest}`) : "—"}</dd>
              <dt>{t("apply.motivation")}</dt>
              <dd className="pre-line">{application.motivation}</dd>
              {application.skills && (
                <>
                  <dt>{t("apply.skills")}</dt>
                  <dd className="pre-line">{application.skills}</dd>
                </>
              )}
            </dl>
            <div className="button-row">
              {application.status !== "ACCEPTED" && (
                <button type="button" className="button" onClick={() => decide(application.id, "ACCEPTED")}>
                  {t("admin.applications.accept")}
                </button>
              )}
              {application.status !== "REJECTED" && (
                <button type="button" className="button button-danger" onClick={() => decide(application.id, "REJECTED")}>
                  {t("admin.applications.reject")}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
