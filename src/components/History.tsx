import { useTranslation } from "react-i18next";
import { useApp } from "../App";
import { LunchCard } from "./ui";
import { empty, emptyTitle } from "../cls";

export default function History() {
  const { t } = useTranslation();
  const { lunches, openLunch } = useApp();
  const past = Object.values(lunches)
    .filter((l) => l.status === "inviato")
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  return (
    <>
      <h1>{t("history.title")}</h1>
      {!past.length ? (
        <div className={empty}>
          <b className={emptyTitle}>{t("history.emptyTitle")}</b>
          <p>{t("history.emptyText")}</p>
        </div>
      ) : (
        <div className="grid gap-2.5">{past.map((l) => <LunchCard key={l.id} lunch={l} onOpen={() => openLunch(l.id, "riepilogo")} />)}</div>
      )}
    </>
  );
}
