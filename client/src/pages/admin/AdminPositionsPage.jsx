// Admin: the club roles. One click opens or closes applications for a role.
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { Badge } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminPositionsPage() {
  const { t, pick } = useLanguage();
  const { data, error, loading, reload } = useApi("/admin/positions");
  const [actionError, setActionError] = useState(null);

  async function toggleOpen(position) {
    setActionError(null);
    try {
      await api(`/admin/positions/${position.id}`, {
        method: "PUT",
        body: { ...position, isOpen: !position.isOpen },
      });
      await reload();
    } catch (apiError) {
      setActionError(apiError);
    }
  }

  const positions = data?.positions ?? [];

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <div className="page-head">
        <h1>{t("admin.positions.title")}</h1>
        <Link to="/admin/positions/new" className="button">
          + {t("admin.positions.new")}
        </Link>
      </div>
      <p>{t("admin.positions.intro")}</p>
      <ErrorMessage error={error || actionError} />
      {loading && !data && <p>{t("common.loading")}</p>}

      {positions.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("admin.table.title")}</th>
                <th scope="col">{t("admin.positions.holder")}</th>
                <th scope="col">{t("admin.positions.applicationsTitle")}</th>
                <th scope="col">{t("admin.positions.isOpen")}</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position) => (
                <tr key={position.id}>
                  <td>
                    <Link to={`/admin/positions/${position.id}`}>{pick(position.titleEn, position.titleFr)}</Link>
                  </td>
                  <td>{position.holder ? position.holder.name : t("positions.vacant")}</td>
                  <td>
                    {position.pendingCount > 0 ? (
                      <Badge tone="warning">{t("admin.positions.pending", { n: position.pendingCount })}</Badge>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    {/* A real switch for screen readers: role="switch" + aria-checked. */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={position.isOpen}
                      aria-label={`${t("admin.positions.isOpen")}: ${pick(position.titleEn, position.titleFr)}`}
                      className="filter-button"
                      onClick={() => toggleOpen(position)}
                    >
                      {position.isOpen ? t("positions.open") : "—"}
                    </button>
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
