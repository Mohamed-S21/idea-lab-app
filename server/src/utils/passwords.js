import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function checkPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);
