// Page guards. They only improve the experience (redirect to the login page):
// the server checks every request again with requireAuth and requireRole.
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

function Loading() {
  const { t } = useLanguage();
  return <p className="container page">{t("common.loading")}</p>;
}

// Not logged in -> /login?next=/the/page, so we can come back after logging in.
export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login?next=%2Fadmin" replace />;
  if (user.role !== "ADMIN") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

// Only accept a page of THIS site for "next" (never another website: open redirect).
// The browser's URL parser decides, so tricks like "//evil.com" or "/\evil.com" fail.
export function safeNextPath(value) {
  const fallback = "/dashboard";
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  // Backslashes and control characters have no place in our paths.
  if (/[\\\u0000-\u001f]/.test(value)) return fallback;

  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin) return fallback;

  // Check the result too: the parser may clean "/.//evil.com" into "//evil.com".
  const path = url.pathname + url.search + url.hash;
  if (path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}
