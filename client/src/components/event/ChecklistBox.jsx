// "What to prepare" for an event: the member ticks what is done.
// Each click is saved at once (PUT /api/events/:id/checklist/:itemId).
import { useState } from "react";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { ErrorMessage } from "../ErrorMessage.jsx";

export function ChecklistBox({ eventId }) {
  const { t, pick } = useLanguage();
  const { data, reload } = useApi(`/events/${eventId}/checklist`);
  const [error, setError] = useState(null);
  const items = data?.items ?? [];
  if (items.length === 0) return null;

  async function toggle(item) {
    setError(null);
    try {
      await api(`/events/${eventId}/checklist/${item.id}`, { method: "PUT", body: { done: !item.done } });
      await reload();
    } catch (apiError) {
      setError(apiError);
    }
  }

  const done = items.filter((item) => item.done).length;
  return (
    <section className="card">
      <h2>{t("eventTools.checklistTitle")}</h2>
      <p className="label">{t("eventTools.checklistProgress", { done, total: items.length })}</p>
      <ErrorMessage error={error} />
      <ul className="plain-list">
        {items.map((item) => (
          <li key={item.id}>
            <label className="checkbox">
              <input type="checkbox" checked={item.done} onChange={() => toggle(item)} />
              {pick(item.labelEn, item.labelFr)}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
