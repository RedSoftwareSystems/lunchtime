import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useAppSelector, useCanWrite, useLunchOrders, useNavigation, useRestName, useWrite } from "../state/hooks";
import { selectLunches, selectNameLabel, selectRestaurants } from "../state/selectors";
import type { LunchSub } from "../state/uiSlice";
import type { Lunch, Order } from "../types";
import { cap, fmtDateLong, lunchRestIds, paymentFor, todayISO } from "../utils";
import { ConfirmButton } from "./ConfirmButton";
import { PhoneLink } from "./PhoneLink";
import { QuickAddRestaurant } from "./QuickAddRestaurant";
import { RestaurantChecks } from "./RestaurantChecks";
import { StatusPill } from "./StatusPill";
import { UnpaidBadge } from "./UnpaidBadge";
import OrderForm, { blankOrder, orderToDraft } from "./OrderForm";
import OrderList from "./OrderList";
import Summary from "./Summary";
import { MethodChips, PaymentEditor } from "./Payment";
import { bannerInfo, between, btn, btnPrimary, cx, link, method, muted, panel, payline, row, sectionLabel, small } from "../cls";

const subtabCls = (active: boolean) => cx(
  "-mb-px border-b-2 py-2 text-[0.95rem] font-semibold",
  active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
);

/** Tab dei ristoranti: pillole, per distinguerle dalle sotto-tab Ordini/Riepilogo. */
const restTabCls = (active: boolean) => cx(
  "rounded-full border px-3.5 py-1.5 text-[0.9rem] font-semibold",
  active ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg hover:border-accent",
);

