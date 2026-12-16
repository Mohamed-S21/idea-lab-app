// Semesters of study: S1 to S9, or GRADUATE (students who already finished).
export const SEMESTERS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "GRADUATE"];

// "S3" stays "S3" in both languages; GRADUATE is translated.
export function semesterLabel(semester, t) {
  return semester === "GRADUATE" ? t("apply.semesters.GRADUATE") : semester;
}
