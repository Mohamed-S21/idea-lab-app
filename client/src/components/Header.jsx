// Top bar (same look as my midterm): logo, the pages of the site, language button,
// and ONE account button: "Log in" for visitors, "Dashboard" for members.
// Everything personal (my space, admin, log out) is in the dashboard's left panel.
// On a small screen the links are hidden behind a "Menu" button.
import { useState } from "react";
import { Link, NavLink } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { api } from "../api/client.js";

const PUBLIC_LINKS = [
  { to: "/", label: "nav.home" },
  { to: "/events", label: "nav.events" },
  { to: "/news", label: "nav.news" },
  { to: "/join", label: "nav.join" },
  { to: "/about", label: "nav.about" },
  { to: "/team", label: "nav.team" },
  { to: "/gallery", label: "nav.gallery" },
];

export function Header() {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  function toggleLanguage() {
    const next = language === "fr" ? "en" : "fr";
    setLanguage(next);
    // A logged-in member also keeps the choice on the server (used for emails later).
    if (user) {
      api("/auth/me/language", { method: "PUT", body: { language: next.toUpperCase() } }).catch(
        () => {},
      );
    }
  }

  const links = PUBLIC_LINKS;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <img src="/images/logo.png" alt={t("common.appName")} width="120" height="60" />
        </Link>

        <button
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {t("common.menu")}
        </button>

        <nav
          id="main-nav"
          className={menuOpen ? "main-nav open" : "main-nav"}
          aria-label={t("nav.mainNavigation")}
        >
          <ul className="nav-links">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.to === "/"} onClick={closeMenu}>
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="nav-actions">
            <button
              type="button"
              className="header-button"
              onClick={toggleLanguage}
              aria-label={t("common.languageButtonLabel")}
              lang={language === "fr" ? "en" : "fr"}
            >
              {t("common.languageButton")}
            </button>
            {user ? (
              <Link to={user.role === "ADMIN" ? "/admin" : "/dashboard"} className="header-button header-button-strong" onClick={closeMenu}>
                {t("nav.dashboardButton")}
              </Link>
            ) : (
              <Link to="/login" className="header-button" onClick={closeMenu}>
                {t("nav.login")}
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
