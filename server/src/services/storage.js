// Files in Supabase Storage. Only the server talks to Supabase, with the secret key:
// React sends the file to our API, and we check it before storing it.
// Buckets: public-images (pictures, anyone can see them) and private-docs
// (documents, only through short signed links after a permission check, phase 6).
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { detectImageType, IMAGE_EXTENSIONS } from "../utils/fileTypes.js";

export const BUCKETS = { images: "public-images", docs: "private-docs" };

// No browser here: no session to keep or refresh.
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

// The public address of a picture. Built from the path, no network call.
export function publicImageUrl(path) {
  if (!path || !env.supabaseUrl) return "";
  return `${env.supabaseUrl}/storage/v1/object/public/${BUCKETS.images}/${path}`;
}

// Checks that the file is really a JPG, PNG or WebP picture, then stores it
// under a random name (folder/uuid.jpg). Returns its path in the bucket.
export async function uploadImage(file, folder) {
  const type = detectImageType(file?.buffer);
  if (!type) {
    throw new AppError(400, "INVALID_FILE_TYPE", "Only JPG, PNG or WebP pictures are accepted.");
  }
  const path = `${folder}/${randomUUID()}.${IMAGE_EXTENSIONS[type]}`;
  const { error } = await storageClient()
    .from(BUCKETS.images)
    // A new name for every upload, so the file never changes: browsers and the
    // Supabase CDN may keep it one day (a deleted picture can stay visible that long).
    .upload(path, file.buffer, { contentType: type, upsert: false, cacheControl: "86400" });
  if (error) {
    console.error("Storage upload failed:", error.message);
    throw new AppError(502, "STORAGE_ERROR", "The file could not be stored. Try again.");
  }
  return path;
}

// Deletes a picture. A failure is only logged: the page must not break
// because an old file could not be removed.
export async function deleteImage(path) {
  if (!path || !supabase) return;
  const { error } = await supabase.storage.from(BUCKETS.images).remove([path]);
  if (error) console.error("Storage delete failed:", path, error.message);
}

// Uploads a new picture, saves its path with "save(path)", then deletes the old one.
// If saving fails, the new file is deleted, so no file is left without a row.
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
