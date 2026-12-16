// Admin: the list of members, search, deactivate, make admin, CSV export.
// Protected by requireRole("ADMIN") in routes/index.js.
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError, notFound } from "../../utils/AppError.js";
import { createValidator, parseId } from "../../utils/validation.js";
import { memberCode } from "../../utils/users.js";
import { sendCsv } from "../../utils/csv.js";

export const adminMembersRouter = Router();

const PAGE_SIZE = 25;

function toAdminMember(user) {
  return {
    id: user.id,
    memberCode: memberCode(user.id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    program: user.program,
    semester: user.semester,
    interest: user.interest,
    showOnSite: user.showOnSite,
    emailOptOut: user.emailOptOut,
    isDemo: user.isDemo,
    createdAt: user.createdAt,
  };
}

// The search box matches the name, the email, or the member code (IDL-0012).
function searchFilter(search) {
  const text = typeof search === "string" ? search.trim().slice(0, 100) : "";
  if (!text) return {};
  const conditions = [
    { firstName: { contains: text, mode: "insensitive" } },
    { lastName: { contains: text, mode: "insensitive" } },
    { email: { contains: text, mode: "insensitive" } },
  ];
  const code = text.toUpperCase().match(/^(?:IDL-)?0*(\d{1,9})$/);
  if (code) conditions.push({ id: Number(code[1]) });
  return { OR: conditions };
}

// GET /api/admin/members?search=awa&page=1
adminMembersRouter.get("/", async (req, res) => {
  const where = searchFilter(req.query.search);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const [members, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { id: "asc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.user.count({ where }),
  ]);
  res.json({ members: members.map(toAdminMember), total, page, pageSize: PAGE_SIZE });
});

// GET /api/admin/members/export.csv?search=... -> the same list as a CSV file
adminMembersRouter.get("/export.csv", async (req, res) => {
  const members = await prisma.user.findMany({ where: searchFilter(req.query.search), orderBy: { id: "asc" } });
  const header = ["Member code", "First name", "Last name", "Email", "Role", "Active", "Major", "Semester", "Interest", "Joined"];
  const rows = members.map((user) => [
    memberCode(user.id),
    user.firstName,
    user.lastName,
    user.email,
    user.role,
    user.isActive ? "yes" : "no",
    user.program,
    user.semester,
    user.interest,
    user.createdAt.toISOString().slice(0, 10),
  ]);
  sendCsv(res, "idea-lab-members.csv", header, rows);
});

// PATCH /api/admin/members/:id { isActive?, role? }
adminMembersRouter.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const check = createValidator(req.body);
  const data = {};
  if (req.body?.isActive !== undefined) data.isActive = check.boolean("isActive");
  if (req.body?.role !== undefined) data.role = check.oneOf("role", ["MEMBER", "ADMIN"]);
  if (Object.keys(data).length === 0) check.addError("isActive", "REQUIRED");
  check.done();

  const member = await prisma.$transaction(async (tx) => {
    // Lock the rows of the active admins until the end of the transaction:
    // two admins cannot remove each other at the same moment and leave none.
    const activeAdmins = await tx.$queryRaw`
      SELECT id FROM "User" WHERE role = 'ADMIN' AND "isActive" = true FOR UPDATE`;

    const target = await tx.user.findUnique({ where: { id } });
    if (!target) throw notFound("Member");

    const isActiveAdmin = target.role === "ADMIN" && target.isActive;
    const staysActiveAdmin = (data.role ?? target.role) === "ADMIN" && (data.isActive ?? target.isActive);
    if (isActiveAdmin && !staysActiveAdmin && activeAdmins.length <= 1) {
      throw new AppError(409, "LAST_ADMIN", "The club needs at least one active admin.");
    }

    const updated = await tx.user.update({ where: { id }, data });
    // A deactivated member is logged out everywhere at once.
    if (data.isActive === false) await tx.session.deleteMany({ where: { userId: id } });
    return updated;
  });

  res.json({ member: toAdminMember(member) });
});
