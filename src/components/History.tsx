import { useApp } from "../App";
import { LunchCard } from "./ui";
import { empty, emptyTitle } from "../cls";

export default function History() {
  const { lunches, openLunch } = useApp();
  const past = Object.values(lunches)
    .filter((l) => l.status === "inviato")
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  return (
    <>
      <h1>Storico</h1>
      {!past.length ? (
        <div className={empty}>
          <b className={emptyTitle}>Lo storico è vuoto</b>
          <p>Quando un pranzo viene segnato come inviato, lo trovi qui con il riepilogo e le quote di tutti.</p>
        </div>
      ) : (
        <div className="grid gap-2.5">{past.map((l) => <LunchCard key={l.id} lunch={l} onOpen={() => openLunch(l.id, "riepilogo")} />)}</div>
      )}
    </>
  );
}
