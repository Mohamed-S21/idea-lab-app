// A labelled input with its hint and its error message.
// The error is linked with aria-describedby, so screen readers read it.
import { useId } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function FormField({ label, name, error, hint, ...inputProps }) {
  const { t } = useLanguage();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        {...inputProps}
      />
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error">
          {t(`fieldErrors.${error}`)}
        </p>
      )}
    </div>
  );
}
