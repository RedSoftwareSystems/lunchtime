import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useAppSelector, useLunchOrders, useRestName, useRestaurantsSorted, useToast, useWrite } from "../state/hooks";
import { selectCanon, selectNameLabel } from "../state/selectors";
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
  const { t } = useTranslation();
  const restaurantsSorted = useRestaurantsSorted();
  if (!restaurantsSorted.length) return <p className={cx(muted, small)}>{t("ui.noRestaurants")}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {restaurantsSorted.map((r) => {
        const on = selected.includes(r.id), isLocked = locked.includes(r.id);
        return (
          <label key={r.id} className={check(on, { locked: isLocked })} title={isLocked ? t("ui.hasOrders") : undefined}>
            <input type="checkbox" className={checkbox} checked={on} disabled={isLocked} onChange={() => onToggle(r.id)} />
            {r.name}
            {!(r.menu || []).length && <span className={cx(muted, small)}>{t("ui.noMenu")}</span>}
          </label>
        );
      })}
    </div>
  );
}

export function StatusPill({ sent }: { sent: boolean }) {
  const { t } = useTranslation();
  return <span className={sent ? pillSent : pillOpen}>{sent ? t("ui.sent") : t("ui.open")}</span>;
}

export function LunchCard({ lunch, onOpen }: { lunch: Lunch; onOpen: () => void }) {
  const { t } = useTranslation();
  const lunchOrders = useLunchOrders();
  const restName = useRestName();
  const nameLabel = useAppSelector(selectNameLabel);
  const canon = useAppSelector(selectCanon);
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
        <b className="font-display text-[1.05rem]">{cap(fmtWeekday(lunch.date))}{lunch.date === todayISO() ? ` · ${t("ui.today")}` : ""}</b>
        <div className={cx(row, "gap-1.5")}>
          {lunchRestIds(lunch, orders).map((id) => <span key={id} className={chip}>{restName(id)}</span>)}
        </div>
        {lunch.payer ? (
          <span className={small}><Trans i18nKey="ui.payTo" values={{ name: nameLabel(lunch.payer) }} components={{ b: <b /> }} />
            {methodsText(lunch.paymentMethods) && <span className={muted}> · {methodsText(lunch.paymentMethods)}</span>}
          </span>
        ) : (
          <span className={cx(muted, small)}>{t("ui.payeeTbd")}</span>
        )}
        <UnpaidBadge lunch={lunch} />
      </div>
      <div className="grid justify-items-end gap-0.5 text-right">
        <StatusPill sent={lunch.status === "inviato"} />
        <span className={num}>{euro(sum(orders))}</span>
        <span className={cx(muted, small)}>{t("common.people", { count: people })}</span>
      </div>
    </button>
  );
}

export function CopyButton({ text, label, preRef }: { text: string; label?: string; preRef?: RefObject<HTMLPreElement> }) {
  const { t } = useTranslation();
  const toast = useToast();
  const fallback = () => {
    const pre = preRef?.current;
    if (pre) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); }
    toast(t("ui.copyFallback"));
  };
  return (
    <button type="button" className={btn} onClick={() => {
      try { navigator.clipboard.writeText(text).then(() => toast(t("ui.copied")), fallback); } catch { fallback(); }
    }}>{label ?? t("ui.copyText")}</button>
  );
}

/** Numero da chiamare: link per telefonare (da telefono) + copia; il numero resta selezionabile. */
export function PhoneLink({ phone }: { phone: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const tel = phone.replace(/[^\d+]/g, "");
  return (
    <span className="inline-flex items-center gap-0.5">
      <a className={cx(mono, "text-[0.95rem] font-medium text-accent no-underline hover:underline")} href={`tel:${tel}`}>{phone}</a>
      <button type="button" className={btnSmall} onClick={() => {
        try { navigator.clipboard.writeText(phone).then(() => toast(t("ui.phoneCopied")), () => toast(t("ui.phoneCopyUnavailable"))); }
        catch { toast(t("ui.phoneCopyUnavailable")); }
      }}>{t("common.copy")}</button>
    </span>
  );
}

/** Crea un ristorante (nome + telefono facoltativo, senza menu) e restituisce il suo id a onAdded. */
export function QuickAddRestaurant({ onAdded }: { onAdded: (id: string, name: string) => void }) {
  const { t } = useTranslation();
  const write = useWrite();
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
      <input value={name} placeholder={t("ui.newRestaurant")} aria-label={t("ui.newRestaurantName")} className={cx(field, "min-w-[170px] flex-[2]")}
        onChange={(e) => setName(e.target.value)} onKeyDown={onKey} />
      <input value={phone} type="tel" placeholder={t("ui.phoneOptional")} aria-label={t("ui.phoneToOrder")} className={cx(field, mono, "min-w-[150px] flex-1")}
        onChange={(e) => setPhone(e.target.value)} onKeyDown={onKey} />
      <button type="button" className={btn} onClick={add} disabled={!name.trim()}>{t("common.add")}</button>
    </div>
  );
}

/**
 * Quote ancora aperte. Per chi incassa (riconosciuto dal nome su questo dispositivo):
 * "2 quote da riscuotere"; per tutti gli altri: "2 quote da pagare".
 */
export function UnpaidBadge({ lunch }: { lunch: Lunch }) {
  const { t } = useTranslation();
  const lunchOrders = useLunchOrders();
  const canon = useAppSelector(selectCanon);
  const orders = lunchOrders(lunch.id);
  if (!lunch.payer || !orders.length) return null;
  const me = ls.get("pranzo-nome", "").trim();
  const iCollect = !!me && isPayerName(lunch, me, canon);
  const unpaid = unpaidShares(lunch, orders, canon);
  if (!unpaid.length) {
    // Se ha ordinato solo chi paga non c'è niente da rimborsare: nessuna etichetta.
    const others = peopleOf(orders, canon).some((p) => !isPayerName(lunch, p.name, canon));
    return others ? <span className={pillOpen}>{iCollect ? t("ui.allCollected") : t("ui.allPaid")}</span> : null;
  }
  const amount = unpaid.reduce((t, p) => t + sum(p.orders), 0);
  const opts = { count: unpaid.length, amount: euro(amount) };
  return <span className={pillDue}>{iCollect ? t("ui.unpaidToCollect", opts) : t("ui.unpaidToPay", opts)}</span>;
}
