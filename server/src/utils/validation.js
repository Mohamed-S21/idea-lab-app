// Small input checker. We never trust what the browser sends.
// Usage:
//   const check = createValidator(req.body);
//   const email = check.email("email");
//   check.done(); // throws a 400 VALIDATION_ERROR if a field was wrong
import { AppError } from "./AppError.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createValidator(source) {
  const input = source && typeof source === "object" ? source : {};
  const errors = {};

  // Every rule returns the clean value, or undefined after recording an error code.
  // The codes (REQUIRED, TOO_SHORT...) are translated by React.
  function string(field, { required = true, min = 0, max = 500 } = {}) {
    const raw = input[field];
    if (raw === undefined || raw === null || raw === "") {
      if (required) errors[field] = "REQUIRED";
      return required ? undefined : "";
    }
    if (typeof raw !== "string") {
      errors[field] = "INVALID";
      return undefined;
    }
    const value = raw.trim();
    if (required && value === "") errors[field] = "REQUIRED";
    else if (value.length < min) errors[field] = "TOO_SHORT";
    else if (value.length > max) errors[field] = "TOO_LONG";
    return value;
  }

  function email(field) {
    const value = string(field, { max: 254 });
    if (value && !EMAIL_PATTERN.test(value)) errors[field] = "INVALID_EMAIL";
    return value?.toLowerCase();
  }

  // bcrypt only reads the first 72 bytes, so we refuse longer passwords.
  function password(field) {
    const value = input[field];
    if (typeof value !== "string" || value === "") {
      errors[field] = "REQUIRED";
      return undefined;
    }
    if (value.length < 8) errors[field] = "PASSWORD_TOO_SHORT";
    else if (Buffer.byteLength(value) > 72) errors[field] = "TOO_LONG";
    return value;
  }

  function oneOf(field, allowed, { required = true } = {}) {
    const value = input[field];
    if (value === undefined || value === null || value === "") {
      if (required) errors[field] = "REQUIRED";
      return undefined;
    }
    if (!allowed.includes(value)) {
      errors[field] = "INVALID";
      return undefined;
    }
    return value;
  }

  function integer(field, { required = true, min = 0, max = 1_000_000 } = {}) {
    const raw = input[field];
    if (raw === undefined || raw === null || raw === "") {
      if (required) errors[field] = "REQUIRED";
      return null;
    }
    const value = Number(raw);
    if (!Number.isInteger(value) || value < min || value > max) {
      errors[field] = "INVALID";
      return null;
    }
    return value;
  }

  function boolean(field) {
    const value = input[field];
    if (value === undefined) return false;
    if (typeof value !== "boolean") {
      errors[field] = "INVALID";
      return false;
    }
    return value;
  }

  // An empty date is allowed when required is false (returns null).
  function date(field, { required = false } = {}) {
    const raw = input[field];
    if (raw === undefined || raw === null || raw === "") {
      if (required) errors[field] = "REQUIRED";
      return null;
    }
    const value = new Date(raw);
    if (typeof raw !== "string" || Number.isNaN(value.getTime())) {
      errors[field] = "INVALID_DATE";
      return null;
    }
    return value;
  }

  function addError(field, code) {
    errors[field] = code;
  }

  function done() {
    if (Object.keys(errors).length > 0) {
      throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", errors);
    }
  }

  return { string, email, password, oneOf, integer, boolean, date, addError, done };
}

// Reads a numeric id from the URL (/events/12). Anything else is a 404.
export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(404, "NOT_FOUND", "Resource not found.");
  }
  return id;
}
