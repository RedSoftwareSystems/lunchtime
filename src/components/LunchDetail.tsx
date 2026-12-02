import { useState } from "react";
import { useApp, type LunchSub } from "../App";
import type { Lunch, Order } from "../types";
import { cap, fmtDateLong, lunchRestIds } from "../utils";
import { ConfirmButton, PhoneLink, QuickAddRestaurant, RestaurantChecks, StatusPill, UnpaidBadge } from "./ui";
import OrderForm, { blankOrder, orderToDraft } from "./OrderForm";
import OrderList from "./OrderList";
import Summary from "./Summary";
import { PaymentEditor } from "./Payment";
import { PAYMENT_METHODS } from "../utils";
import { bannerInfo, between, btn, btnPrimary, cx, link, method, muted, panel, payline, row, sectionLabel, small } from "../cls";

const subtabCls = (active: boolean) => cx(
  "-mb-px border-b-2 py-2 text-[0.95rem] font-semibold",
  active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
);

export default function LunchDetail({ lunch, initialSub }: { lunch: Lunch; initialSub?: LunchSub }) {
  const { lunchOrders, restName, restaurants, canWrite, write, closeLunch, nameLabel } = useApp();
  const [sub, setSub] = useState<LunchSub>(initialSub || "ordini");
  const [editRests, setEditRests] = useState(false);
  const [editPay, setEditPay] = useState(false);
  const orders = lunchOrders(lunch.id);
  const rids = lunchRestIds(lunch, orders);
  const sent = lunch.status === "inviato";
  const usedRids = [...new Set(orders.map((o) => o.restaurantId))];
  const [draft, setDraft] = useState(() => blankOrder(rids));

  const toggleRest = (id: string) => {
    const cur = lunch.restaurantIds || [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (!next.length) return;
    write((s) => s.update("lunches", lunch.id, { restaurantIds: next }));
  };

  const removeLunch = () => write(async (s) => {
    for (const o of orders) await s.del("orders", o.id);
    await s.del("lunches", lunch.id);
  }, "Pranzo eliminato").then((ok) => ok && closeLunch("pranzi"));

  return (
    <>
      <div className="grid gap-2.5">
        <button className={cx(link, "justify-self-start")} onClick={() => closeLunch(sent ? "storico" : "pranzi")}>
          {sent ? "← Storico" : "← Tutti i pranzi"}
        </button>
        <div className={cx(row, between)}>
          <div className="grid gap-1.5">
            <div className={row}><h1>{cap(fmtDateLong(lunch.date))}</h1><StatusPill sent={sent} /><UnpaidBadge lunch={lunch} /></div>
            <span className={muted}>Aperto da {lunch.openedBy || "—"}</span>
            <div className={payline}>
              {lunch.payer ? <span>Paga <b>{nameLabel(lunch.payer)}</b></span> : <span className={muted}>Chi paga: da decidere</span>}
              {PAYMENT_METHODS.filter((m) => lunch.paymentMethods?.includes(m.id)).map((m) => <span key={m.id} className={method}>{m.label}</span>)}
              {canWrite && !editPay && <button className={link} onClick={() => setEditPay(true)}>{lunch.payer || lunch.paymentMethods?.length ? "Modifica pagamento" : "Imposta pagamento"}</button>}
            </div>
          </div>
          {canWrite && (
            <div className={row}>
              {!sent && <button className={btn} onClick={() => setEditRests((v) => !v)}>{editRests ? "Fatto" : "Aggiungi ristorante"}</button>}
              <button className={sent ? btn : btnPrimary}
                onClick={() => write((s) => s.update("lunches", lunch.id, { status: sent ? "aperto" : "inviato" }), sent ? "Pranzo riaperto" : "Segnato come inviato")}>
                {sent ? "Riapri" : "Segna come inviato"}
              </button>
              <ConfirmButton label="Elimina" armedLabel="Conferma eliminazione" onConfirm={removeLunch} />
            </div>
          )}
        </div>
        {editPay && <PaymentEditor lunch={lunch} onClose={() => setEditPay(false)} />}
        {editRests && !sent ? (
          <div className={panel}>
            <h3>Ristoranti del pranzo</h3>
            <span className={cx(muted, small)}>Spunta per aggiungere o togliere. Quelli con ordini non si possono togliere.</span>
            <RestaurantChecks selected={lunch.restaurantIds || []} onToggle={toggleRest} locked={usedRids} />
            <span className={sectionLabel}>Non è in elenco? Crealo e aggiungilo al pranzo</span>
            <QuickAddRestaurant onAdded={(id, name) => write((s) => s.update("lunches", lunch.id, { restaurantIds: [...(lunch.restaurantIds || []), id] }), `${name} aggiunto al pranzo`)} />
            <div className={row}><button type="button" className={btnPrimary} onClick={() => setEditRests(false)}>Fatto</button></div>
          </div>
        ) : (
          <div className="grid gap-1.5 rounded-[10px] border border-line bg-surface px-3.5 py-2.5">
            <div className={cx(row, between)}>
              <span className={sectionLabel}>Da chiamare per ordinare</span>
              {canWrite && !sent && <button className={link} onClick={() => setEditRests(true)}>+ Aggiungi ristorante</button>}
            </div>
            {rids.map((id) => (
              <div key={id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <b>{restName(id)}</b>
                {restaurants[id]?.phone ? <PhoneLink phone={restaurants[id].phone} />
                  : <span className={cx(muted, small)}>Nessun numero: aggiungilo in Ristoranti</span>}
                {restaurants[id]?.notes && <span className={cx(muted, small)}>{restaurants[id].notes}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-[18px] border-b border-line" role="tablist">
        <button className={subtabCls(sub === "ordini")} aria-current={sub === "ordini" ? "page" : undefined} onClick={() => setSub("ordini")}>Ordini ({orders.length})</button>
        <button className={subtabCls(sub === "riepilogo")} aria-current={sub === "riepilogo" ? "page" : undefined} onClick={() => setSub("riepilogo")}>Riepilogo e totali</button>
      </div>

      {sub === "ordini" ? (
        <>
          {sent ? <div className={bannerInfo}>Questo pranzo è segnato come inviato: per aggiungere o cambiare ordini, riaprilo.</div>
            : canWrite && <OrderForm lunch={lunch} rids={rids} draft={draft} setDraft={setDraft} />}
          <OrderList orders={orders} multi={rids.length > 1} editable={canWrite && !sent} editingId={draft.editingId}
            onEdit={(o: Order) => { setDraft(orderToDraft(o)); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        </>
      ) : <Summary lunch={lunch} orders={orders} rids={rids} />}
    </>
  );
}
