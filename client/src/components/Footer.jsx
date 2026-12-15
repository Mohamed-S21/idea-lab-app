import { useLanguage } from "../i18n/LanguageContext.jsx";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p className="footer-title">{t("common.appName")}</p>
        <p>{t("footer.tagline")}</p>
        <p className="footer-small">
          © {new Date().getFullYear()} · {t("footer.rights")}
        </p>
      </div>
    </footer>
  );
}
