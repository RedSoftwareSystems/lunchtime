import { useMemo, useRef, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector, useColleaguesSorted, useRestName, useWrite } from "../state/hooks";
import { selectNameLabel, selectOrders, selectRestaurants } from "../state/selectors";
import type { Lunch, MenuItem, Order } from "../types";
import { byCode, codeKey, colleagueOptions, euro, ls, parsePrice, priceInput, resolveColleague } from "../utils";
import Combobox, { type ComboOption } from "./Combobox";
import { badge, between, btnGhost, btnPrimary, code as codeCls, cx, err, fieldLabel, mono, muted, num, panel, req, row, small } from "../cls";

export interface OrderDraft {
  editingId: string | null;
  colleague: string;
  rid: string;
  code: string;
  /** solo per un codice nuovo, che verrà aggiunto al menu */
  dish: string;
  price: string;
  qty: string;
  note: string;
  error: string;
}

export function blankOrder(rids: string[], keep: { colleague?: string; rid?: string } = {}): OrderDraft {
  return {
    editingId: null,
    colleague: keep.colleague ?? ls.get("pranzo-nome", ""),
    rid: keep.rid ?? rids[0] ?? "",
    code: "", dish: "", price: "", qty: "1", note: "", error: "",
  };
}
export function orderToDraft(o: Order): OrderDraft {
  return {
    editingId: o.id, colleague: o.colleague, rid: o.restaurantId, code: o.code || "",
    dish: o.dishName, price: priceInput(o.unitPrice),
    qty: String(o.qty), note: o.note || "", error: "",
  };
}

interface Props {
  lunch: Lunch;
  rids: string[];
  draft: OrderDraft;
  setDraft: Dispatch<SetStateAction<OrderDraft>>;
}

const wide = "col-span-2 max-[680px]:col-span-full";
const lookup = "col-span-full flex flex-wrap items-center gap-2.5 rounded-lg bg-surface-2 px-3 py-2 text-[0.9rem]";

