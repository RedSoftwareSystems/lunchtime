import { useRef, useState } from "react";
import { useApp } from "../App";
import type { Lunch } from "../types";
import { euro, isPaid, isPayerName, lineTotal, ls, peopleText, personKey, resolveColleague, sum, type Person } from "../utils";
import { CopyButton } from "./ui";

/**
 * Quote per collega con il flag "Pagato".
 * Non c'è login: chi paga viene riconosciuto dal nome salvato su questo dispositivo
 * (quello usato per ordinare, o impostato con "Sono io"). È un aiuto, non una protezione.
 */
export default function Shares({ lunch, people, rids }: { lunch: Lunch; people: Person[]; rids: string[] }) {
  const { restName, nameLabel, colleaguesSorted, canWrite, write, canon } = useApp();
  const preRef = useRef<HTMLPreElement>(null);
  const [me, setMe] = useState(() => ls.get("pranzo-nome", ""));
  const iAmPayer = !!lunch.payer && !!me && isPayerName(lunch, resolveColleague(me, colleaguesSorted), canon);
  const canMark = canWrite && iAmPayer;

  const debtors = people.filter((p) => !isPayerName(lunch, p.name, canon));
  const due = debtors.reduce((t, p) => t + sum(p.orders), 0);
  const collected = debtors.filter((p) => isPaid(lunch, p.name, canon)).reduce((t, p) => t + sum(p.orders), 0);

  const setPaid = (p: Person, value: boolean) => {
    const paid = { ...(lunch.paid || {}), [personKey(p.name)]: value };
    write((s) => s.update("lunches", lunch.id, { paid }), value ? `${nameLabel(p.name)}: pagato` : `${nameLabel(p.name)}: da pagare`);
  };

  const iAmIt = () => { if (!lunch.payer) return; ls.set("pranzo-nome", lunch.payer); setMe(lunch.payer); };

  return (
    <div className="panel">
      <div className="row between">
        <div className="stack" style={{ gap: 2 }}>
          <h2>Quota per collega</h2>
          {lunch.payer && debtors.length > 0 && (
            <span className="small muted">{iAmPayer ? <>Riscossi {euro(collected)} su {euro(due)}: mancano {euro(due - collected)}</> : <>Incassati {euro(collected)} su {euro(due)} da rimborsare a {nameLabel(lunch.payer)}</>}</span>
          )}
        </div>
        <CopyButton text={peopleText(lunch, people, nameLabel, canon)} label="Copia quote" preRef={preRef} />
      </div>

      {lunch.payer && canWrite && !iAmPayer && (
        <div className="banner info row between">
          <span>Solo {nameLabel(lunch.payer)}, che paga il pranzo, può segnare le quote come pagate.</span>
          <button type="button" className="btn" onClick={iAmIt}>Sono io</button>
        </div>
      )}
      {!lunch.payer && <p className="small muted">Imposta chi paga per poter segnare le quote pagate.</p>}

      <div className="people">
        {people.map((p) => {
          const payer = isPayerName(lunch, p.name, canon);
          const paid = isPaid(lunch, p.name, canon);
          return (
            <div key={p.name} className={"person" + (paid ? " paid" : "")}>
              <div className="ph"><b>{nameLabel(p.name)}</b><span className="num">{euro(sum(p.orders))}</span></div>
              <ul>
                {p.orders.map((o) => (
                  <li key={o.id}>
                    <span>{o.qty}× {o.dishName}{rids.length > 1 ? ` · ${restName(o.restaurantId)}` : ""}</span>
                    <span className="num">{euro(lineTotal(o))}</span>
                  </li>
                ))}
              </ul>
              {lunch.payer && (
                <div className="paystate">
                  {payer ? <span className="pill sent">Incassa</span>
                    : canMark ? (
                      <label className={"check" + (paid ? " on" : "")}>
                        <input type="checkbox" checked={paid} onChange={(e) => setPaid(p, e.target.checked)} />
                        Pagato
                      </label>
                    ) : <span className={"pill " + (paid ? "open" : "due")}>{paid ? "Pagato" : iAmPayer ? "Da riscuotere" : "Da pagare"}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <pre ref={preRef} className="copytext" hidden>{peopleText(lunch, people, nameLabel, canon)}</pre>
    </div>
  );
}
