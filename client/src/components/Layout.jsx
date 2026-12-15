// The frame of every page: header, the page itself (<Outlet />), footer.
import { Outlet } from "react-router";
import { Header } from "./Header.jsx";
import { Footer } from "./Footer.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function Layout() {
  const { t } = useLanguage();
  return (
    <>
      {/* Keyboard users can jump over the menu straight to the content. */}
      <a href="#main" className="skip-link">
        {t("common.skipToContent")}
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
