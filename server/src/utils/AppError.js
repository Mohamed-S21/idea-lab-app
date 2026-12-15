// An error we throw on purpose. The error handler turns it into the JSON shape
// { error: { code, message, details? } }. React translates "code" for the user.
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Shortcuts for the most common cases.
export const notFound = (what = "Resource") =>
  new AppError(404, "NOT_FOUND", `${what} not found.`);
