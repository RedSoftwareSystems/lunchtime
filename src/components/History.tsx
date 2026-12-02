import { useApp } from "../App";
import { LunchCard } from "./ui";

export default function History() {
  const { lunches, openLunch } = useApp();
  const past = Object.values(lunches)
    .filter((l) => l.status === "inviato")
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  return (
    <>
      <h1>Storico</h1>
      {!past.length ? (
        <div className="panel empty">
          <b>Lo storico è vuoto</b>
          <p>Quando un pranzo viene segnato come inviato, lo trovi qui con il riepilogo e le quote di tutti.</p>
        </div>
      ) : (
        <div className="lunches">{past.map((l) => <LunchCard key={l.id} lunch={l} onOpen={() => openLunch(l.id, "riepilogo")} />)}</div>
      )}
    </>
  );
}
