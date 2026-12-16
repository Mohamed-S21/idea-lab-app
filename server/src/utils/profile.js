import { createValidator } from "./validation.js";

export const PROGRAMS = ["COMPUTER_SCIENCE", "MECHANICAL_ENGINEERING", "ELECTRICAL_ENGINEERING", "PETROLEUM_GEOLOGY"];
export const SEMESTERS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "GRADUATE"];
export const INTERESTS = ["ENTREPRENEURSHIP", "TECH", "DESIGN", "COMMUNICATION"];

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
