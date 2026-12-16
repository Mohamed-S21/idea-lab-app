// Random tokens and signatures for the links we send by email.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

// 32 random bytes = 256 bits: impossible to guess. base64url is safe in a URL.
export function randomToken() {
  return randomBytes(32).toString("base64url");
}

// We store only this hash in the database, never the token itself.
export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

// Unsubscribe links: a signature of the user id with our secret.
// Nobody can make a valid link for another member without the secret,
// and we do not need to store anything.
export function unsubscribeSignature(userId) {
  return createHmac("sha256", env.sessionSecret).update(`unsubscribe:${userId}`).digest("base64url");
}

export function isValidUnsubscribeSignature(userId, signature) {
  if (typeof signature !== "string") return false;
  const expected = Buffer.from(unsubscribeSignature(userId));
  const given = Buffer.from(signature);
  // timingSafeEqual: the comparison takes the same time whatever the input,
  // so the answer time does not reveal how many characters were right.
  return expected.length === given.length && timingSafeEqual(expected, given);
}
