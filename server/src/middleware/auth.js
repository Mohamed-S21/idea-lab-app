// Authentication (who are you?) and authorization (are you allowed?).
// React may hide buttons, but only these checks really protect the data.
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/AppError.js";

// Loads the logged-in user from the database on every request.
// So a deactivated user or a removed admin role takes effect at once.
export async function loadUser(req, res, next) {
  req.user = null;
  const userId = req.session?.userId;
  if (!userId) return next();

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) {
    // The account was deleted or deactivated: end this session.
    await new Promise((resolve) => req.session.destroy(resolve));
    return next();
  }
  req.user = user;
  next();
}

// 401 = you are not logged in.
export function requireAuth(req, res, next) {
  if (!req.user) {
    return next(new AppError(401, "NOT_AUTHENTICATED", "Please log in first."));
  }
  next();
}

// 403 = you are logged in but you do not have the right role.
export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, "NOT_AUTHENTICATED", "Please log in first."));
    }
    if (req.user.role !== role) {
      return next(new AppError(403, "FORBIDDEN", "You are not allowed to do this."));
    }
    next();
  };
}
