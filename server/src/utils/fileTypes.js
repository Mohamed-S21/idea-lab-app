// Finds the REAL type of an uploaded file from its first bytes ("magic numbers").
// We never trust the file name or the type sent by the browser: anyone can
// rename virus.exe to photo.jpg.

function startsWith(buffer, bytes, offset = 0) {
  return bytes.every((byte, index) => buffer[offset + index] === byte);
}

const ascii = (text) => [...text].map((char) => char.charCodeAt(0));

// Returns "image/jpeg", "image/png", "image/webp", or null.
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // WebP: "RIFF", 4 bytes of size, then "WEBP".
  if (startsWith(buffer, ascii("RIFF")) && startsWith(buffer, ascii("WEBP"), 8)) return "image/webp";
  return null;
}

// Returns "application/pdf", the DOCX or the PPTX type, or null.
// DOCX and PPTX files are ZIP archives: we look for the file that only
// a Word document (word/document.xml) or a PowerPoint (ppt/presentation.xml) contains.
export function detectDocumentType(buffer) {
  if (!buffer || buffer.length < 8) return null;
  if (startsWith(buffer, ascii("%PDF-"))) return "application/pdf";
  if (startsWith(buffer, [0x50, 0x4b, 0x03, 0x04])) {
    if (buffer.includes("word/document.xml")) return DOCX;
    if (buffer.includes("ppt/presentation.xml")) return PPTX;
  }
  return null;
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

export const DOCUMENT_EXTENSIONS = { "application/pdf": "pdf", [DOCX]: "docx", [PPTX]: "pptx" };

export const IMAGE_EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
