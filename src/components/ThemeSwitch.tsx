import { useTranslation } from "react-i18next";
import { useTheme } from "../theme";
import { cx } from "../cls";

/** Interruttore chiaro/scuro. Di default segue la preferenza del browser. */
export default function ThemeSwitch() {
  const { t } = useTranslation();
  const { theme, toggle, followsSystem } = useTheme();
  const dark = theme === "dark";
  const label = dark ? t("theme.toLight") : t("theme.toDark");
  return (
    <button type="button" className="rounded-full p-1 text-fg" role="switch" aria-checked={dark} aria-label={label}
      title={label + (followsSystem ? " " + t("theme.followsBrowser") : "")} onClick={toggle}>
      <span className="relative block h-[30px] w-[52px] rounded-full border border-line bg-surface-2" aria-hidden>
        <span className={cx("absolute top-0.5 left-0.5 grid size-6 place-items-center rounded-full bg-surface text-accent shadow-[0_1px_3px_rgb(0_0_0/0.2)] motion-safe:transition-transform", dark && "translate-x-[22px]")}>
          {dark ? (
            <svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" fill="currentColor" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </span>
      </span>
    </button>
  );
}
