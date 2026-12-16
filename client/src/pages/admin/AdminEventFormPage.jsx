// Create (/admin/events/new) or edit (/admin/events/:id) an event.
// When editing, the list of registered people is shown under the form.
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ImageUpload } from "../../components/ImageUpload.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { AdminEventTools } from "../../components/admin/AdminEventTools.jsx";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { fromLocalInputValue, toLocalInputValue } from "../../utils/dates.js";

const TYPES = ["WORKSHOP", "PITCH", "NETWORKING", "HACKATHON", "TALK", "MEETUP", "COMPETITION", "OTHER"];
const STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"];

const EMPTY_FORM = {
  titleEn: "", titleFr: "", type: "WORKSHOP", status: "DRAFT",
  descriptionEn: "", descriptionFr: "", agendaEn: "", agendaFr: "",
  place: "", startsAt: "", endsAt: "", capacity: "",
  teamsEnabled: false, teamMaxSize: 4, uploadDeadline: "",
};

// Server event -> form values (dates for datetime-local inputs, numbers as text).
function toForm(event) {
  return {
    ...EMPTY_FORM,
    ...Object.fromEntries(Object.keys(EMPTY_FORM).map((key) => [key, event[key] ?? ""])),
    startsAt: toLocalInputValue(event.startsAt),
    endsAt: toLocalInputValue(event.endsAt),
    capacity: event.capacity ?? "",
    teamsEnabled: event.teamsEnabled,
    teamMaxSize: event.teamMaxSize,
    uploadDeadline: toLocalInputValue(event.uploadDeadline),
  };
}

export function AdminEventFormPage() {
  const { id } = useParams();
  const isNew = id === undefined;
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [registrations, setRegistrations] = useState([]);
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (isNew) return;
    api(`/admin/events/${id}`)
      .then((data) => {
        setForm(toForm(data.event));
        setRegistrations(data.registrations);
        setImageUrl(data.event.imageUrl);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id, isNew]);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    setMessage("");
    const body = {
      ...form,
      startsAt: fromLocalInputValue(form.startsAt),
      endsAt: fromLocalInputValue(form.endsAt),
      capacity: form.capacity === "" ? "" : Number(form.capacity),
      teamMaxSize: form.teamMaxSize === "" ? "" : Number(form.teamMaxSize),
      uploadDeadline: fromLocalInputValue(form.uploadDeadline),
    };
    try {
      if (isNew) {
        const data = await api("/admin/events", { method: "POST", body });
        navigate(`/admin/events/${data.event.id}`, { replace: true });
        return;
      }
      const data = await api(`/admin/events/${id}`, { method: "PUT", body });
      setForm(toForm(data.event));
      const details = await api(`/admin/events/${id}`);
      setRegistrations(details.registrations);
      setMessage(
        data.promotedCount > 0
          ? `${t("common.saved")} ${t("admin.eventForm.promoted", { n: data.promotedCount })}`
          : t("common.saved"),
      );
    } catch (apiError) {
      setError(apiError);
    } finally {
      setSending(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(t("admin.eventForm.confirmDelete"))) return;
    try {
      await api(`/admin/events/${id}`, { method: "DELETE" });
      navigate("/admin/events");
    } catch (apiError) {
      setError(apiError);
    }
  }

  if (loading) return <p className="container page">{t("common.loading")}</p>;

  const fieldErrors = error?.details ?? {};
  const field = (name, props = {}) => ({
    name,
    label: t(`admin.eventForm.${name}`),
    value: form[name],
    onChange: handleChange,
    error: fieldErrors[name],
    ...props,
  });

  return (
    <div className="container page">
      <p>
        <Link to="/admin/events">← {t("admin.events")}</Link>
      </p>
      <h1>{isNew ? t("admin.newEvent") : t("admin.editEvent")}</h1>

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div aria-live="polite">{message && <p className="alert alert-success">{message}</p>}</div>
        <ErrorMessage error={error} />

        <p className="field-hint">{t("admin.eventForm.titleHint")}</p>
        <div className="form-row">
          <FormField {...field("titleEn")} />
          <FormField {...field("titleFr")} />
        </div>
        <div className="form-row">
          <FormField as="select" {...field("type")}>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`events.types.${type}`)}
              </option>
            ))}
          </FormField>
          <FormField as="select" {...field("status", { hint: t("admin.eventForm.statusHint") })}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`events.statuses.${status}`)}
              </option>
            ))}
          </FormField>
        </div>
        <div className="form-row">
          <FormField type="datetime-local" {...field("startsAt", { hint: t("admin.eventForm.dateHint") })} />
          <FormField type="datetime-local" {...field("endsAt")} />
        </div>
        <div className="form-row">
          <FormField {...field("place")} />
          <FormField
            type="number"
            min="1"
            {...field("capacity", { hint: t("admin.eventForm.capacityHint") })}
          />
        </div>
        <div className="form-row">
          <FormField as="textarea" {...field("descriptionEn")} />
          <FormField as="textarea" {...field("descriptionFr")} />
        </div>
        <div className="form-row">
          <FormField as="textarea" {...field("agendaEn")} />
          <FormField as="textarea" {...field("agendaFr")} />
        </div>

        <fieldset>
          <legend>{t("eventTools.settingsTitle")}</legend>
          <div className="form-row">
            <div className="field">
              <label className="checkbox">
                <input type="checkbox" name="teamsEnabled" checked={form.teamsEnabled} onChange={handleChange} />
                {t("eventTools.teamsEnabled")}
              </label>
            </div>
            <FormField type="number" min="2" max="20" {...field("teamMaxSize", { label: t("eventTools.teamMaxSize") })} />
          </div>
          <FormField type="datetime-local" {...field("uploadDeadline", { label: t("eventTools.uploadDeadline"), hint: t("eventTools.uploadDeadlineHint") })} />
        </fieldset>

        <div className="button-row">
          <button type="submit" className="button" disabled={sending}>
            {isNew ? t("admin.eventForm.create") : t("common.save")}
          </button>
          {!isNew && form.status === "DRAFT" && registrations.length === 0 && (
            <button type="button" className="button button-danger" onClick={handleDelete}>
              {t("admin.eventForm.deleteDraft")}
            </button>
          )}
        </div>
      </form>

      {/* The picture is saved at once (its own request), after the event exists. */}
      {!isNew && (
        <section className="card section">
          <ImageUpload
            label={t("images.eventPicture")}
            imageUrl={imageUrl}
            uploadPath={`/admin/events/${id}/image`}
            deletePath={`/admin/events/${id}/image`}
            onDone={(data) => setImageUrl(data.event.imageUrl)}
          />
        </section>
      )}

      {!isNew && <AdminEventTools eventId={id} />}

      {!isNew && (
        <section className="section">
          <h2>
            {t("admin.registrationsTitle")} ({registrations.length})
          </h2>
          {registrations.length === 0 ? (
            <p>{t("admin.noRegistrations")}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("admin.table.name")}</th>
                    <th scope="col">{t("admin.table.code")}</th>
                    <th scope="col">{t("admin.table.email")}</th>
                    <th scope="col">{t("admin.table.registration")}</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((registration) => (
                    <tr key={registration.id}>
                      <td>
                        {registration.user.firstName} {registration.user.lastName}
                      </td>
                      <td>{registration.user.memberCode}</td>
                      <td>{registration.user.email}</td>
                      <td>
                        <Badge tone={STATUS_TONES[registration.status]}>
                          {t(`events.myStatuses.${registration.status}`)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
