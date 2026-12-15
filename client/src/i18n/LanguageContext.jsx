// Gives every component the current language and two helpers:
//   t("auth.email")            -> a text of the interface in the current language
//   pick(event.titleEn, event.titleFr) -> admin content; if one is empty, shows the other
import { createContext, useContext, useEffect, useState } from "react";
import { en } from "./en.js";
import { fr } from "./fr.js";

const MESSAGES = { en, fr };
const STORAGE_KEY = "idealab.language";

const LanguageContext = createContext(null);

// First visit: follow the browser. After a click on the EN/FR button: the saved choice.
function initialLanguage() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "en" || saved === "fr") return saved;
  return navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

// Reads "auth.email" inside the messages object.
function lookup(messages, key) {
  return key.split(".").reduce((part, name) => part?.[name], messages);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);

  // Screen readers and the browser need to know the page language.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(next) {
    localStorage.setItem(STORAGE_KEY, next);
    setLanguageState(next);
  }

  // Replaces {name} with values.name. Falls back to English, then to the key itself.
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
