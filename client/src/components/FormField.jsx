// A labelled field (input, textarea or select) with its hint and its error message.
// The error is linked with aria-describedby, so screen readers read it.
//   <FormField label="Email" name="email" type="email" ... />
//   <FormField as="textarea" label="Motivation" name="motivation" ... />
//   <FormField as="select" label="Year" name="year" ...><option>...</option></FormField>
import { useId } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function FormField({ as = "input", label, name, error, hint, children, ...props }) {
  const { t } = useLanguage();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  const fieldProps = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [hintId, errorId].filter(Boolean).join(" ") || undefined,
    ...props,
  };

  let field;
  if (as === "textarea") field = <textarea rows={5} {...fieldProps} />;
  else if (as === "select") field = <select {...fieldProps}>{children}</select>;
  else field = <input {...fieldProps} />;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {field}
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
