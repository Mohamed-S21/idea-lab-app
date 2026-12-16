import { api } from "../api/client.js";

export async function downloadDocument(id) {
  const { url } = await api(`/documents/${id}/link`);
  window.location.assign(url);
}

export function formatSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
