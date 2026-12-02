// Lingue dell'interfaccia. Per aggiungerne una: copia locales/en.ts, traducilo e registralo qui sotto.
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import it from "./locales/it";
import en from "./locales/en";

export const LANGUAGES = [
  { code: "it", label: "Italiano" },
  { code: "en", label: "English" },
] as const;

const resources = {
  it: { translation: it },
  en: { translation: en },
};

i18n.on("languageChanged", () => { if (typeof document !== "undefined") document.documentElement.lang = locale(); });

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: LANGUAGES.map((l) => l.code),
    fallbackLng: "it",
    load: "languageOnly",
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false }, // React fa già l'escape
    detection: {
      // Prima la scelta salvata, poi la lingua del browser.
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "lunchtime-lang",
      caches: ["localStorage"],
      convertDetectedLanguage: (l: string) => l.split("-")[0],
    },
  });

/** Lingua in uso ("it", "en"…), per Intl e localeCompare. */
export function locale(): string {
  return i18n.resolvedLanguage || "it";
}

export default i18n;
