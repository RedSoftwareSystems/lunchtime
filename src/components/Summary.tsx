import { useRef, useState } from "react";
import { useApp } from "../App";
import type { Lunch, Order } from "../types";
import { PAYMENT_METHODS, aggregate, euro, ls, peopleOf, pieces, restaurantText, sum } from "../utils";
import { CopyButton, PhoneLink } from "./ui";
import Shares from "./Shares";

export default function Summary({ lunch, orders, rids }: { lunch: Lunch; orders: Order[]; rids: string[] }) {
  const [includeNames, setIncludeNames] = useState(() => ls.get("pranzo-nomi", "0") === "1");
  const { nameLabel, canon } = useApp();

  if (!orders.length) {
    return (
      <div className="panel empty">
        <b>Niente da riepilogare</b>
        <p>Quando ci saranno ordini, qui trovi la lista da mandare a ogni ristorante e la quota di ciascun collega.</p>
      </div>
    );
  }
  const people = peopleOf(orders, canon);
  return (
    <>
      <div className="grand">
        <div>
          <div className="small">Totale pranzo · {people.length} {people.length === 1 ? "persona" : "persone"} · {pieces(orders)} piatti</div>
          <b>{euro(sum(orders))}</b>
        </div>
        {(lunch.payer || !!lunch.paymentMethods?.length) && (
          <div className="payline">
            {lunch.payer && <span>Paga <b>{nameLabel(lunch.payer)}</b></span>}
            {PAYMENT_METHODS.filter((m) => lunch.paymentMethods?.includes(m.id)).map((m) => <span key={m.id} className="method">{m.label}</span>)}
          </div>
        )}
      </div>

      <div className="row between">
        <h2>Liste per la prenotazione</h2>
        <label className={"check" + (includeNames ? " on" : "")}>
          <input type="checkbox" checked={includeNames} onChange={(e) => { setIncludeNames(e.target.checked); ls.set("pranzo-nomi", e.target.checked ? "1" : "0"); }} />
          Includi i nomi
        </label>
      </div>

      {rids.map((rid) => (
        <RestaurantSummary key={rid} lunch={lunch} rid={rid} orders={orders.filter((o) => o.restaurantId === rid)} includeNames={includeNames} />
      ))}

      <Shares lunch={lunch} people={people} rids={rids} />
    </>
  );
}

function RestaurantSummary({ lunch, rid, orders, includeNames }: { lunch: Lunch; rid: string; orders: Order[]; includeNames: boolean }) {
  const { restaurants, restName, nameLabel } = useApp();
  const preRef = useRef<HTMLPreElement>(null);
  const r = restaurants[rid];
  if (!orders.length) {
    return <div className="panel"><h3>{restName(rid)}</h3><p className="muted small">Nessun ordine per questo ristorante.</p></div>;
  }
  const agg = aggregate(orders, nameLabel);
  const text = restaurantText({ date: lunch.date, restaurant: r, name: restName(rid), agg, includeNames });
  return (
    <div className="panel rsum">
      <div className="row between">
        <div className="stack" style={{ gap: 2 }}>
          <h3>{restName(rid)}</h3>
          {r?.phone && <span className="small muted">Tel. <PhoneLink phone={r.phone} /></span>}
        </div>
        <CopyButton text={text} preRef={preRef} />
      </div>
      <div className="slines">
        {agg.map((a) => (
          <div key={a.key} className="sline">
            <span className="qty">{a.qty}×</span>
            <span>
              {a.code && <span className="code">{a.code}</span>} {a.dishName}
              {a.custom && <> <span className="badge">nuovo</span></>}
              {includeNames && <span className="muted small"> — {a.names.join(", ")}</span>}
            </span>
            <span className="num">{euro(a.unitPrice * a.qty)}</span>
            {a.notes.length > 0 && (
              <span className="notes">{a.notes.map((n) => `${n.text}${n.qty > 1 ? ` (×${n.qty})` : ""} – ${n.who}`).join(" · ")}</span>
            )}
          </div>
        ))}
      </div>
      <div className="total"><span>Totale {restName(rid)}</span><span className="num">{euro(sum(orders))}</span></div>
      <pre ref={preRef} className="copytext">{text}</pre>
    </div>
  );
}
