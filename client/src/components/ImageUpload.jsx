// Shows a picture with "Change" and "Remove" buttons (admin).
// The file goes to uploadPath (POST) in a form field named "file"; the server
// checks its real type and size. We also check the size here, to answer at once.
import { useId, useState } from "react";
import { api } from "../api/client.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { ErrorMessage } from "./ErrorMessage.jsx";

const MAX_MB = 5;
const ACCEPT = "image/jpeg,image/png,image/webp";

export function ImageUpload({ label, imageUrl, uploadPath, deletePath, onDone, alt = "" }) {
  const { t } = useLanguage();
  const id = useId();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function send(request) {
    setBusy(true);
    setError(null);
    try {
      onDone(await request());
    } catch (apiError) {
      setError(apiError);
    } finally {
      setBusy(false);
    }
  }

  function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = ""; // lets the admin choose the same file again
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      setError({ code: "FILE_TOO_LARGE", message: "" });
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    send(() => api(uploadPath, { method: "POST", formData }));
  }

  return (
    <div className="field image-upload">
      <label htmlFor={id}>{label}</label>
      {imageUrl ? <img src={imageUrl} alt={alt} className="image-preview" /> : <p className="label">{t("images.none")}</p>}
      <ErrorMessage error={error} />
      <div className="button-row">
        <input id={id} type="file" accept={ACCEPT} onChange={handleFile} disabled={busy} />
        {imageUrl && deletePath && (
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => send(() => api(deletePath, { method: "DELETE" }))}>
            {t("images.remove")}
          </button>
        )}
      </div>
      <p className="field-hint">{busy ? t("images.sending") : t("images.hint")}</p>
    </div>
  );
}
