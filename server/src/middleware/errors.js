import { AppError } from "../utils/AppError.js";

export function apiNotFound(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "This API route does not exist."));
}

export function errorHandler(error, req, res, next) {
  let appError = error;

  if (!(error instanceof AppError)) {
    if (error.type === "entity.parse.failed") {
      appError = new AppError(400, "INVALID_JSON", "The request body is not valid JSON.");
    } else if (error.type === "entity.too.large") {
      appError = new AppError(413, "TOO_LARGE", "The request is too large.");
    } else if (error.code === "P2002") {
      appError = new AppError(409, "ALREADY_EXISTS", "This already exists.");
    } else {
      console.error(error);
      appError = new AppError(500, "SERVER_ERROR", "Something went wrong on the server.");
    }
  }

  const body = { code: appError.code, message: appError.message };
  if (appError.details) body.details = appError.details;
  res.status(appError.status).json({ error: body });
}
