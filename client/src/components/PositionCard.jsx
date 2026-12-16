// One club role: title, description, holder (or vacant).
// With canApply, an OPEN role also shows the application form (or my status).
// The server refuses applications for a closed role anyway.
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { Badge, STATUS_TONES } from "./Badge.jsx";
import { FormField } from "./FormField.jsx";
import { ErrorMessage } from "./ErrorMessage.jsx";

function ApplyForm({ position, onSent }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ motivation: "", skills: "", agree: false });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await api(`/positions/${position.id}/applications`, { method: "POST", body: form });
      onSent();
    } catch (apiError) {
      setError(apiError);
      setSending(false);
    }
  }

  const fieldErrors = error?.details ?? {};
  const agreeId = `agree-${position.id}`;

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <ErrorMessage error={error} />
      <FormField as="textarea" label={t("positions.motivation")} name="motivation" value={form.motivation} onChange={handleChange} error={fieldErrors.motivation} />
      <FormField as="textarea" rows={3} label={`${t("positions.skills")} (${t("common.optional")})`} name="skills" value={form.skills} onChange={handleChange} error={fieldErrors.skills} />
      <div className="field">
        <label className="checkbox">
          <input type="checkbox" name="agree" checked={form.agree} onChange={handleChange} aria-describedby={fieldErrors.agree ? agreeId : undefined} />
          {t("positions.agree")}
        </label>
        {fieldErrors.agree && (
          <p id={agreeId} className="field-error">
            {t(`fieldErrors.${fieldErrors.agree}`)}
          </p>
        )}
      </div>
      <div>
        <button type="submit" className="button" disabled={sending}>
          {sending ? t("common.loading") : t("positions.send")}
        </button>
      </div>
    </form>
  );
}

export function PositionCard({ position, canApply = false, onChange }) {
  const { user } = useAuth();
  const { t, pick } = useLanguage();
  const location = useLocation();
  const [showForm, setShowForm] = useState(false);
  const [sent, setSent] = useState(false);

  const description = pick(position.descriptionEn, position.descriptionFr);

  let applyPart = null;
  if (canApply && position.isOpen) {
    if (!user) {
      applyPart = (
        <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="button button-secondary">
          {t("positions.loginToApply")}
        </Link>
      );
    } else if (position.isMyRole) {
      applyPart = <p>{t("positions.yourRole")}</p>;
    } else if (position.myStatus) {
      applyPart = (
        <Badge tone={STATUS_TONES[position.myStatus]}>{t(`positions.statuses.${position.myStatus}`)}</Badge>
      );
    } else if (sent) {
      applyPart = <p className="alert alert-success">{t("positions.sent")}</p>;
    } else if (showForm) {
      applyPart = (
        <ApplyForm
          position={position}
          onSent={() => {
            setSent(true);
            setShowForm(false);
            onChange?.();
          }}
        />
      );
    } else {
      applyPart = (
        <button type="button" className="button" onClick={() => setShowForm(true)}>
          {t("positions.apply")}
        </button>
      );
    }
  }

  return (
    <article className="card role-card">
      <h3>{pick(position.titleEn, position.titleFr)}</h3>
      {position.isOpen && (
        <div className="tags">
          <span className="tag">{t("positions.open")}</span>
        </div>
      )}
      {position.photoUrl && position.holder && (
        <img className="president-photo" src={position.photoUrl} alt="" width="480" height="600" />
      )}
      <p className={position.holder ? "" : "open-role"}>{position.holder ? position.holder.name : t("positions.vacant")}</p>
      {description && <p className="details">{description}</p>}
      {applyPart && <div aria-live="polite">{applyPart}</div>}
    </article>
  );
}
