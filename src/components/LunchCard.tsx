import { Trans, useTranslation } from "react-i18next";
import { useAppSelector, useLunchOrders, useRestName } from "../state/hooks";
import { selectCanon, selectNameLabel } from "../state/selectors";
import type { Lunch } from "../types";
import { euro, fmtDay, fmtMon, fmtWeekday, cap, todayISO, lunchRestIds, paymentFor, peopleOf, sum, methodsText } from "../utils";
import { chip, cx, muted, num, row, small } from "../cls";
import { StatusPill } from "./StatusPill";
import { UnpaidBadge } from "./UnpaidBadge";

export function LunchCard({ lunch, onOpen }: { lunch: Lunch; onOpen: () => void }) {
  const { t } = useTranslation();
  const lunchOrders = useLunchOrders();
  const restName = useRestName();
  const nameLabel = useAppSelector(selectNameLabel);
  const canon = useAppSelector(selectCanon);
  const orders = lunchOrders(lunch.id);
  const people = peopleOf(orders, canon).length;
  const rids = lunchRestIds(lunch, orders);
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
          {rids.map((id) => <span key={id} className={chip}>{restName(id)}</span>)}
        </div>
        {rids.map((id) => {
          const pay = paymentFor(lunch, id);
          // Con più ristoranti ogni riga dice a quale si riferisce.
          const prefix = rids.length > 1 ? `${restName(id)}: ` : "";
          return pay.payer ? (
            <span key={id} className={small}>{prefix}<Trans i18nKey="ui.payTo" values={{ name: nameLabel(pay.payer) }} components={{ b: <b /> }} />
              {methodsText(pay.paymentMethods) && <span className={muted}> · {methodsText(pay.paymentMethods)}</span>}
            </span>
          ) : (
            <span key={id} className={cx(muted, small)}>{prefix}{t("ui.payeeTbd")}</span>
          );
        })}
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
