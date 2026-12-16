// Password hashing, shared by the account routes.
import bcrypt from "bcryptjs";

// Cost 12 = about 0.2 s per hash: fast for one login, slow for a password-guessing robot.
const BCRYPT_COST = 12;

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function checkPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// Used when the email does not exist, so a wrong email and a wrong password
// take the same time (an attacker cannot learn which emails have an account).
export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);
