// Date helpers. Dates travel as ISO strings (UTC) between React and the server.
// The browser shows them in its own time zone (Dakar for our members).

const LOCALES = { en: "en-GB", fr: "fr-FR" };

export function formatDateTime(iso, language) {
  return new Intl.DateTimeFormat(LOCALES[language], {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function formatDate(iso, language) {
  return new Intl.DateTimeFormat(LOCALES[language], { dateStyle: "medium" }).format(new Date(iso));
}

export function formatTime(iso, language) {
  return new Intl.DateTimeFormat(LOCALES[language], { timeStyle: "short" }).format(new Date(iso));
}

// <input type="datetime-local"> wants "2027-03-10T15:00" in LOCAL time.
export function toLocalInputValue(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// And back: the local value becomes an ISO string for the server ("" = no date).
export function fromLocalInputValue(value) {
  return value ? new Date(value).toISOString() : "";
}
