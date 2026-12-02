import { useTranslation } from "react-i18next";
import { LANGUAGES } from "../i18n";

/** Scelta della lingua. Di default segue il browser; la scelta resta salvata su questo dispositivo. */
export default function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <select
      className="w-auto cursor-pointer rounded-full border border-line bg-surface-2 px-3 py-1 text-[0.85rem] font-medium text-fg"
      aria-label={t("app.language")} title={t("app.language")}
      value={i18n.resolvedLanguage} onChange={(e) => i18n.changeLanguage(e.target.value)}>
      {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
    </select>
  );
}
