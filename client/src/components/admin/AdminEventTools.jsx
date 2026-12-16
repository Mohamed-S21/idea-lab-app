// Admin, under the event form: check-in, the checklist (with progress), the teams and the documents.
import { useState } from "react";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { downloadDocument, formatSize } from "../../utils/documents.js";
import { FormField } from "../FormField.jsx";
import { ErrorMessage } from "../ErrorMessage.jsx";
import { CheckInPanel } from "./CheckInPanel.jsx";

function ChecklistEditor({ eventId }) {
  const { t, pick } = useLanguage();
  const { data, reload } = useApi(`/admin/events/${eventId}/checklist`);
  const [form, setForm] = useState({ labelEn: "", labelFr: "" });
  const [error, setError] = useState(null);

  async function send(request) {
    setError(null);
    try {
      await request();
      await reload();
    } catch (apiError) {
      setError(apiError);
    }
  }

  function add(event) {
    event.preventDefault();
    const sortOrder = (data?.items.length ?? 0) + 1;
    send(async () => {
      await api(`/admin/events/${eventId}/checklist`, { method: "POST", body: { ...form, sortOrder } });
      setForm({ labelEn: "", labelFr: "" });
    });
  }

  const items = data?.items ?? [];
  return (
    <section className="card">
      <h2>{t("eventTools.checklistTitle")}</h2>
      <p className="field-hint">{t("eventTools.checklistAdminHint")}</p>
      <ErrorMessage error={error} />
      {items.length > 0 && (
        <ul className="plain-list stack">
          {items.map((item) => (
            <li key={item.id} className="document-row">
              <span>
                {pick(item.labelEn, item.labelFr)}{" "}
                <span className="label">{t("eventTools.doneBy", { n: item.doneCount, total: data.participants })}</span>
              </span>
              <button type="button" className="button button-danger button-small" onClick={() => send(() => api(`/admin/events/${eventId}/checklist/${item.id}`, { method: "DELETE" }))}>
                {t("common.delete")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="form" onSubmit={add} noValidate>
        <div className="form-row">
          <FormField label={t("eventTools.labelEn")} name="labelEn" value={form.labelEn} onChange={(e) => setForm({ ...form, labelEn: e.target.value })} error={error?.details?.labelEn} />
          <FormField label={t("eventTools.labelFr")} name="labelFr" value={form.labelFr} onChange={(e) => setForm({ ...form, labelFr: e.target.value })} />
        </div>
        <div>
          <button type="submit" className="button button-secondary">+ {t("eventTools.addItem")}</button>
        </div>
      </form>
    </section>
  );
}

function TeamsList({ eventId }) {
  const { t } = useLanguage();
  const { data } = useApi(`/admin/events/${eventId}/teams`);
  const teams = data?.teams ?? [];
  return (
    <section className="card">
      <h2>{t("eventTools.teamsTitle", { n: teams.length })}</h2>
      {teams.length === 0 && <p>{t("eventTools.noTeams")}</p>}
      <ul className="plain-list stack">
        {teams.map((team) => (
          <li key={team.id}>
            <strong>{team.name}</strong> <span className="label">({team.code})</span>: {team.members.map((m) => `${m.firstName} ${m.lastName}`).join(", ")}
          </li>
        ))}
      </ul>
    </section>
  );
}

function DocumentsList({ eventId }) {
  const { t } = useLanguage();
  const { data } = useApi(`/admin/events/${eventId}/documents`);
  const [error, setError] = useState(null);
  const documents = data?.documents ?? [];
  return (
    <section className="card">
      <h2>{t("eventTools.documentsAdminTitle", { n: documents.length })}</h2>
      <ErrorMessage error={error} />
      {documents.length === 0 && <p>{t("eventTools.noDocuments")}</p>}
      <ul className="plain-list stack">
        {documents.map((document) => (
          <li key={document.id} className="document-row">
            <span>
              <strong>{document.fileName}</strong> <span className="label">{formatSize(document.sizeBytes)} · {document.owner?.name}</span>
            </span>
            <button type="button" className="button button-small" onClick={() => downloadDocument(document.id).catch(setError)}>
              {t("eventTools.download")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AdminEventTools({ eventId }) {
  return (
    <div className="stack section">
      <CheckInPanel eventId={eventId} />
      <ChecklistEditor eventId={eventId} />
      <TeamsList eventId={eventId} />
      <DocumentsList eventId={eventId} />
    </div>
  );
}
