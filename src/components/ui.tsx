import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { useApp } from "../App";
import type { Lunch } from "../types";
import { euro, fmtDay, fmtMon, fmtWeekday, cap, todayISO, lunchRestIds, peopleOf, sum, methodsText, unpaidShares, isPayerName, ls } from "../utils";
import { btn, btnDanger, btnDangerArmed, btnSmall, check, checkbox, chip, cx, field, mono, muted, num, pillDue, pillOpen, pillSent, row, small } from "../cls";

/** Pulsante distruttivo a due tocchi (le finestre confirm() non funzionano negli artifact). */
export function ConfirmButton({ label, armedLabel, onConfirm }: { label: string; armedLabel: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" className={armed ? btnDangerArmed : btnDanger} onClick={() => {
      if (armed) { setArmed(false); onConfirm(); return; }
      setArmed(true); clearTimeout(t.current); t.current = setTimeout(() => setArmed(false), 4000);
    }}>{armed ? armedLabel : label}</button>
  );
}

export function RestaurantChecks({ selected, onToggle, locked = [] }: { selected: string[]; onToggle: (id: string) => void; locked?: string[] }) {
  const { restaurantsSorted } = useApp();
  if (!restaurantsSorted.length) return <p className={cx(muted, small)}>Nessun ristorante salvato: aggiungine uno qui sotto o nella sezione Ristoranti.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {restaurantsSorted.map((r) => {
        const on = selected.includes(r.id), isLocked = locked.includes(r.id);
        return (
          <label key={r.id} className={check(on, { locked: isLocked })} title={isLocked ? "Ha già degli ordini" : undefined}>
            <input type="checkbox" className={checkbox} checked={on} disabled={isLocked} onChange={() => onToggle(r.id)} />
            {r.name}
            {!(r.menu || []).length && <span className={cx(muted, small)}>· senza menu</span>}
          </label>
        );
      })}
    </div>
  );
}

export function StatusPill({ sent }: { sent: boolean }) {
  return <span className={sent ? pillSent : pillOpen}>{sent ? "Inviato" : "Aperto"}</span>;
}

export function LunchCard({ lunch, onOpen }: { lunch: Lunch; onOpen: () => void }) {
  const { lunchOrders, restName, nameLabel, canon } = useApp();
  const orders = lunchOrders(lunch.id);
  const people = peopleOf(orders, canon).length;
  return (
    <button onClick={onOpen}
      className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3.5 rounded-[10px] border border-line bg-surface px-4 py-3.5 text-left text-fg hover:border-accent">
      <div className="w-14 rounded-lg bg-accent-soft py-1.5 text-center leading-[1.1] text-accent">
        <b className="block font-display text-[1.4rem]">{fmtDay(lunch.date)}</b>
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.06em]">{fmtMon(lunch.date)}</span>
      </div>
      <div className="grid min-w-0 gap-1">
        <b className="font-display text-[1.05rem]">{cap(fmtWeekday(lunch.date))}{lunch.date === todayISO() ? " · oggi" : ""}</b>
        <div className={cx(row, "gap-1.5")}>
          {lunchRestIds(lunch, orders).map((id) => <span key={id} className={chip}>{restName(id)}</span>)}
        </div>
        {lunch.payer ? (
          <span className={small}>Da pagare a <b>{nameLabel(lunch.payer)}</b>
            {methodsText(lunch.paymentMethods) && <span className={muted}> · {methodsText(lunch.paymentMethods)}</span>}
          </span>
        ) : (
          <span className={cx(muted, small)}>Chi va pagato: da decidere</span>
        )}
        <UnpaidBadge lunch={lunch} />
      </div>
      <div className="grid justify-items-end gap-0.5 text-right">
        <StatusPill sent={lunch.status === "inviato"} />
        <span className={num}>{euro(sum(orders))}</span>
        <span className={cx(muted, small)}>{people} {people === 1 ? "persona" : "persone"}</span>
      </div>
    </button>
  );
}

