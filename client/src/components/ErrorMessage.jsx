// Shows an API error in the current language, using its code.
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function ErrorMessage({ error }) {
  const { t } = useLanguage();
  if (!error) return null;

  const key = `errors.${error.code}`;
  const translated = t(key);
  // Unknown code: fall back to the server's English message.
  const text = translated === key ? error.message : translated;

  return (
    <p className="alert alert-error" role="alert">
      {text}
    </p>
  );
}
