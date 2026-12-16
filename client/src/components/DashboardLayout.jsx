// The frame of every logged-in page: a panel on the left with all the sections
// (my space, and administration for admins), and the page on the right.
// On a phone the panel is closed behind a "Sections" button.
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

const MEMBER_LINKS = [
  { to: "/dashboard", label: "panel.overview", end: true },
  { to: "/account", label: "panel.account" },
  { to: "/forms", label: "panel.forms" },
  { to: "/quizzes", label: "panel.quizzes" },
  { to: "/ideas", label: "panel.ideas" },
];

const ADMIN_LINKS = [
  { to: "/admin", label: "panel.adminOverview", end: true },
  { to: "/admin/events", label: "admin.manageEvents" },
  { to: "/admin/positions", label: "admin.manageRoles" },
  { to: "/admin/members", label: "admin.manageMembers" },
  { to: "/admin/announcements", label: "admin.manageNews" },
  { to: "/admin/emails", label: "admin.sendEmails" },
  { to: "/admin/forms", label: "admin.manageForms" },
  { to: "/admin/quizzes", label: "admin.manageQuizzes" },
  { to: "/admin/stats", label: "admin.stats" },
  { to: "/admin/content", label: "admin.manageContent" },
  { to: "/admin/gallery", label: "admin.manageGallery" },
];

function LinkList({ links, onClick }) {
  const { t } = useLanguage();
  return (
    <ul className="panel-links">
      {links.map((link) => (
        <li key={link.to}>
          <NavLink to={link.to} end={link.end} onClick={onClick}>
            {t(link.label)}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // Leave the page first: if we stayed on a protected page (like /admin),
  // its guard would send us to /login as soon as the user becomes null.
  async function handleLogout() {
    close();
    navigate("/");
    await logout();
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-panel">
        <p className="panel-user">
          {user.firstName} {user.lastName}
          <span>{user.memberCode}</span>
        </p>
        <button type="button" className="panel-toggle" aria-expanded={open} aria-controls="dashboard-nav" onClick={() => setOpen(!open)}>
          {t("panel.sections")}
        </button>
        <nav id="dashboard-nav" className={open ? "panel-nav open" : "panel-nav"} aria-label={t("panel.navigation")}>
          <p className="panel-title">{t("panel.mySpace")}</p>
          <LinkList links={MEMBER_LINKS} onClick={close} />
          {user.role === "ADMIN" && (
            <>
              <p className="panel-title">{t("panel.administration")}</p>
              <LinkList links={ADMIN_LINKS} onClick={close} />
            </>
          )}
          <button type="button" className="panel-logout" onClick={handleLogout}>
            {t("nav.logout")}
          </button>
        </nav>
      </aside>
      <div className="dashboard-content">
        <Outlet />
      </div>
    </div>
  );
}
