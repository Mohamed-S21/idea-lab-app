// Admin: write (/admin/announcements/new) or edit (/admin/announcements/:id) an announcement.
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const EMPTY_FORM = { titleEn: "", titleFr: "", bodyEn: "", bodyFr: "", isPublic: true, published: false };

export function AdminAnnouncementFormPage() {
  const { id } = useParams();
  const isNew = id === undefined;
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isNew) return;
    api(`/admin/announcements/${id}`)
      .then(({ announcement }) =>
        setForm({
          titleEn: announcement.titleEn,
          titleFr: announcement.titleFr,
          bodyEn: announcement.bodyEn,
          bodyFr: announcement.bodyFr,
          isPublic: announcement.isPublic,
          published: announcement.publishedAt !== null,
        }),
      )
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id, isNew]);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    try {
      if (isNew) {
        const data = await api("/admin/announcements", { method: "POST", body: form });
        navigate(`/admin/announcements/${data.announcement.id}`, { replace: true });
        return;
      }
      await api(`/admin/announcements/${id}`, { method: "PUT", body: form });
      setMessage(t("common.saved"));
    } catch (apiError) {
      setError(apiError);
    }
  }

  async function handleDelete() {
    if (!window.confirm(t("adminNews.confirmDelete"))) return;
    try {
      await api(`/admin/announcements/${id}`, { method: "DELETE" });
      navigate("/admin/announcements");
    } catch (apiError) {
      setError(apiError);
    }
  }

  if (loading) return <p className="container page">{t("common.loading")}</p>;

  const fieldErrors = error?.details ?? {};
  const field = (name, extra = {}) => ({
    name,
    label: t(`adminNews.${name}`),
    value: form[name],
    onChange: handleChange,
    error: fieldErrors[name],
    ...extra,
  });

  return (
    <div className="container page">
      <p>
        <Link to="/admin/announcements">← {t("adminNews.title")}</Link>
      </p>
      <h1>{isNew ? t("adminNews.new") : t("adminNews.edit")}</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div aria-live="polite">{message && <p className="alert alert-success">{message}</p>}</div>
        <ErrorMessage error={error} />
        <div className="two-columns">
          <FormField {...field("titleEn")} hint={t("admin.eventForm.titleHint")} />
          <FormField {...field("titleFr")} />
          <FormField as="textarea" rows={8} {...field("bodyEn")} />
          <FormField as="textarea" rows={8} {...field("bodyFr")} />
        </div>
        <div className="field">
          <label className="checkbox">
            <input type="checkbox" name="isPublic" checked={form.isPublic} onChange={handleChange} />
            {t("adminNews.isPublic")}
          </label>
          <p className="field-hint">{t("adminNews.isPublicHint")}</p>
        </div>
        <div className="field">
          <label className="checkbox">
            <input type="checkbox" name="published" checked={form.published} onChange={handleChange} />
            {t("adminNews.published")}
          </label>
        </div>
        <div className="button-row">
          <button type="submit" className="button">
            {isNew ? t("adminNews.create") : t("common.save")}
          </button>
          {!isNew && (
            <button type="button" className="button button-danger" onClick={handleDelete}>
              {t("common.delete")}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
