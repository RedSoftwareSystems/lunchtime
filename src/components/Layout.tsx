import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAppDispatch, useAppSelector } from "../state/hooks";
import { selectConnection, selectOpenCount, selectTab, selectToast, selectUnpaidSent } from "../state/selectors";
import { tabSelected, TABS } from "../state/uiSlice";
import ThemeSwitch from "./ThemeSwitch";
import LanguageSwitch from "./LanguageSwitch";
import { banner, cx } from "../cls";

const tabCls = (active: boolean) => cx(
  "inline-flex items-center gap-1.5 rounded-full border-0 px-3.5 py-[7px] text-[0.9rem] font-medium",
  active ? "bg-surface text-fg shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "bg-transparent text-muted hover:text-fg",
);
const countCls = "rounded-full px-[7px] text-[0.72rem] leading-[1.6]";

/** Guscio della pagina: intestazione con le schede, avvisi sulla connessione ai dati e toast. Il contenuto arriva da children. */
export default function Layout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const conn = useAppSelector(selectConnection);
  const toastMsg = useAppSelector(selectToast);
  const tab = useAppSelector(selectTab);
  const openCount = useAppSelector(selectOpenCount);
  // Pranzi già inviati con quote ancora da pagare: segnalati sulla scheda Storico.
  const unpaidSent = useAppSelector(selectUnpaidSent);

  return (
    <>
      <div className="mx-auto grid max-w-[960px] gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3 pt-5 pb-1">
          <div className="flex items-baseline gap-2.5">
            <b className="font-display text-[1.3rem]">LunchTime</b>
            <span className="text-[0.85rem] text-muted">{t("app.subtitle")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <nav className="flex gap-1 rounded-full bg-surface-2 p-1" aria-label={t("app.sections")}>
              {TABS.map((tb) => (
                <button key={tb} className={tabCls(tab === tb)} aria-current={tab === tb ? "page" : undefined} onClick={() => dispatch(tabSelected(tb))}>
                  {t(`app.tabs.${tb}`)}
                  {tb === "pranzi" && openCount > 0 && <span className={cx(countCls, "bg-accent text-accent-fg")}>{openCount}</span>}
                  {tb === "storico" && unpaidSent > 0 && <span className={cx(countCls, "bg-warn text-surface")} title={t("app.unpaidTitle")}>{unpaidSent}</span>}
                </button>
              ))}
            </nav>
            <LanguageSwitch />
            <ThemeSwitch />
          </div>
        </header>

        {conn.mode === "local" && (
          <div className={banner}>{t("app.localMode")}</div>
        )}
        {conn.mode === "shared" && !conn.canWrite && (
          <div className={banner}>{t("app.readOnly")}</div>
        )}
        {conn.notice && <div className={banner}>{t(`app.${conn.notice}`)}</div>}

        {children}
      </div>
      {toastMsg && (
        <div role="status" className="fixed bottom-[calc(18px+env(safe-area-inset-bottom,0px))] left-1/2 z-20 max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg bg-fg px-4 py-2.5 text-[0.9rem] text-bg shadow-[0_6px_20px_rgb(0_0_0/0.2)] motion-safe:animate-rise">
          {toastMsg}
        </div>
      )}
    </>
  );
}
