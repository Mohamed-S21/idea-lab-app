// Gallery. No fake photos: only the campus until our first events.
// (Phase 5 lets the admin upload pictures.)
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export function GalleryPage() {
  const { t } = useLanguage();

  return (
    <div className="container page">
      <h1>{t("gallery.title")}</h1>
      <p>{t("gallery.empty")}</p>
      <figure className="gallery-item">
        <img src="/images/campus.jpg" alt={t("gallery.campusCaption")} width="1200" height="900" />
        <figcaption>{t("gallery.campusCaption")}</figcaption>
      </figure>
    </div>
  );
}
