// Gallery: the pictures added by the admin. No fake photos: until the first
// pictures are added, only the campus is shown.
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function GalleryPage() {
  const { t, pick } = useLanguage();
  const { data, error, loading } = useApi("/gallery");
  const photos = data?.photos ?? [];

  return (
    <div className="container page">
      <h1>{t("gallery.title")}</h1>
      <ErrorMessage error={error} />
      {loading && !data && <p>{t("common.loading")}</p>}

      {data && photos.length === 0 && (
        <>
          <p>{t("gallery.empty")}</p>
          <figure className="gallery-item">
            <img src="/images/campus.jpg" alt={t("gallery.campusCaption")} width="1200" height="900" />
            <figcaption>{t("gallery.campusCaption")}</figcaption>
          </figure>
        </>
      )}

      <div className="gallery-grid">
        {photos.map((photo) => {
          const caption = pick(photo.captionEn, photo.captionFr);
          return (
            <figure key={photo.id} className="gallery-item">
              {/* The caption is also the description read by screen readers. */}
              <img src={photo.url} alt={caption} loading="lazy" />
              {caption && <figcaption>{caption}</figcaption>}
            </figure>
          );
        })}
      </div>
    </div>
  );
}