export default function OrderForm({ lunch, rids, draft: d, setDraft }: Props) {
  const { t } = useTranslation();
  const restaurants = useAppSelector(selectRestaurants);
  const restName = useRestName();
  const colleaguesSorted = useColleaguesSorted();
  const orders = useAppSelector(selectOrders);
  const write = useWrite();
  const nameLabel = useAppSelector(selectNameLabel);
  const codeRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<OrderDraft>) => setDraft((x) => ({ ...x, ...patch, error: "" }));
  const rid = rids.includes(d.rid) ? d.rid : rids[0] || "";
  const rest = restaurants[rid];
  const menu = rest?.menu || [];
  const code = d.code.trim();
  const found = code ? menu.find((m) => codeKey(m.code) === codeKey(code)) : undefined;
  const isNew = !!code && !found;
  const qtyNum = parseInt(d.qty, 10) || 0;

  const colleagueOpts = useMemo<ComboOption[]>(
    () => colleagueOptions(colleaguesSorted),
    [colleaguesSorted],
  );
  const codeOptions = useMemo<ComboOption[]>(
    () => [...menu].sort(byCode).map((m) => ({ value: m.code, label: m.name, hint: euro(m.price) })),
    [menu],
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const colleague = resolveColleague(d.colleague, colleaguesSorted);
    const qty = parseInt(d.qty, 10);
    let dishName = "", unitPrice: number | null = null, error = "";
    if (!colleague) error = t("order.errNoColleague");
    else if (!rid) error = t("order.errNoRestaurant");
    else if (!code) error = t("order.errNoCode");
    else if (!(qty >= 1 && qty <= 99)) error = t("order.errQty");
    else if (found) { dishName = found.name; unitPrice = found.price; }
    else {
      dishName = d.dish.trim();
      unitPrice = parsePrice(d.price);
      if (!dishName) error = t("order.errNewNoDish", { code });
      else if (unitPrice == null) error = t("order.errNewNoPrice", { code, example: priceInput(750) });
    }
    if (error || unitPrice == null) return setDraft((x) => ({ ...x, error }));

    const prev = d.editingId ? orders[d.editingId] : null;
    const doc = {
      lunchId: lunch.id, restaurantId: rid, colleague, code, dishName, unitPrice, qty,
      custom: isNew, note: d.note.trim(), createdAt: prev?.createdAt || Date.now(),
    };
    const price = unitPrice;
    ls.set("pranzo-nome", colleague);
    const ok = await write(async (s) => {
      if (isNew && rest) {
        // Il nuovo codice entra nel menu del ristorante, così la prossima volta basta sceglierlo.
        const newItem: MenuItem = { code, name: dishName, price };
        const { id: _id, ...restData } = rest;
        await s.set("restaurants", rid, { ...restData, menu: [...menu, newItem] });
      }
      await s.set("orders", d.editingId || s.newId("orders"), doc);
    }, isNew ? t("order.addedWithCode", { code, restaurant: restName(rid) }) : d.editingId ? t("order.updated") : t("order.added"));
    if (ok) { setDraft(blankOrder(rids, { colleague, rid })); codeRef.current?.focus(); }
  };

  return (
    <form className={panel} onSubmit={submit} autoComplete="off">
      <div className={cx(row, between)}>
        <h2>{d.editingId ? t("order.editTitle") : t("order.addTitle")}</h2>
        {d.editingId && <button type="button" className={btnGhost} onClick={() => setDraft(blankOrder(rids, { colleague: d.colleague, rid }))}>{t("order.cancelEdit")}</button>}
      </div>
      <div className="grid grid-cols-[1.3fr_1.3fr_1fr_0.6fr] items-end gap-3 max-[680px]:grid-cols-2">
        <label className={fieldLabel}><span>{t("order.colleague")}<span className={req} aria-hidden>*</span></span>
          <Combobox value={nameLabel(d.colleague)} onChange={(v) => set({ colleague: v })} options={colleagueOpts}
            placeholder={t("order.colleaguePlaceholder")} aria-label={t("order.colleague")}
            emptyText={colleagueOpts.length ? t("common.notListed") : t("order.noColleagues")} />
        </label>
        {/* Nel dettaglio del pranzo il ristorante è quello della tab: la tendina serve solo se ce n'è più d'uno. */}
        {rids.length > 1 ? (
          <label className={fieldLabel}>{t("order.restaurant")}
            <select value={rid} onChange={(e) => set({ rid: e.target.value })}>
              {rids.map((id) => <option key={id} value={id}>{restName(id)}</option>)}
            </select>
          </label>
        ) : <div className="max-[680px]:hidden" />}
        <label className={fieldLabel}><span>{t("order.code")}<span className={req} aria-hidden>*</span></span>
          <Combobox value={d.code} onChange={(v) => set({ code: v })} options={codeOptions}
            inputRef={codeRef} inputClassName={mono} valueClassName={codeCls} aria-label={t("order.code")}
            placeholder={menu.length ? t("order.chooseOrWrite") : t("order.writeCode")}
            emptyText={code ? t("order.newCodeHint") : t("order.emptyMenu")} />
        </label>
        <label className={fieldLabel}>{t("order.qty")}
          <input type="number" min="1" max="99" inputMode="numeric" value={d.qty} onChange={(e) => set({ qty: e.target.value })} />
        </label>

        {found ? (
          <div className={lookup}>
            <span className={codeCls}>{found.code}</span><b>{found.name}</b><span className={num}>{euro(found.price)}</span>
            {qtyNum > 1 && <span className={cx(muted, num)}>= {euro(found.price * qtyNum)}</span>}
          </div>
        ) : isNew ? (
          <div className={lookup}>
            <span className={badge}>{t("order.newCode")}</span>
            <span className={cx(muted, small)}>{t("order.newCodeText", { code, restaurant: rest?.name || t("order.thisRestaurant") })}</span>
          </div>
        ) : (
          <div className={lookup}>
            <span className={cx(muted, small)}>
              {menu.length ? t("order.pickFromMenu", { restaurant: rest?.name, count: menu.length })
                : t("order.noMenuYet", { restaurant: rest?.name || t("order.thisRestaurantCap") })}
            </span>
          </div>
        )}

        {isNew && (
          <label className={cx(fieldLabel, wide)}><span>{t("order.dish")}<span className={req} aria-hidden>*</span></span>
            <input value={d.dish} placeholder={t("order.dishPlaceholder")} onChange={(e) => set({ dish: e.target.value })} />
          </label>
        )}
        {isNew && (
          <label className={fieldLabel}><span>{t("order.unitPrice")}<span className={req} aria-hidden>*</span></span>
            <input className={mono} inputMode="decimal" value={d.price} placeholder={priceInput(0)} onChange={(e) => set({ price: e.target.value })} />
          </label>
        )}
        <label className={cx(fieldLabel, !isNew && wide)}>{t("order.note")}
          <input value={d.note} placeholder={t("order.notePlaceholder")} onChange={(e) => set({ note: e.target.value })} />
        </label>

        <div className={cx(row, "col-span-full")}>
          <button className={btnPrimary} type="submit">{d.editingId ? t("order.saveChanges") : t("order.addToOrder")}</button>
          {d.error && <span className={err}>{d.error}</span>}
        </div>
      </div>
    </form>
  );
}
