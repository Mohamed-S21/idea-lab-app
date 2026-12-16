// Admin: send a group email. Steps: write -> preview (who and how many) -> confirm.
// Shows the emails left today and the log of the last sendings.
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDateTime } from "../../utils/dates.js";
import { Badge } from "../../components/Badge.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

const EMPTY_FORM = { audience: "ALL_MEMBERS", eventId: "", subject: "", message: "" };

function QuotaBox({ quota }) {
  const { t } = useLanguage();
  return (
    <div className="card callout">
      <p>
        <strong>{t("adminEmails.left", { n: quota.remaining, limit: quota.dailyLimit })}</strong>
      </p>
      <p className="label">
        {t("adminEmails.reserved", { n: quota.reservedForReset })} · {t(`adminEmails.modes.${quota.mode}`)}
      </p>
    </div>
  );
}

function audienceText(audience, t) {
  if (audience.startsWith("EVENT:")) return t("adminEmails.eventNumber", { id: audience.slice(6) });
  return t(`adminEmails.audiences.${audience}`, {});
}

function EmailLog({ log }) {
  const { language, t } = useLanguage();
  if (log.length === 0) return <p>{t("adminEmails.noLog")}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">{t("admin.table.date")}</th>
            <th scope="col">{t("adminEmails.subject")}</th>
            <th scope="col">{t("adminEmails.audience")}</th>
            <th scope="col">{t("adminEmails.sentCount")}</th>
            <th scope="col">{t("admin.table.status")}</th>
          </tr>
        </thead>
        <tbody>
          {log.map((entry) => (
            <tr key={entry.id}>
              <td>{formatDateTime(entry.createdAt, language)}</td>
              <td>
                {entry.kind === "PASSWORD_RESET" ? t("adminEmails.resetEmail") : entry.subject}
                {entry.sentBy && <span className="label"> · {entry.sentBy}</span>}
              </td>
              <td>{entry.kind === "PASSWORD_RESET" ? "—" : audienceText(entry.audience, t)}</td>
              <td>{entry.recipientCount}</td>
              <td>
                <Badge tone={entry.status === "SENT" ? "success" : "danger"}>{t(`adminEmails.statuses.${entry.status}`)}</Badge>
                {entry.errorMessage && <p className="label">{entry.errorMessage}</p>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminEmailsPage() {
  const { t, pick } = useLanguage();
  const { data, error, reload } = useApi("/admin/emails");
  const { data: eventsData } = useApi("/admin/events");
  const { data: newsData } = useApi("/admin/announcements");
  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState(null);
  const [formError, setFormError] = useState(null);
  const [result, setResult] = useState("");
  const [sending, setSending] = useState(false);

  // Any change hides the preview: what the admin confirms is always what is sent.
  function change(values) {
    setForm({ ...form, ...values });
    setPreview(null);
    setResult("");
  }

  function handleChange(event) {
    change({ [event.target.name]: event.target.value });
  }

  // Fills the subject and the message from an announcement (both languages).
  function fillFromAnnouncement(event) {
    const announcement = newsData?.announcements.find((item) => String(item.id) === event.target.value);
    if (!announcement) return;
    const message = [announcement.bodyEn, announcement.bodyFr].filter(Boolean).join("\n\n---\n\n");
    change({ subject: pick(announcement.titleEn, announcement.titleFr), message });
  }

  function body() {
    return { ...form, eventId: form.audience === "EVENT" ? Number(form.eventId) || "" : undefined };
  }

  async function handlePreview(event) {
    event.preventDefault();
    setFormError(null);
    try {
      setPreview(await api("/admin/emails/preview", { method: "POST", body: body() }));
    } catch (apiError) {
      setFormError(apiError);
    }
  }

  async function handleSend() {
    if (!window.confirm(t("adminEmails.confirmSend", { n: preview.recipientCount }))) return;
    setSending(true);
    setFormError(null);
    try {
      const sent = await api("/admin/emails", { method: "POST", body: { ...body(), confirm: true } });
      setResult(t("adminEmails.sentResult", { n: sent.sent }));
      setForm(EMPTY_FORM);
      setPreview(null);
    } catch (apiError) {
      setFormError(apiError);
    } finally {
      setSending(false);
      reload();
    }
  }

  const fieldErrors = formError?.details ?? {};
  const events = (eventsData?.events ?? []).filter((item) => item.status === "PUBLISHED");

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <h1>{t("adminEmails.title")}</h1>
      <ErrorMessage error={error} />
      {data && <QuotaBox quota={data.quota} />}

      <div className="two-columns">
        <form className="card form" onSubmit={handlePreview} noValidate>
          <h2>{t("adminEmails.write")}</h2>
          <div aria-live="polite">{result && <p className="alert alert-success">{result}</p>}</div>
          <ErrorMessage error={formError} />
          {formError?.code === "EMAIL_PROVIDER_ERROR" && <p className="label">{formError.message}</p>}

          <FormField as="select" label={t("adminEmails.audience")} name="audience" value={form.audience} onChange={handleChange}>
            {["ALL_MEMBERS", "EVENT", "ADMINS"].map((audience) => (
              <option key={audience} value={audience}>
                {t(`adminEmails.audiences.${audience}`)}
              </option>
            ))}
          </FormField>
          {form.audience === "EVENT" && (
            <FormField as="select" label={t("adminEmails.event")} name="eventId" value={form.eventId} onChange={handleChange} error={fieldErrors.eventId}>
              <option value="">{t("adminEmails.chooseEvent")}</option>
              {events.map((item) => (
                <option key={item.id} value={item.id}>
                  {pick(item.titleEn, item.titleFr)}
                </option>
              ))}
            </FormField>
          )}
          {newsData?.announcements.length > 0 && (
            <FormField as="select" label={t("adminEmails.fromAnnouncement")} name="fromAnnouncement" value="" onChange={fillFromAnnouncement}>
              <option value="">{t("adminEmails.chooseAnnouncement")}</option>
              {newsData.announcements.map((item) => (
                <option key={item.id} value={item.id}>
                  {pick(item.titleEn, item.titleFr)}
                </option>
              ))}
            </FormField>
          )}
          <FormField label={t("adminEmails.subject")} name="subject" value={form.subject} onChange={handleChange} error={fieldErrors.subject} />
          <FormField as="textarea" rows={8} label={t("adminEmails.message")} name="message" value={form.message} onChange={handleChange} error={fieldErrors.message} hint={t("adminEmails.messageHint")} />
          <div>
            <button type="submit" className="button button-secondary">
              {t("adminEmails.preview")}
            </button>
          </div>
        </form>

        <section className="card stack" aria-live="polite">
          <h2>{t("adminEmails.previewTitle")}</h2>
          {!preview && <p className="label">{t("adminEmails.previewEmpty")}</p>}
          {preview && (
            <>
              <p>
                <strong>{t("adminEmails.recipients", { n: preview.recipientCount })}</strong>
              </p>
              <p>
                <strong>{t("adminEmails.subject")}:</strong> {preview.preview.subject}
              </p>
              <pre className="email-preview">{preview.preview.text}</pre>
              {preview.recipientCount === 0 && <p className="alert alert-error">{t("errors.NO_RECIPIENTS")}</p>}
              {preview.recipientCount > preview.quota.availableForGroup && (
                <p className="alert alert-error">
                  {t("adminEmails.overLimit", { n: preview.recipientCount, available: preview.quota.availableForGroup })}
                </p>
              )}
              <div>
                <button type="button" className="button" disabled={!preview.canSend || sending} onClick={handleSend}>
                  {sending ? t("common.loading") : t("adminEmails.send", { n: preview.recipientCount })}
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      <h2>{t("adminEmails.logTitle")}</h2>
      {data && <EmailLog log={data.log} />}
    </div>
  );
}
