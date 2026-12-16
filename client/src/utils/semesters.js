export const SEMESTERS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "GRADUATE"];

export function semesterLabel(semester, t) {
  return semester === "GRADUATE" ? t("apply.semesters.GRADUATE") : semester;
}
