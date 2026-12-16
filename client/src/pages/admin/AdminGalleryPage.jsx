// Admin: add pictures to the Gallery, change their captions and order, delete them.
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const MAX_MB = 5;
const EMPTY = { captionEn: "", captionFr: "", sortOrder: "" };

function PhotoRow({ photo, onChanged }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ captionEn: photo.captionEn, captionFr: photo.captionFr, sortOrder: photo.sortOrder });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSaved(false);
  }

  async function save() {
    setError(null);
    try {
      await api(`/admin/gallery/${photo.id}`, { method: "PUT", body: { ...form, sortOrder: form.sortOrder === "" ? "" : Number(form.sortOrder) } });
      setSaved(true);
    } catch (apiError) {
      setError(apiError);
    }
  }

  async function remove() {
    if (!window.confirm(t("adminGallery.confirmDelete"))) return;
    try {
      await api(`/admin/gallery/${photo.id}`, { method: "DELETE" });
      onChanged();
    } catch (apiError) {
      setError(apiError);
    }
  }

  return (
    <li className="card gallery-admin-item">
      <img src={photo.url} alt={form.captionEn || form.captionFr} className="image-preview" />
      <div className="form">
        <ErrorMessage error={error} />
        <FormField label={t("adminGallery.captionEn")} name="captionEn" value={form.captionEn} onChange={handleChange} error={error?.details?.captionEn} />
        <FormField label={t("adminGallery.captionFr")} name="captionFr" value={form.captionFr} onChange={handleChange} error={error?.details?.captionFr} />
        <FormField type="number" min="0" label={t("adminGallery.sortOrder")} name="sortOrder" value={form.sortOrder} onChange={handleChange} error={error?.details?.sortOrder} />
        <div className="button-row">
          <button type="button" className="button" onClick={save}>
            {t("common.save")}
          </button>
          <button type="button" className="button button-danger" onClick={remove}>
            {t("common.delete")}
          </button>
          <span aria-live="polite">{saved && t("common.saved")}</span>
        </div>
      </div>
    </li>
  );
}

export function AdminGalleryPage() {
  const { t } = useLanguage();
  const { data, error, reload } = useApi("/admin/gallery");
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [formError, setFormError] = useState(null);
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    if (!file) {
      setFormError({ code: "VALIDATION_ERROR", details: { file: "REQUIRED" } });
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setFormError({ code: "FILE_TOO_LARGE", message: "" });
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    for (const [name, value] of Object.entries(form)) formData.append(name, value);
    setSending(true);
    try {
      await api("/admin/gallery", { method: "POST", formData });
      setForm(EMPTY);
      setFile(null);
      event.target.reset(); // empties the file field
      await reload();
    } catch (apiError) {
      setFormError(apiError);
    } finally {
      setSending(false);
    }
  }

  const photos = data?.photos ?? [];

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <h1>{t("adminGallery.title")}</h1>

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <h2>{t("adminGallery.add")}</h2>
        <ErrorMessage error={formError} />
        <div className="field">
          <label htmlFor="gallery-file">{t("adminGallery.file")}</label>
          <input id="gallery-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files[0] ?? null)} />
          <p className="field-hint">{t("images.hint")}</p>
          {formError?.details?.file && <p className="field-error">{t(`fieldErrors.${formError.details.file}`)}</p>}
        </div>
        <div className="form-row">
          <FormField label={t("adminGallery.captionEn")} name="captionEn" value={form.captionEn} onChange={handleChange} hint={t("adminGallery.captionHint")} />
          <FormField label={t("adminGallery.captionFr")} name="captionFr" value={form.captionFr} onChange={handleChange} />
        </div>
        <FormField type="number" min="0" label={t("adminGallery.sortOrder")} name="sortOrder" value={form.sortOrder} onChange={handleChange} hint={t("adminGallery.sortHint")} />
        <div>
          <button type="submit" className="button" disabled={sending}>
            {sending ? t("images.sending") : t("adminGallery.upload")}
          </button>
        </div>
      </form>

      <h2>{t("adminGallery.listTitle", { n: photos.length })}</h2>
      <ErrorMessage error={error} />
      <ul className="plain-list stack">
        {photos.map((photo) => (
          <PhotoRow key={photo.id} photo={photo} onChanged={reload} />
        ))}
      </ul>
    </div>
  );
}