export default function LunchDetail({ lunch, initialSub, initialRid }: { lunch: Lunch; initialSub?: LunchSub; initialRid?: string }) {
  const { t } = useTranslation();
  const lunchOrders = useLunchOrders();
  const restName = useRestName();
  const restaurants = useAppSelector(selectRestaurants);
  const lunches = useAppSelector(selectLunches);
  const canWrite = useCanWrite();
  const write = useWrite();
  const nameLabel = useAppSelector(selectNameLabel);
  const { closeLunch } = useNavigation();
  const [sub, setSub] = useState<LunchSub>(initialSub || "ordini");
  const [editRests, setEditRests] = useState(false);
  const [editPayRid, setEditPayRid] = useState<string | null>(null);
  const orders = lunchOrders(lunch.id);
  const rids = lunchRestIds(lunch, orders);
  const sent = lunch.status === "inviato";
  // A sent lunch can be reopened only until the end of its own day, and only if no other lunch is open that day.
  const otherOpen = Object.values(lunches).some((l) => l.id !== lunch.id && l.date === lunch.date && l.status !== "inviato");
  const canReopen = lunch.date >= todayISO() && !otherOpen;
  const usedRids = [...new Set(orders.map((o) => o.restaurantId))];
  // Ristorante della tab: se viene tolto dal pranzo si torna al primo.
  const [ridSel, setRidSel] = useState(() => initialRid && rids.includes(initialRid) ? initialRid : rids[0] ?? "");
  const rid = rids.includes(ridSel) ? ridSel : rids[0] ?? "";
  const ridOrders = orders.filter((o) => o.restaurantId === rid);
  const pay = paymentFor(lunch, rid);
  const [draft, setDraft] = useState(() => blankOrder([rid]));
  const selectRest = (id: string) => {
    setRidSel(id);
    setEditPayRid(null);
    // Un ordine in modifica appartiene alla tab che si lascia: la modifica si annulla.
    setDraft((d) => blankOrder([id], { colleague: d.colleague }));
  };

  const toggleRest = (id: string) => {
    const cur = lunch.restaurantIds || [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (!next.length) return;
    write((s) => s.update("lunches", lunch.id, { restaurantIds: next }));
  };

  const removeLunch = () => write(async (s) => {
    for (const o of orders) await s.del("orders", o.id);
    await s.del("lunches", lunch.id);
  }, t("lunch.deleted")).then((ok) => ok && closeLunch("pranzi"));

  return (
    <>
      <div className="grid gap-2.5">
        <button className={cx(link, "justify-self-start")} onClick={() => closeLunch(sent ? "storico" : "pranzi")}>
          {sent ? t("lunch.backHistory") : t("lunch.backAll")}
        </button>
        <div className={cx(row, between)}>
          <div className="grid gap-1.5">
            <div className={row}><h1>{cap(fmtDateLong(lunch.date))}</h1><StatusPill sent={sent} /><UnpaidBadge lunch={lunch} /></div>
            <span className={muted}>{t("lunch.openedBy", { name: lunch.openedBy || "—" })}</span>
          </div>
          {canWrite && (
            <div className={row}>
              {!sent && <button className={btn} onClick={() => setEditRests((v) => !v)}>{editRests ? t("common.done") : t("lunch.addRestaurant")}</button>}
              {(!sent || canReopen) && (
                <button className={sent ? btn : btnPrimary}
                  onClick={() => write((s) => s.update("lunches", lunch.id, { status: sent ? "aperto" : "inviato" }), sent ? t("lunch.reopened") : t("lunch.markedSent"))}>
                  {sent ? t("lunch.reopen") : t("lunch.markSent")}
                </button>
              )}
              <ConfirmButton label={t("common.delete")} armedLabel={t("lunch.confirmDelete")} onConfirm={removeLunch} />
            </div>
          )}
        </div>
        {editRests && !sent ? (
          <div className={panel}>
            <h3>{t("lunch.restaurantsTitle")}</h3>
            <span className={cx(muted, small)}>{t("lunch.restaurantsHint")}</span>
            <RestaurantChecks selected={lunch.restaurantIds || []} onToggle={toggleRest} locked={usedRids} />
            <span className={sectionLabel}>{t("lunch.notListed")}</span>
            <QuickAddRestaurant onAdded={(id, name) => write((s) => s.update("lunches", lunch.id, { restaurantIds: [...(lunch.restaurantIds || []), id] }), t("lunch.addedToLunch", { name }))} />
            <div className={row}><button type="button" className={btnPrimary} onClick={() => setEditRests(false)}>{t("common.done")}</button></div>
          </div>
        ) : (
          <div className="grid gap-1.5 rounded-[10px] border border-line bg-surface px-3.5 py-2.5">
            <div className={cx(row, between)}>
              <span className={sectionLabel}>{t("lunch.toCall")}</span>
              {canWrite && !sent && <button className={link} onClick={() => setEditRests(true)}>{t("lunch.addRestaurantLink")}</button>}
            </div>
            {rids.map((id) => (
              <div key={id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <b>{restName(id)}</b>
                {restaurants[id]?.phone ? <PhoneLink phone={restaurants[id].phone} />
                  : <span className={cx(muted, small)}>{t("lunch.noPhone")}</span>}
                {restaurants[id]?.notes && <span className={cx(muted, small)}>{restaurants[id].notes}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("lunch.restaurantTabs")}>
        {rids.map((id) => {
          const n = orders.filter((o) => o.restaurantId === id).length;
          return (
            <button key={id} role="tab" aria-selected={id === rid} className={restTabCls(id === rid)} onClick={() => selectRest(id)}>
              {restName(id)}{n > 0 && <span className="ml-1.5 font-normal opacity-80">{n}</span>}
            </button>
          );
        })}
      </div>

      {/* Chi paga il ristorante della tab */}
      {rid && (
        <div className={payline}>
          {pay.payer ? <span><Trans i18nKey="common.pays" values={{ name: nameLabel(pay.payer) }} components={{ b: <b /> }} /></span> : <span className={muted}>{t("lunch.payerTbd")}</span>}
          <MethodChips pay={pay} className={method} />
          {canWrite && editPayRid !== rid && <button className={link} onClick={() => setEditPayRid(rid)}>{pay.payer || pay.paymentMethods?.length ? t("lunch.editPayment") : t("lunch.setPayment")}</button>}
        </div>
      )}
      {rid && editPayRid === rid && <PaymentEditor key={rid} lunch={lunch} rid={rid} title={restName(rid)} onClose={() => setEditPayRid(null)} />}

      <div className="flex gap-[18px] border-b border-line" role="tablist">
        <button className={subtabCls(sub === "ordini")} aria-current={sub === "ordini" ? "page" : undefined} onClick={() => setSub("ordini")}>{t("lunch.ordersTab", { count: ridOrders.length })}</button>
        <button className={subtabCls(sub === "riepilogo")} aria-current={sub === "riepilogo" ? "page" : undefined} onClick={() => setSub("riepilogo")}>{t("lunch.summaryTab")}</button>
      </div>

      {sub === "ordini" ? (
        <>
          {sent ? <div className={bannerInfo}>{canReopen ? t("lunch.sentBanner") : otherOpen ? t("lunch.otherOpenBanner") : t("lunch.closedBanner")}</div>
            : canWrite && rid && <OrderForm key={rid} lunch={lunch} rids={[rid]} draft={draft} setDraft={setDraft} />}
          <OrderList orders={ridOrders} editable={canWrite && !sent} editingId={draft.editingId}
            onEdit={(o: Order) => { setDraft(orderToDraft(o)); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        </>
      ) : <Summary key={rid} lunch={lunch} rid={rid} orders={ridOrders} />}
    </>
  );
}
