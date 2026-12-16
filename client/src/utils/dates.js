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

export function toLocalInputValue(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalInputValue(value) {
  return value ? new Date(value).toISOString() : "";
}
