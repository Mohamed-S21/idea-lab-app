// My team for an event: create one, join one with its code, or leave.
// The server checks every rule (registered, one team per event, team size).
import { useState } from "react";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { FormField } from "../FormField.jsx";
import { ErrorMessage } from "../ErrorMessage.jsx";

export function TeamBox({ event, onChange }) {
  const { t } = useLanguage();
  const { data, reload } = useApi(`/events/${event.id}/my-team`);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);

  async function send(path, method, body) {
    setError(null);
    try {
      await api(path, { method, body });
      setName("");
      setCode("");
      await reload();
      onChange?.();
    } catch (apiError) {
      setError(apiError);
    }
  }

  const team = data?.team;
  const fieldErrors = error?.details ?? {};

  return (
    <section className="card">
      <h2>{t("eventTools.teamTitle")}</h2>
      <div aria-live="polite">
        <ErrorMessage error={error} />
      </div>
      {team ? (
        <>
          <p>
            <strong>{team.name}</strong> · {t("eventTools.teamSize", { n: team.members.length, max: team.maxSize })}
          </p>
          <ul className="plain-list">
            {team.members.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
          <p>
            {t("eventTools.teamCode")} <strong className="team-code">{team.code}</strong>
          </p>
          <p className="field-hint">{t("eventTools.teamCodeHint")}</p>
          <button type="button" className="button button-secondary" onClick={() => window.confirm(t("eventTools.confirmLeave")) && send(`/events/${event.id}/my-team`, "DELETE")}>
            {t("eventTools.leaveTeam")}
          </button>
        </>
      ) : (
        <>
          <p>{t("eventTools.noTeam", { max: event.teamMaxSize })}</p>
          <form className="form" onSubmit={(e) => { e.preventDefault(); send(`/events/${event.id}/teams`, "POST", { name }); }} noValidate>
            <FormField label={t("eventTools.teamName")} name="name" value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors.name} />
            <div>
              <button type="submit" className="button">{t("eventTools.createTeam")}</button>
            </div>
          </form>
          <form className="form" onSubmit={(e) => { e.preventDefault(); send(`/events/${event.id}/teams/join`, "POST", { code }); }} noValidate>
            <FormField label={t("eventTools.joinCode")} name="code" value={code} onChange={(e) => setCode(e.target.value)} error={fieldErrors.code} autoComplete="off" />
            <div>
              <button type="submit" className="button button-secondary">{t("eventTools.joinTeam")}</button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
