// The texts and pictures of the site that the admin changed (GET /api/content).
//   const { text, image } = useSiteContent();
//   text("home.tagline")                  -> the admin's text, or the default text of the app
//   image("about.picture", "/images/campus.jpg") -> the admin's picture, or the default picture
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";

const SiteContentContext = createContext(null);

export function SiteContentProvider({ children }) {
  const { language, t } = useLanguage();
  const [content, setContent] = useState({ texts: {}, images: {} });

  // Loaded once at startup. If the API fails, the default texts are shown.
  const reload = useCallback(() => api("/content").then(setContent).catch(() => {}), []);
  useEffect(() => {
    reload();
  }, [reload]);

  // The admin's text in the current language. If it is empty, the app's own
  // text in the SAME language (better than showing the other language).
  function text(key) {
    const custom = content.texts[key]?.[language]?.trim();
    return custom || t(key);
  }

  function image(key, fallback) {
    return content.images[key] || fallback;
  }

  return <SiteContentContext.Provider value={{ text, image, reload }}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
