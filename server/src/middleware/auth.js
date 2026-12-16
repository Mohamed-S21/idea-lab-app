import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/AppError.js";

export async function loadUser(req, res, next) {
  req.user = null;
  const userId = req.session?.userId;
  if (!userId) return next();

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) {
    await new Promise((resolve) => req.session.destroy(resolve));
    return next();
  }
  req.user = user;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return next(new AppError(401, "NOT_AUTHENTICATED", "Please log in first."));
  }
  next();
}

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
