// One line, like the footer of my midterm.
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="container">
        <p>{t("footer.line", { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}
