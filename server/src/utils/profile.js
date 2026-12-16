// The choices of the member profile (same as the join form of my midterm,
// with the four majors of DAUST). The server only accepts these codes.
import { createValidator } from "./validation.js";

export const PROGRAMS = ["COMPUTER_SCIENCE", "MECHANICAL_ENGINEERING", "ELECTRICAL_ENGINEERING", "PETROLEUM_GEOLOGY"];
// S1 to S9, or GRADUATE for students who already finished.
export const SEMESTERS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "GRADUATE"];
export const INTERESTS = ["ENTREPRENEURSHIP", "TECH", "DESIGN", "COMMUNICATION"];

// Reads the profile form. Every field is optional ("" = not given).
export function readProfileInput(body) {
  const check = createValidator(body);
  const data = {
    program: check.oneOf("program", PROGRAMS, { required: false }) ?? "",
    semester: check.oneOf("semester", SEMESTERS, { required: false }) ?? "",
    interest: check.oneOf("interest", INTERESTS, { required: false }) ?? "",
  };
  if (body?.showOnSite !== undefined) data.showOnSite = check.boolean("showOnSite");
  check.done();
  return data;
}
