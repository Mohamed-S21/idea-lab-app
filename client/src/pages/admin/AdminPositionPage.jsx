// Admin: create (/admin/positions/new) or edit (/admin/positions/:id) a club role,
// and decide on its applications. Accepting gives the role to the member.
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ImageUpload } from "../../components/ImageUpload.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { Badge, STATUS_TONES } from "../../components/Badge.jsx";
import { formatDate } from "../../utils/dates.js";
import { semesterLabel } from "../../utils/semesters.js";

const EMPTY_FORM = { titleEn: "", titleFr: "", descriptionEn: "", descriptionFr: "", isOpen: false, sortOrder: 0 };

function ApplicationCard({ application, onDecide }) {
  const { language, t } = useLanguage();
  const { user } = application;
  return (
    <article className="card">
      <div className="page-head">
        <h3>
          {user.firstName} {user.lastName} <span className="label">({user.memberCode})</span>
        </h3>
        <Badge tone={STATUS_TONES[application.status]}>{t(`admin.positions.statuses.${application.status}`)}</Badge>
      </div>
      <p className="label">
        {user.email} · {t("admin.positions.receivedOn", { date: formatDate(application.createdAt, language) })}
      </p>
      <dl className="facts">
        <dt>{t("apply.program")}</dt>
        <dd>{user.program ? t(`apply.programs.${user.program}`) : "—"}</dd>
        <dt>{t("apply.semester")}</dt>
        <dd>{user.semester ? semesterLabel(user.semester, t) : "—"}</dd>
        <dt>{t("apply.interest")}</dt>
        <dd>{user.interest ? t(`apply.interests.${user.interest}`) : "—"}</dd>
        <dt>{t("positions.motivation")}</dt>
        <dd className="pre-line">{application.motivation}</dd>
        {application.skills && (
          <>
            <dt>{t("positions.skills")}</dt>
            <dd className="pre-line">{application.skills}</dd>
          </>
        )}
      </dl>
      <div className="button-row">
        {application.status !== "ACCEPTED" && (
          <button type="button" className="button" onClick={() => onDecide(application.id, "ACCEPTED")}>
            {t("admin.positions.accept")}
          </button>
        )}
        {application.status !== "REJECTED" && (
          <button type="button" className="button button-danger" onClick={() => onDecide(application.id, "REJECTED")}>
            {t("admin.positions.reject")}
          </button>
        )}
      </div>
    </article>
  );
}

export function AdminPositionPage() {
  const { id } = useParams();
  const isNew = id === undefined;
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [holder, setHolder] = useState(null);
  const [photo, setPhoto] = useState({ url: "", uploaded: false });
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  function load() {
    return api(`/admin/positions/${id}`).then((data) => {
      const { position } = data;
      setForm({
        titleEn: position.titleEn,
        titleFr: position.titleFr,
        descriptionEn: position.descriptionEn,
        descriptionFr: position.descriptionFr,
        isOpen: position.isOpen,
        sortOrder: position.sortOrder,
      });
      setHolder(position.holder);
      setPhoto({ url: position.photoUrl, uploaded: position.hasUploadedPhoto });
      setApplications(data.applications);
    });
  }

  useEffect(() => {
    if (isNew) return;
    load()
      .catch(setError)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  async function save(extra = {}) {
    setError(null);
    setMessage("");
    const body = { ...form, sortOrder: form.sortOrder === "" ? "" : Number(form.sortOrder), ...extra };
    try {
      if (isNew) {
        const data = await api("/admin/positions", { method: "POST", body });
        navigate(`/admin/positions/${data.position.id}`, { replace: true });
        return;
      }
      await api(`/admin/positions/${id}`, { method: "PUT", body });
      await load();
      setMessage(t("common.saved"));
    } catch (apiError) {
      setError(apiError);
    }
  }

  async function decide(applicationId, status) {
    setError(null);
    try {
      await api(`/admin/applications/${applicationId}`, { method: "PATCH", body: { status } });
      await load();
    } catch (apiError) {
      setError(apiError);
    }
  }

  async function handleDelete() {
    if (!window.confirm(t("admin.positions.confirmDelete"))) return;
    try {
      await api(`/admin/positions/${id}`, { method: "DELETE" });
      navigate("/admin/positions");
    } catch (apiError) {
      setError(apiError);
    }
  }

  if (loading) return <p className="container page">{t("common.loading")}</p>;

  const fieldErrors = error?.details ?? {};
  const field = (name) => ({
    name,
    label: t(`admin.positions.${name}`),
    value: form[name],
    onChange: handleChange,
    error: fieldErrors[name],
  });

  return (
    <div className="container page">
      <p>
        <Link to="/admin/positions">← {t("admin.positions.title")}</Link>
      </p>
      <h1>{isNew ? t("admin.positions.new") : t("admin.positions.edit")}</h1>

      <form
        className="card form"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        noValidate
      >
        <div aria-live="polite">{message && <p className="alert alert-success">{message}</p>}</div>
        <ErrorMessage error={error} />
        <p className="field-hint">{t("admin.eventForm.titleHint")}</p>
        <div className="form-row">
          <FormField {...field("titleEn")} />
          <FormField {...field("titleFr")} />
        </div>
        <div className="form-row">
          <FormField as="textarea" rows={3} {...field("descriptionEn")} />
          <FormField as="textarea" rows={3} {...field("descriptionFr")} />
        </div>
        <div className="form-row">
          <FormField type="number" min="0" {...field("sortOrder")} />
          <div className="field">
            <label className="checkbox">
              <input type="checkbox" name="isOpen" checked={form.isOpen} onChange={handleChange} />
              {t("admin.positions.isOpen")}
            </label>
            <p className="field-hint">{t("admin.positions.isOpenHint")}</p>
          </div>
        </div>

        {!isNew && (
          <p>
            <strong>{t("admin.positions.holder")}:</strong> {holder ? holder.name : t("positions.vacant")}{" "}
            {holder && (
              <button type="button" className="button button-secondary" onClick={() => save({ removeHolder: true })}>
                {t("admin.positions.removeHolder")}
              </button>
            )}
          </p>
        )}

        <div className="button-row">
          <button type="submit" className="button">
            {isNew ? t("admin.positions.create") : t("common.save")}
          </button>
          {!isNew && !holder && applications.length === 0 && (
            <button type="button" className="button button-danger" onClick={handleDelete}>
              {t("admin.positions.delete")}
            </button>
          )}
        </div>
      </form>

      {!isNew && (
        <section className="card section">
          <ImageUpload
            label={t("images.rolePhoto")}
            imageUrl={photo.url}
            uploadPath={`/admin/positions/${id}/photo`}
            deletePath={photo.uploaded ? `/admin/positions/${id}/photo` : undefined}
            onDone={(data) => setPhoto({ url: data.position.photoUrl, uploaded: data.position.hasUploadedPhoto })}
          />
          <p className="field-hint">{t("images.rolePhotoHint")}</p>
        </section>
      )}

      {!isNew && (
        <section className="section">
          <h2>
            {t("admin.positions.applicationsTitle")} ({applications.length})
          </h2>
          {applications.length === 0 && <p>{t("admin.positions.noApplications")}</p>}
          <div className="stack">
            {applications.map((application) => (
              <ApplicationCard key={application.id} application={application} onDecide={decide} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
