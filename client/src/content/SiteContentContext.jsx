import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";

const SiteContentContext = createContext(null);

export function SiteContentProvider({ children }) {
  const { language, t } = useLanguage();
  const [content, setContent] = useState({ texts: {}, images: {} });

  const reload = useCallback(() => api("/content").then(setContent).catch(() => {}), []);
  useEffect(() => {
    reload();
  }, [reload]);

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
