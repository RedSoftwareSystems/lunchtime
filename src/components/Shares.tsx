import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector, useCanWrite, useColleaguesSorted, useRestName, useWrite } from "../state/hooks";
import { selectCanon, selectNameLabel } from "../state/selectors";
import type { Lunch } from "../types";
import { euro, isPaid, isPayerName, lineTotal, ls, payerLinks, peopleText, personKey, resolveColleague, sum, type Person } from "../utils";
import { CopyButton } from "./ui";
import { bannerInfo, between, btn, check, copyText, cx, muted, num, panel, pillDue, pillOpen, pillSent, row, small } from "../cls";

/**
 * Quote per collega con il flag "Pagato".
 * Non c'è login: chi paga viene riconosciuto dal nome salvato su questo dispositivo
 * (quello usato per ordinare, o impostato con "Sono io"). È un aiuto, non una protezione.
 */
export default function Shares({ lunch, people, rids }: { lunch: Lunch; people: Person[]; rids: string[] }) {
  const { t } = useTranslation();
  const restName = useRestName();
  const nameLabel = useAppSelector(selectNameLabel);
  const colleaguesSorted = useColleaguesSorted();
  const canWrite = useCanWrite();
  const write = useWrite();
  const canon = useAppSelector(selectCanon);
  const preRef = useRef<HTMLPreElement>(null);
  const [me, setMe] = useState(() => ls.get("pranzo-nome", ""));
  const iAmPayer = !!lunch.payer && !!me && isPayerName(lunch, resolveColleague(me, colleaguesSorted), canon);
  const canMark = canWrite && iAmPayer;

  const debtors = people.filter((p) => !isPayerName(lunch, p.name, canon));
  const due = debtors.reduce((t, p) => t + sum(p.orders), 0);
  const collected = debtors.filter((p) => isPaid(lunch, p.name, canon)).reduce((t, p) => t + sum(p.orders), 0);

  const setPaid = (p: Person, value: boolean) => {
    const paid = { ...(lunch.paid || {}), [personKey(p.name)]: value };
    write((s) => s.update("lunches", lunch.id, { paid }), t(value ? "shares.markedPaid" : "shares.markedUnpaid", { name: nameLabel(p.name) }));
  };

  const iAmIt = () => { if (!lunch.payer) return; ls.set("pranzo-nome", lunch.payer); setMe(lunch.payer); };

  return (
    <div className={panel}>
      <div className={cx(row, between)}>
        <div className="grid gap-0.5">
          <h2>{t("shares.title")}</h2>
          {lunch.payer && debtors.length > 0 && (
            <span className={cx(muted, small)}>{iAmPayer ? t("shares.collectedPayer", { collected: euro(collected), due: euro(due), missing: euro(due - collected) }) : t("shares.collectedOther", { collected: euro(collected), due: euro(due), name: nameLabel(lunch.payer) })}</span>
          )}
        </div>
        <CopyButton text={peopleText(lunch, people, nameLabel, canon, payerLinks(lunch, colleaguesSorted))} label={t("shares.copy")} preRef={preRef} />
      </div>

      {lunch.payer && canWrite && !iAmPayer && (
        <div className={cx(bannerInfo, row, between)}>
          <span>{t("shares.onlyPayer", { name: nameLabel(lunch.payer) })}</span>
          <button type="button" className={btn} onClick={iAmIt}>{t("shares.iAmIt")}</button>
        </div>
      )}
      {!lunch.payer && <p className={cx(muted, small)}>{t("shares.setPayerFirst")}</p>}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-2.5">
        {people.map((p) => {
          const payer = isPayerName(lunch, p.name, canon);
          const paid = isPaid(lunch, p.name, canon);
          return (
            <div key={p.name} className={cx("grid content-start gap-1.5 rounded-[10px] border border-line px-3.5 py-3", paid && "bg-surface-2")}>
              <div className="flex items-baseline justify-between gap-2"><b className="font-display">{nameLabel(p.name)}</b><span className={cx(num, "font-semibold", paid && "text-muted line-through")}>{euro(sum(p.orders))}</span></div>
              <ul className="m-0 grid list-none gap-0.5 p-0 text-[0.88rem] text-muted">
                {p.orders.map((o) => (
                  <li key={o.id} className="flex justify-between gap-2">
                    <span>{o.qty}× {o.dishName}{rids.length > 1 ? ` · ${restName(o.restaurantId)}` : ""}</span>
                    <span className={num}>{euro(lineTotal(o))}</span>
                  </li>
                ))}
              </ul>
              {lunch.payer && (
                <div className="mt-0.5 flex justify-end border-t border-dashed border-line pt-1">
                  {payer ? <span className={pillSent}>{t("shares.collects")}</span>
                    : canMark ? (
                      <label className={check(paid, { compact: true })}>
                        <input type="checkbox" checked={paid} onChange={(e) => setPaid(p, e.target.checked)} />
                        {t("shares.paid")}
                      </label>
                    ) : <span className={paid ? pillOpen : pillDue}>{paid ? t("shares.paid") : iAmPayer ? t("shares.toCollect") : t("shares.toPay")}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <pre ref={preRef} className={copyText} hidden>{peopleText(lunch, people, nameLabel, canon, payerLinks(lunch, colleaguesSorted))}</pre>
    </div>
  );
}
