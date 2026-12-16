import { Outlet } from "react-router";
import { Header } from "./Header.jsx";
import { Footer } from "./Footer.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function Layout() {
  const { t } = useLanguage();
  return (
    <>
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
