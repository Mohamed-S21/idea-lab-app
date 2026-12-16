// Admin: members list with search, deactivate/reactivate, make or remove admin, CSV export.
// The server refuses to remove the last active admin (error LAST_ADMIN).
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate } from "../../utils/dates.js";
import { Badge } from "../../components/Badge.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function AdminMembersPage() {
  const { user: me } = useAuth();
  const { language, t } = useLanguage();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = `search=${encodeURIComponent(search)}`;
  const { data, error, loading, reload } = useApi(`/admin/members?${query}&page=${page}`);
  const [actionError, setActionError] = useState(null);

  function handleSearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  }

  async function update(member, change, confirmKey) {
    if (!window.confirm(t(confirmKey, { name: `${member.firstName} ${member.lastName}` }))) return;
    setActionError(null);
    try {
      await api(`/admin/members/${member.id}`, { method: "PATCH", body: change });
      await reload();
    } catch (apiError) {
      setActionError(apiError);
    }
  }

  const members = data?.members ?? [];
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <div className="page-head">
        <h1>{t("adminMembers.title")}</h1>
        {/* A normal link: the browser downloads the file with the session cookie. */}
        <a href={`/api/admin/members/export.csv?${query}`} className="button button-secondary" download>
          {t("adminMembers.exportCsv")}
        </a>
      </div>

      <form className="search-form" onSubmit={handleSearch} role="search">
        <label htmlFor="member-search">{t("adminMembers.searchLabel")}</label>
        <input id="member-search" type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        <button type="submit" className="button">
          {t("adminMembers.search")}
        </button>
      </form>

      <ErrorMessage error={error || actionError} />
      {loading && !data && <p>{t("common.loading")}</p>}
      {data && <p aria-live="polite">{t("adminMembers.count", { n: data.total })}</p>}

      {members.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("admin.table.code")}</th>
                <th scope="col">{t("admin.table.name")}</th>
                <th scope="col">{t("admin.table.email")}</th>
                <th scope="col">{t("adminMembers.role")}</th>
                <th scope="col">{t("adminMembers.joined")}</th>
                <th scope="col">{t("adminMembers.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className={member.isActive ? undefined : "row-muted"}>
                  <td>{member.memberCode}</td>
                  <td>
                    {member.firstName} {member.lastName} {member.isDemo && <Badge>{t("adminMembers.demo")}</Badge>}
                    {!member.isActive && <Badge tone="danger">{t("adminMembers.inactive")}</Badge>}
                  </td>
                  <td>{member.email}</td>
                  <td>{member.role === "ADMIN" ? <Badge tone="success">{t("adminMembers.admin")}</Badge> : t("adminMembers.member")}</td>
                  <td>{formatDate(member.createdAt, language)}</td>
                  <td className="button-row">
                    {member.isActive ? (
                      <button type="button" className="button button-danger button-small" onClick={() => update(member, { isActive: false }, "adminMembers.confirmDeactivate")}>
                        {t("adminMembers.deactivate")}
                      </button>
                    ) : (
                      <button type="button" className="button button-secondary button-small" onClick={() => update(member, { isActive: true }, "adminMembers.confirmReactivate")}>
                        {t("adminMembers.reactivate")}
                      </button>
                    )}
                    {member.role === "ADMIN" ? (
                      <button type="button" className="button button-secondary button-small" onClick={() => update(member, { role: "MEMBER" }, member.id === me.id ? "adminMembers.confirmRemoveSelf" : "adminMembers.confirmRemoveAdmin")}>
                        {t("adminMembers.removeAdmin")}
                      </button>
                    ) : (
                      <button type="button" className="button button-secondary button-small" onClick={() => update(member, { role: "ADMIN" }, "adminMembers.confirmMakeAdmin")}>
                        {t("adminMembers.makeAdmin")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && (
        <nav className="button-row" aria-label={t("adminMembers.pages")}>
          <button type="button" className="button button-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
            ← {t("adminMembers.previous")}
          </button>
          <span>{t("adminMembers.pageOf", { page, total: lastPage })}</span>
          <button type="button" className="button button-secondary" disabled={page === lastPage} onClick={() => setPage(page + 1)}>
            {t("adminMembers.next")} →
          </button>
        </nav>
      )}
    </div>
  );
}
