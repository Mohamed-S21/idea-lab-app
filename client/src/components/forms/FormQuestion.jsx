// One question of a form, shown with the right input for its type.
import { useId } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { FormField } from "../FormField.jsx";

export function FormQuestion({ field, value, onChange, error }) {
  const { t, pick } = useLanguage();
  const id = useId();
  const label = `${pick(field.labelEn, field.labelFr)}${field.required ? " *" : ""}`;

  if (field.type === "TEXT") return <FormField label={label} name={field.id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} error={error} />;
  if (field.type === "LONG_TEXT") return <FormField as="textarea" label={label} name={field.id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} error={error} />;

  // CHOICE and RATING: radio buttons grouped under the question.
  const options = field.type === "RATING" ? [1, 2, 3, 4, 5] : field.options;
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option} className="choice">
          <input type="radio" name={field.id} checked={value === option} onChange={() => onChange(option)} /> {option}
          {field.type === "RATING" && option === 1 && ` (${t("forms.ratingLow")})`}
          {field.type === "RATING" && option === 5 && ` (${t("forms.ratingHigh")})`}
        </label>
      ))}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {t(`fieldErrors.${error}`)}
        </p>
      )}
    </fieldset>
  );
}
