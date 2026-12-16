export function memberCode(id) {
  return `IDL-${String(id).padStart(4, "0")}`;
}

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
