import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

function Loading() {
  const { t } = useLanguage();
  return <p className="container page">{t("common.loading")}</p>;
}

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

export function safeNextPath(value) {
  const fallback = "/dashboard";
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (/[\\\u0000-\u001f]/.test(value)) return fallback;

  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin) return fallback;

  const path = url.pathname + url.search + url.hash;
  if (path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}
