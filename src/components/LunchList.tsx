import { useState, type FormEvent } from "react";
import { useApp } from "../App";
import { euro, fmtDateLong, isPayerName, ls, personKey, resolveColleague, sum, todayISO, unpaidShares } from "../utils";
import { LunchCard, QuickAddRestaurant, RestaurantChecks } from "./ui";
import { PaymentFields, type PaymentDraft } from "./Payment";
import { bannerDue, bannerInfo, between, btn, btnGhost, btnPrimary, cx, empty, emptyTitle, err, fieldLabel, grid2, panel, row, sectionLabel, stack } from "../cls";

/** Promemoria per chi usa questo dispositivo: cosa deve ancora pagare, o cosa deve ancora ricevere. */
function MyBalance() {
  const { lunches, lunchOrders, colleaguesSorted, nameLabel, openLunch, canon } = useApp();
  const raw = ls.get("pranzo-nome", "");
  if (!raw.trim()) return null;
  const me = resolveColleague(raw, colleaguesSorted);
  const owe: { lunchId: string; date: string; payer: string; amount: number }[] = [];
  let toReceive = 0, toReceiveFrom = 0;
  for (const l of Object.values(lunches)) {
    const unpaid = unpaidShares(l, lunchOrders(l.id), canon);
    const mine = unpaid.find((p) => personKey(p.name) === personKey(me));
    if (mine) owe.push({ lunchId: l.id, date: l.date, payer: l.payer!, amount: sum(mine.orders) });
    if (isPayerName(l, me, canon)) { toReceive += unpaid.reduce((t, p) => t + sum(p.orders), 0); toReceiveFrom += unpaid.length; }
  }
  if (!owe.length && !toReceive) return null;
  owe.sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className={bannerDue}>
      {owe.map((o) => (
        <div key={o.lunchId} className={cx(row, between)}>
          <span>Devi <b>{euro(o.amount)}</b> a <b>{nameLabel(o.payer)}</b> per il pranzo di {fmtDateLong(o.date)}.</span>
          <button type="button" className={btn} onClick={() => openLunch(o.lunchId, "riepilogo")}>Vedi quota</button>
        </div>
      ))}
      {toReceive > 0 && (
        <span>Hai <b>{euro(toReceive)}</b> da riscuotere ({toReceiveFrom} {toReceiveFrom === 1 ? "quota aperta" : "quote aperte"}): segna le quote pagate nel riepilogo di ogni pranzo.</span>
      )}
    </div>
  );
}

export default function LunchList() {
  const { lunches, canWrite, openLunch } = useApp();
  const [opening, setOpening] = useState(false);
  const open = Object.values(lunches)
    .filter((l) => l.status !== "inviato")
    .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));

  return (
    <>
      <div className={cx(row, between)}>
        <h1>Pranzi aperti</h1>
        {canWrite && !opening && <button className={btnPrimary} onClick={() => setOpening(true)}>Apri un pranzo</button>}
      </div>
      <MyBalance />
      {opening && <OpenLunchForm onDone={(id) => { setOpening(false); if (id) openLunch(id); }} />}
      {!open.length && !opening && (
        <div className={empty}>
          <b className={emptyTitle}>Nessun pranzo aperto</b>
          <p>Apri il pranzo del giorno scegliendo data e ristoranti: i colleghi potranno aggiungere i loro piatti da questo stesso link.</p>
          {canWrite && <button className={btnPrimary} onClick={() => setOpening(true)}>Apri un pranzo</button>}
        </div>
      )}
      {open.length > 0 && (
        <div className="grid gap-2.5">{open.map((l) => <LunchCard key={l.id} lunch={l} onOpen={() => openLunch(l.id)} />)}</div>
      )}
    </>
  );
}

function OpenLunchForm({ onDone }: { onDone: (id: string | null) => void }) {
  const { write, colleaguesSorted, lunches, openLunch } = useApp();
  const [date, setDate] = useState(todayISO());
  const [rids, setRids] = useState<string[]>([]);
  const [name, setName] = useState(() => ls.get("pranzo-nome", ""));
  const [payment, setPayment] = useState<PaymentDraft>({ payer: "", methods: [] });
  const [error, setError] = useState("");

  const toggle = (id: string) => setRids((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));

  // Un solo pranzo per giorno: se la data ne ha già uno, si rimanda a quello.
  const existing = date ? Object.values(lunches).find((l) => l.date === date) : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = !date ? "Scegli la data del pranzo."
      : existing ? "Per questa data c'è già un pranzo: aggiungi i ristoranti a quello."
      : !rids.length ? "Seleziona almeno un ristorante."
      : !name.trim() ? "Scrivi il tuo nome: comparirà come chi ha aperto il pranzo." : "";
    setError(err);
    if (err) return;
    ls.set("pranzo-nome", name.trim());
    // L'id è la data: anche se due colleghi aprono il pranzo nello stesso momento, resta un solo pranzo.
    const id = date;
    const ok = await write((s) => {
      return s.set("lunches", id, { date, restaurantIds: rids, openedBy: name.trim(), payer: resolveColleague(payment.payer, colleaguesSorted), paymentMethods: payment.methods, status: "aperto", createdAt: Date.now() });
    }, "Pranzo aperto");
    if (ok) onDone(id);
  };

  return (
    <form className={panel} onSubmit={submit}>
      <h2>Apri un pranzo</h2>
      <div className={grid2}>
        <label className={fieldLabel}>Data del pranzo
          <input type="date" value={date} required autoFocus onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className={fieldLabel}>Aperto da
          <input value={name} placeholder="Il tuo nome" autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
      </div>
      {existing && (
        <div className={cx(bannerInfo, row, between)}>
          <span>
            Per {fmtDateLong(existing.date)} c'è già un pranzo{existing.status === "inviato" ? " (già inviato)" : ""}, aperto da {existing.openedBy || "un collega"}.
            Si può aprire un solo pranzo al giorno: per altri ristoranti aggiungili a quello.
          </span>
          <button type="button" className={btn} onClick={() => { onDone(null); openLunch(existing.id); }}>Vai al pranzo</button>
        </div>
      )}
      <div className={stack}>
        <span className={sectionLabel}>Ristoranti (uno o più)</span>
        <RestaurantChecks selected={rids} onToggle={toggle} />
        <QuickAddRestaurant onAdded={(id) => setRids((r) => [...r, id])} />
      </div>
      <div className={stack}>
        <span className={sectionLabel}>Pagamento (si può decidere anche dopo)</span>
        <PaymentFields value={payment} onChange={setPayment} />
      </div>
      {error && <p className={err}>{error}</p>}
      <div className={row}>
        <button className={btnPrimary} type="submit" disabled={!!existing}>Apri pranzo</button>
        <button className={btnGhost} type="button" onClick={() => onDone(null)}>Annulla</button>
      </div>
    </form>
  );
}