export function CopyButton({ text, label = "Copia testo", preRef }: { text: string; label?: string; preRef?: RefObject<HTMLPreElement> }) {
  const { toast } = useApp();
  const fallback = () => {
    const pre = preRef?.current;
    if (pre) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); }
    toast("Copia automatica non disponibile: il testo è selezionato, copialo a mano.");
  };
  return (
    <button type="button" className={btn} onClick={() => {
      try { navigator.clipboard.writeText(text).then(() => toast("Testo copiato"), fallback); } catch { fallback(); }
    }}>{label}</button>
  );
}

/** Numero da chiamare: link per telefonare (da telefono) + copia; il numero resta selezionabile. */
export function PhoneLink({ phone }: { phone: string }) {
  const { toast } = useApp();
  const tel = phone.replace(/[^\d+]/g, "");
  return (
    <span className="inline-flex items-center gap-0.5">
      <a className={cx(mono, "text-[0.95rem] font-medium text-accent no-underline hover:underline")} href={`tel:${tel}`}>{phone}</a>
      <button type="button" className={btnSmall} onClick={() => {
        try { navigator.clipboard.writeText(phone).then(() => toast("Numero copiato"), () => toast("Copia non disponibile: seleziona il numero")); }
        catch { toast("Copia non disponibile: seleziona il numero"); }
      }}>Copia</button>
    </span>
  );
}

/** Crea un ristorante (nome + telefono facoltativo, senza menu) e restituisce il suo id a onAdded. */
export function QuickAddRestaurant({ onAdded }: { onAdded: (id: string, name: string) => void }) {
  const { write } = useApp();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const add = async () => {
    const n = name.trim();
    if (!n) return;
    let id = "";
    const ok = await write((s) => { id = s.newId("restaurants"); return s.set("restaurants", id, { name: n, phone: phone.trim(), notes: "", menu: [] }); });
    if (ok) { setName(""); setPhone(""); onAdded(id, n); }
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") { e.preventDefault(); add(); } };
  return (
    <div className={row}>
      <input value={name} placeholder="Nuovo ristorante…" aria-label="Nome del nuovo ristorante" className={cx(field, "min-w-[170px] flex-[2]")}
        onChange={(e) => setName(e.target.value)} onKeyDown={onKey} />
      <input value={phone} type="tel" placeholder="Telefono (facoltativo)" aria-label="Telefono per ordinare" className={cx(field, mono, "min-w-[150px] flex-1")}
        onChange={(e) => setPhone(e.target.value)} onKeyDown={onKey} />
      <button type="button" className={btn} onClick={add} disabled={!name.trim()}>Aggiungi</button>
    </div>
  );
}

/**
 * Quote ancora aperte. Per chi incassa (riconosciuto dal nome su questo dispositivo):
 * "2 quote da riscuotere"; per tutti gli altri: "2 quote da pagare".
 */
export function UnpaidBadge({ lunch }: { lunch: Lunch }) {
  const { lunchOrders, canon } = useApp();
  const orders = lunchOrders(lunch.id);
  if (!lunch.payer || !orders.length) return null;
  const me = ls.get("pranzo-nome", "").trim();
  const iCollect = !!me && isPayerName(lunch, me, canon);
  const unpaid = unpaidShares(lunch, orders, canon);
  if (!unpaid.length) {
    // Se ha ordinato solo chi paga non c'è niente da rimborsare: nessuna etichetta.
    const others = peopleOf(orders, canon).some((p) => !isPayerName(lunch, p.name, canon));
    return others ? <span className={pillOpen}>{iCollect ? "Tutto riscosso" : "Tutte le quote pagate"}</span> : null;
  }
  const amount = unpaid.reduce((t, p) => t + sum(p.orders), 0);
  const what = iCollect ? "da riscuotere" : "da pagare";
  return (
    <span className={pillDue}>
      {unpaid.length} {unpaid.length === 1 ? "quota" : "quote"} {what} · {euro(amount)}
    </span>
  );
}
