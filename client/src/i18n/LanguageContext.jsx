import { createContext, useContext, useEffect, useState } from "react";
import { en } from "./en.js";
import { fr } from "./fr.js";

const MESSAGES = { en, fr };
const STORAGE_KEY = "idealab.language";

const LanguageContext = createContext(null);

function initialLanguage() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "en" || saved === "fr") return saved;
  return navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

function lookup(messages, key) {
  return key.split(".").reduce((part, name) => part?.[name], messages);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(next) {
    localStorage.setItem(STORAGE_KEY, next);
    setLanguageState(next);
  }

  function t(key, values = {}) {
    const text = lookup(MESSAGES[language], key) ?? lookup(en, key) ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  }

  function pick(textEn, textFr) {
    const preferred = language === "fr" ? textFr : textEn;
    const other = language === "fr" ? textEn : textFr;
    return preferred?.trim() ? preferred : other ?? "";
  }

  const value = { language, setLanguage, t, pick };
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
