// Helpers about users that several routes need.

// The readable member code: id 1 -> "IDL-0001". It is computed, not stored,
// so it can never be out of sync with the id.
export function memberCode(id) {
  return `IDL-${String(id).padStart(4, "0")}`;
}

// The only user fields we ever send to the browser (never the password hash).
export function toPublicUser(user) {
  return {
    id: user.id,
    memberCode: memberCode(user.id),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    language: user.language,
    isActive: user.isActive,
    program: user.program,
    semester: user.semester,
    interest: user.interest,
    showOnSite: user.showOnSite,
    emailOptOut: user.emailOptOut,
    createdAt: user.createdAt,
  };
}
