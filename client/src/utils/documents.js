// Helpers for the private documents.
import { api } from "../api/client.js";

// Asks the server for a link valid 60 seconds (it checks who we are first),
// then opens it: the browser downloads the file.
export async function downloadDocument(id) {
  const { url } = await api(`/documents/${id}/link`);
  window.location.assign(url);
}

export function formatSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
