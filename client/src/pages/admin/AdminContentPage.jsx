// Admin: the texts (EN/FR) and pictures of the home and about pages.
// An empty field = the site shows its default text (shown as a hint).
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useSiteContent } from "../../content/SiteContentContext.jsx";
import { en } from "../../i18n/en.js";
import { fr } from "../../i18n/fr.js";
import { FormField } from "../../components/FormField.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";
import { ImageUpload } from "../../components/ImageUpload.jsx";

// "home.tagline" -> the default text in a language file.
function defaultText(messages, key) {
  return key.split(".").reduce((part, name) => part?.[name], messages) ?? "";
}

const DEFAULT_PICTURES = { "home.picture": "/images/logo-square.png", "about.picture": "/images/campus.jpg" };

export function AdminContentPage() {
  const { t } = useLanguage();
  const { reload: reloadSite } = useSiteContent();
  const [texts, setTexts] = useState(null);
  const [images, setImages] = useState([]);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api("/admin/content")
      .then((data) => {
        setTexts(Object.fromEntries(data.texts.map((item) => [item.key, { valueEn: item.valueEn, valueFr: item.valueFr }])));
        setImages(data.images);
      })
      .catch(setError);
  }, []);

  function handleChange(key, language, value) {
    setTexts({ ...texts, [key]: { ...texts[key], [language]: value } });
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    try {
      await api("/admin/content/texts", { method: "PUT", body: { texts } });
      setMessage(t("common.saved"));
      reloadSite();
    } catch (apiError) {
      setError(apiError);
    }
  }

  function imageChanged(data) {
    setImages(images.map((item) => (item.key === data.key ? { ...item, url: data.url } : item)));
    reloadSite();
  }

  return (
    <div className="container page">
      <p>
        <Link to="/admin">← {t("admin.title")}</Link>
      </p>
      <h1>{t("adminContent.title")}</h1>
      <p>{t("adminContent.intro")}</p>
      {!texts && !error && <p>{t("common.loading")}</p>}

      {texts && (
        <form className="card form" onSubmit={handleSubmit} noValidate>
          <div aria-live="polite">{message && <p className="alert alert-success">{message}</p>}</div>
          <ErrorMessage error={error} />
          {Object.keys(texts).map((key) => (
            <fieldset key={key}>
              <legend>{t(`adminContent.keys.${key.replace(".", "_")}`)}</legend>
              <div className="form-row">
                <FormField as="textarea" rows={3} label={t("adminContent.english")} value={texts[key].valueEn} onChange={(event) => handleChange(key, "valueEn", event.target.value)} hint={`${t("adminContent.default")} ${defaultText(en, key)}`} error={error?.details?.[key]} />
                <FormField as="textarea" rows={3} label={t("adminContent.french")} value={texts[key].valueFr} onChange={(event) => handleChange(key, "valueFr", event.target.value)} hint={`${t("adminContent.default")} ${defaultText(fr, key)}`} />
              </div>
            </fieldset>
          ))}
          <div>
            <button type="submit" className="button">
              {t("common.save")}
            </button>
          </div>
        </form>
      )}

      <h2>{t("adminContent.picturesTitle")}</h2>
      <div className="card-grid">
        {images.map((item) => (
          <div key={item.key} className="card">
            <ImageUpload
              label={t(`adminContent.keys.${item.key.replace(".", "_")}`)}
              imageUrl={item.url || DEFAULT_PICTURES[item.key]}
              uploadPath={`/admin/content/images/${item.key}`}
              deletePath={item.url ? `/admin/content/images/${item.key}` : undefined}
              onDone={imageChanged}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
