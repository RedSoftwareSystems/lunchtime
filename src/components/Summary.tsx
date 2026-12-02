import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector, useRestName } from "../state/hooks";
import { selectCanon, selectNameLabel, selectRestaurants } from "../state/selectors";
import type { Lunch, Order } from "../types";
import { aggregate, euro, ls, peopleOf, pieces, restaurantText, sum } from "../utils";
import { CopyButton } from "./CopyButton";
import { PhoneLink } from "./PhoneLink";
import Shares from "./Shares";
import { badge, between, check, code, copyText, cx, empty, emptyTitle, muted, num, panel, row, small, total, totalNum } from "../cls";

/** Riepilogo di un ristorante del pranzo: lista da mandare al ristorante e quote dei colleghi. */
export default function Summary({ lunch, rid, orders }: { lunch: Lunch; rid: string; orders: Order[] }) {
  const { t } = useTranslation();
  const [includeNames, setIncludeNames] = useState(() => ls.get("pranzo-nomi", "0") === "1");
  const canon = useAppSelector(selectCanon);

  if (!orders.length) {
    return (
      <div className={empty}>
        <b className={emptyTitle}>{t("summary.emptyTitle")}</b>
        <p>{t("summary.emptyText")}</p>
      </div>
    );
  }
  const people = peopleOf(orders, canon);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-accent px-[18px] py-4 text-accent-fg">
        <div>
          <div className={small}>{t("summary.header", { people: t("common.people", { count: people.length }), dishes: t("copy.dishes", { count: pieces(orders) }) })}</div>
          <b className="font-display text-[1.8rem] tabular-nums">{euro(sum(orders))}</b>
        </div>
      </div>

      <div className={cx(row, between)}>
        <h2>{t("summary.listTitle")}</h2>
        <label className={check(includeNames)}>
          <input type="checkbox" checked={includeNames} onChange={(e) => { setIncludeNames(e.target.checked); ls.set("pranzo-nomi", e.target.checked ? "1" : "0"); }} />
          {t("summary.includeNames")}
        </label>
      </div>

      <RestaurantSummary lunch={lunch} rid={rid} orders={orders} includeNames={includeNames} />

      <Shares lunch={lunch} rid={rid} people={people} />
    </>
  );
}

function RestaurantSummary({ lunch, rid, orders, includeNames }: { lunch: Lunch; rid: string; orders: Order[]; includeNames: boolean }) {
  const { t } = useTranslation();
  const restaurants = useAppSelector(selectRestaurants);
  const restName = useRestName();
  const nameLabel = useAppSelector(selectNameLabel);
  const preRef = useRef<HTMLPreElement>(null);
  const r = restaurants[rid];
  if (!orders.length) {
    return <div className={panel}><h3>{restName(rid)}</h3><p className={cx(muted, small)}>{t("summary.noOrders")}</p></div>;
  }
  const agg = aggregate(orders, nameLabel);
  const text = restaurantText({ date: lunch.date, restaurant: r, name: restName(rid), agg, includeNames });
  return (
    <div className={panel}>
      <div className={cx(row, between)}>
        <div className="grid gap-0.5">
          <h3>{restName(rid)}</h3>
          {r?.phone && <span className={cx(muted, small)}>{t("common.phone")} <PhoneLink phone={r.phone} /></span>}
        </div>
        <CopyButton text={text} preRef={preRef} />
      </div>
      <div className="grid">
        {agg.map((a) => (
          <div key={a.key} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-baseline gap-2.5 border-t border-dashed border-line py-[7px] first:border-t-0">
            <span className="font-mono font-medium">{a.qty}×</span>
            <span>
              {a.code && <span className={code}>{a.code}</span>} {a.dishName}
              {a.custom && <> <span className={badge}>{t("common.new")}</span></>}
              {includeNames && <span className={cx(muted, small)}> — {a.names.join(", ")}</span>}
            </span>
            <span className={num}>{euro(a.unitPrice * a.qty)}</span>
            {a.notes.length > 0 && (
              <span className="col-[2/-1] text-[0.85rem] text-muted">{a.notes.map((n) => `${n.text}${n.qty > 1 ? ` (×${n.qty})` : ""} – ${n.who}`).join(" · ")}</span>
            )}
          </div>
        ))}
      </div>
      <div className={total}><span>{t("summary.totalFor", { name: restName(rid) })}</span><span className={totalNum}>{euro(sum(orders))}</span></div>
      <pre ref={preRef} className={copyText}>{text}</pre>
    </div>
  );
}
