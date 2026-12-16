import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

export function randomToken() {
  return randomBytes(32).toString("base64url");
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function unsubscribeSignature(userId) {
  return createHmac("sha256", env.sessionSecret).update(`unsubscribe:${userId}`).digest("base64url");
}

export function isValidUnsubscribeSignature(userId, signature) {
  if (typeof signature !== "string") return false;
  const expected = Buffer.from(unsubscribeSignature(userId));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
