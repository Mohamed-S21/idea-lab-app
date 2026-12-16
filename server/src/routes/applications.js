// A member's application to join the club. One per user.
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/AppError.js";
import { createValidator } from "../utils/validation.js";

export const applicationsRouter = Router();
// (requireAuth is applied in routes/index.js)

// The four majors of DAUST.
export const PROGRAMS = ["COMPUTER_SCIENCE", "MECHANICAL_ENGINEERING", "ELECTRICAL_ENGINEERING", "PETROLEUM_GEOLOGY"];
// S1 to S9, or GRADUATE for students who already finished.
export const SEMESTERS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "GRADUATE"];
export const INTERESTS = ["ENTREPRENEURSHIP", "TECH", "DESIGN", "COMMUNICATION"];

// Only the fields the member needs to see (not who reviewed it).
export function toApplicationResponse(application) {
  if (!application) return null;
  return {
    id: application.id,
    program: application.program,
    semester: application.semester,
    interest: application.interest,
    motivation: application.motivation,
    skills: application.skills,
    status: application.status,
    createdAt: application.createdAt,
    reviewedAt: application.reviewedAt,
  };
}

// GET /api/application -> my application, or null
applicationsRouter.get("/", async (req, res) => {
  const application = await prisma.application.findUnique({ where: { userId: req.user.id } });
  res.json({ application: toApplicationResponse(application) });
});

// POST /api/application -> send my application (only once)
applicationsRouter.post("/", async (req, res) => {
  const check = createValidator(req.body);
  const program = check.oneOf("program", PROGRAMS);
  const semester = check.oneOf("semester", SEMESTERS);
  const interest = check.oneOf("interest", INTERESTS);
  const motivation = check.string("motivation", { min: 20, max: 2000 });
  const skills = check.string("skills", { required: false, max: 1000 });
  // "I agree to take part respectfully" must be ticked.
  if (req.body?.agree !== true) check.addError("agree", "MUST_AGREE");
  check.done();

  try {
    const application = await prisma.application.create({
      // userId comes from the session, never from the form.
      data: { userId: req.user.id, program, semester, interest, motivation, skills },
    });
    res.status(201).json({ application: toApplicationResponse(application) });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(409, "ALREADY_APPLIED", "You have already sent an application.");
    }
    throw error;
  }
});
