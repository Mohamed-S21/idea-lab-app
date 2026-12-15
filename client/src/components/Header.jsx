// Top bar: logo, navigation, language button and account links.
// On a phone the links are hidden behind a "Menu" button.
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { api } from "../api/client.js";

const PUBLIC_LINKS = [
  { to: "/", label: "nav.home" },
  { to: "/events", label: "nav.events" },
  { to: "/about", label: "nav.about" },
  { to: "/team", label: "nav.team" },
  { to: "/gallery", label: "nav.gallery" },
];

export function Header() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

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

  // Leave the page first: if we stayed on a protected page (like /admin),
  // its guard would send us to /login as soon as the user becomes null.
  async function handleLogout() {
    closeMenu();
    navigate("/");
    await logout();
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <img src="/images/logo.png" alt={t("common.appName")} width="132" height="66" />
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
            {PUBLIC_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.to === "/"} onClick={closeMenu}>
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
            {user && (
              <li>
                <NavLink to="/dashboard" onClick={closeMenu}>
                  {t("nav.dashboard")}
                </NavLink>
              </li>
            )}
            {user?.role === "ADMIN" && (
              <li>
                <NavLink to="/admin" onClick={closeMenu}>
                  {t("nav.admin")}
                </NavLink>
              </li>
            )}
          </ul>

          <div className="nav-actions">
            <button
              type="button"
              className="button button-ghost"
              onClick={toggleLanguage}
              aria-label={t("common.languageButtonLabel")}
              lang={language === "fr" ? "en" : "fr"}
            >
              {t("common.languageButton")}
            </button>
            {user ? (
              <button type="button" className="button button-light" onClick={handleLogout}>
                {t("nav.logout")}
              </button>
            ) : (
              <>
                <Link to="/login" className="button button-ghost" onClick={closeMenu}>
                  {t("nav.login")}
                </Link>
                <Link to="/register" className="button button-accent" onClick={closeMenu}>
                  {t("nav.register")}
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
