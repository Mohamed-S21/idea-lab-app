// Receives ONE file from a form (multipart/form-data) with multer.
// The file stays in memory (req.file.buffer): we check it, then send it to Supabase.
// Nothing is written on the server disk (Render's disk is temporary anyway).
import multer from "multer";
import { AppError } from "../utils/AppError.js";

const MB = 1024 * 1024;

function singleFile(field, maxMb) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * MB, files: 1, fields: 20, fieldSize: 10_000 },
  }).single(field);

  // Turns multer's errors into our error shape.
  return (req, res, next) =>
    upload(req, res, (error) => {
      if (!error) return next();
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError(413, "FILE_TOO_LARGE", `The file is larger than ${maxMb} MB.`, { maxMb }));
      }
      if (error instanceof multer.MulterError) {
        return next(new AppError(400, "INVALID_UPLOAD", "The upload is not valid."));
      }
      next(error);
    });
}

// Pictures: 5 MB at most. Documents (PDF, DOCX, PPTX): 10 MB at most.
export const imageUpload = singleFile("file", 5);
export const documentUpload = singleFile("file", 10);

export function requireFile(req) {
  if (!req.file) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", { file: "REQUIRED" });
  }
}
