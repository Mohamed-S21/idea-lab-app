// My documents for an event (and my teammates'): upload before the deadline,
// download (short signed link), delete mine while uploads are open.
import { useState } from "react";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDateTime } from "../../utils/dates.js";
import { downloadDocument, formatSize } from "../../utils/documents.js";
import { ErrorMessage } from "../ErrorMessage.jsx";

const MAX_MB = 10;
const ACCEPT = ".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation";

export function DocumentsBox({ event }) {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { data, reload } = useApi(`/events/${event.id}/documents`);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reload();
    } catch (apiError) {
      setError(apiError);
    } finally {
      setBusy(false);
    }
  }

  function handleFile(changeEvent) {
    const file = changeEvent.target.files[0];
    changeEvent.target.value = "";
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      setError({ code: "DOCUMENT_TOO_LARGE", message: "" });
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    run(() => api(`/events/${event.id}/documents`, { method: "POST", formData }));
  }

  const documents = data?.documents ?? [];

  return (
    <section className="card">
      <h2>{t("eventTools.documentsTitle")}</h2>
      <p className="label">
        {event.uploadsOpen
          ? t("eventTools.uploadUntil", { date: formatDateTime(event.uploadDeadline, language) })
          : t("eventTools.uploadsClosed")}
      </p>
      <div aria-live="polite">
        <ErrorMessage error={error} />
      </div>

      {event.uploadsOpen && (
        <div className="field">
          <label htmlFor={`upload-${event.id}`}>{t("eventTools.addDocument")}</label>
          <input id={`upload-${event.id}`} type="file" accept={ACCEPT} onChange={handleFile} disabled={busy} />
          <p className="field-hint">{busy ? t("images.sending") : t("eventTools.documentHint")}</p>
        </div>
      )}

      {documents.length === 0 ? (
        <p>{t("eventTools.noDocuments")}</p>
      ) : (
        <ul className="plain-list stack">
          {documents.map((document) => (
            <li key={document.id} className="document-row">
              <span>
                <strong>{document.fileName}</strong>{" "}
                <span className="label">
                  {formatSize(document.sizeBytes)} · {document.owner?.name}
                </span>
              </span>
              <span className="button-row">
                <button type="button" className="button button-small" onClick={() => run(() => downloadDocument(document.id))}>
                  {t("eventTools.download")}
                </button>
                {event.uploadsOpen && document.owner?.id === user.id && (
                  <button type="button" className="button button-danger button-small" onClick={() => window.confirm(t("eventTools.confirmDeleteDocument")) && run(() => api(`/documents/${document.id}`, { method: "DELETE" }))}>
                    {t("common.delete")}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
