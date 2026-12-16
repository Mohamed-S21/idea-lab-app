import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { detectDocumentType, detectImageType, DOCUMENT_EXTENSIONS, IMAGE_EXTENSIONS } from "../utils/fileTypes.js";

export const BUCKETS = { images: "public-images", docs: "private-docs" };

const supabase =
  env.supabaseUrl && env.supabaseSecretKey
    ? createClient(env.supabaseUrl, env.supabaseSecretKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

export function storageClient() {
  if (!supabase) {
    throw new AppError(503, "STORAGE_NOT_CONFIGURED", "File storage is not configured (SUPABASE_URL, SUPABASE_SECRET_KEY).");
  }
  return supabase.storage;
}

export function publicImageUrl(path) {
  if (!path || !env.supabaseUrl) return "";
  return `${env.supabaseUrl}/storage/v1/object/public/${BUCKETS.images}/${path}`;
}

export async function uploadImage(file, folder) {
  const type = detectImageType(file?.buffer);
  if (!type) {
    throw new AppError(400, "INVALID_FILE_TYPE", "Only JPG, PNG or WebP pictures are accepted.");
  }
  const path = `${folder}/${randomUUID()}.${IMAGE_EXTENSIONS[type]}`;
  const { error } = await storageClient()
    .from(BUCKETS.images)
    .upload(path, file.buffer, { contentType: type, upsert: false, cacheControl: "86400" });
  if (error) {
    console.error("Storage upload failed:", error.message);
    throw new AppError(502, "STORAGE_ERROR", "The file could not be stored. Try again.");
  }
  return path;
}

export async function deleteImage(path) {
  if (!path || !supabase) return;
  const { error } = await supabase.storage.from(BUCKETS.images).remove([path]);
  if (error) console.error("Storage delete failed:", path, error.message);
}

export async function replaceImage(file, folder, oldPath, save) {
  const newPath = await uploadImage(file, folder);
  let result;
  try {
    result = await save(newPath);
  } catch (error) {
    await deleteImage(newPath);
    throw error;
  }
  await deleteImage(oldPath);
  return result;
}

export async function uploadDocument(file, folder) {
  const mimeType = detectDocumentType(file?.buffer);
  if (!mimeType) {
    throw new AppError(400, "INVALID_FILE_TYPE", "Only PDF, DOCX or PPTX documents are accepted.");
  }
  const extension = DOCUMENT_EXTENSIONS[mimeType];
  const path = `${folder}/${randomUUID()}.${extension}`;
  const { error } = await storageClient().from(BUCKETS.docs).upload(path, file.buffer, { contentType: mimeType, upsert: false });
  if (error) {
    console.error("Storage upload failed:", error.message);
    throw new AppError(502, "STORAGE_ERROR", "The file could not be stored. Try again.");
  }
  return { path, mimeType, extension };
}

export async function deleteDocument(path) {
  if (!path || !supabase) return;
  const { error } = await supabase.storage.from(BUCKETS.docs).remove([path]);
  if (error) console.error("Storage delete failed:", path, error.message);
}

export async function signedDocumentUrl(path, fileName) {
  const { data, error } = await storageClient()
    .from(BUCKETS.docs)
    .createSignedUrl(path, 60, { download: fileName });
  if (error) {
    console.error("Signed URL failed:", error.message);
    throw new AppError(502, "STORAGE_ERROR", "The download link could not be created.");
  }
  return data.signedUrl;
}
