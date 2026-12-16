// The idea board: share a project idea and vote for the ones you like.
import { useState } from "react";
import { api } from "../../api/client.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { formatDate } from "../../utils/dates.js";
import { Badge } from "../../components/Badge.jsx";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

function IdeaCard({ idea, onChange }) {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [error, setError] = useState(null);

  async function send(path, method, body) {
    setError(null);
    try {
      await api(path, { method, body });
      await onChange();
    } catch (apiError) {
      setError(apiError);
    }
  }

  return (
    <li className="card idea-card">
      <div className="idea-votes">
        <strong>{idea.voteCount}</strong>
        <span className="label">{t("ideas.votes")}</span>
      </div>
      <div className="stack">
        <h3>
          {idea.title} {idea.isHidden && <Badge tone="danger">{t("ideas.hidden")}</Badge>}
        </h3>
        {idea.description && <p className="pre-line">{idea.description}</p>}
        <p className="label">{t("ideas.by", { name: idea.author, date: formatDate(idea.createdAt, language) })}</p>
        <ErrorMessage error={error} />
        <div className="button-row">
          {!idea.isMine && (
            <button type="button" className={idea.votedByMe ? "button button-small" : "button button-secondary button-small"} aria-pressed={idea.votedByMe} onClick={() => send(`/ideas/${idea.id}/vote`, idea.votedByMe ? "DELETE" : "POST")}>
              {idea.votedByMe ? t("ideas.voted") : t("ideas.vote")}
            </button>
          )}
          {(idea.isMine || user.role === "ADMIN") && (
            <button type="button" className="button button-danger button-small" onClick={() => window.confirm(t("ideas.confirmDelete")) && send(`/ideas/${idea.id}`, "DELETE")}>
              {t("common.delete")}
            </button>
          )}
          {user.role === "ADMIN" && (
            <button type="button" className="button button-secondary button-small" onClick={() => send(`/ideas/${idea.id}`, "PATCH", { isHidden: !idea.isHidden })}>
              {idea.isHidden ? t("ideas.show") : t("ideas.hide")}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

export function IdeasPage() {
  const { t } = useLanguage();
  const { data, error, reload } = useApi("/ideas");
  const [form, setForm] = useState({ title: "", description: "" });
  const [formError, setFormError] = useState(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    setSent(false);
    try {
      await api("/ideas", { method: "POST", body: form });
      setForm({ title: "", description: "" });
      setSent(true);
      await reload();
    } catch (apiError) {
      setFormError(apiError);
    }
  }

  const ideas = data?.ideas ?? [];
  return (
    <div className="container page">
      <h1>{t("ideas.title")}</h1>
      <p>{t("ideas.intro")}</p>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <h2>{t("ideas.share")}</h2>
        <div aria-live="polite">{sent && <p className="alert alert-success">{t("ideas.sent")}</p>}</div>
        <ErrorMessage error={formError} />
        <FormField label={t("ideas.ideaTitle")} name="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={formError?.details?.title} />
        <FormField as="textarea" rows={3} label={`${t("ideas.description")} (${t("common.optional")})`} name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={formError?.details?.description} />
        <div>
          <button type="submit" className="button">{t("ideas.publish")}</button>
        </div>
      </form>
      <h2>{t("ideas.listTitle", { n: ideas.length })}</h2>
      <ErrorMessage error={error} />
      {data && ideas.length === 0 && <p>{t("ideas.none")}</p>}
      <ul className="plain-list stack">
        {ideas.map((idea) => (
          <IdeaCard key={idea.id} idea={idea} onChange={reload} />
        ))}
      </ul>
    </div>
  );
}
