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

export const IMAGE_EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
