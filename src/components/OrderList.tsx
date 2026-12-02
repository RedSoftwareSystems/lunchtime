import { useTranslation } from "react-i18next";
import { useAppSelector, useRestName, useWrite } from "../state/hooks";
import { selectNameLabel } from "../state/selectors";
import type { Order } from "../types";
import { euro, lineTotal, sum } from "../utils";
import { ConfirmButton } from "./ui";
import { badge, btnGhost, code, cx, empty, emptyTitle, muted, num, panel, small, tableHead, total, totalNum } from "../cls";

interface Props {
  orders: Order[];
  multi: boolean;
  editable: boolean;
  editingId: string | null;
  onEdit: (o: Order) => void;
}

/** Ogni riga è una griglia a sé: l'ultima colonna (Modifica/Elimina) ha larghezza fissa così le colonne restano allineate. */
const orow = "grid grid-cols-[minmax(90px,1fr)_minmax(0,2.4fr)_48px_90px_176px] items-center gap-2.5 border-t border-line py-2.5 first:border-t-0 max-[600px]:grid-cols-[1fr_auto]";

export default function OrderList({ orders, multi, editable, editingId, onEdit }: Props) {
  const { t } = useTranslation();
  const restName = useRestName();
  const write = useWrite();
  const nameLabel = useAppSelector(selectNameLabel);
  if (!orders.length) {
    return (
      <div className={empty}>
        <b className={emptyTitle}>{t("order.emptyTitle")}</b>
        <p>{t("order.emptyText")}</p>
      </div>
    );
  }
  return (
    <div className={panel}>
      <div className="grid">
        <div className={cx(orow, tableHead, "pt-0 max-[600px]:hidden")}><span>{t("order.colleague")}</span><span>{t("order.dish")}</span><span className="text-right">{t("order.qtyShort")}</span><span className="text-right">{t("order.amount")}</span><span /></div>
        {orders.map((o) => {
          const sub = [multi ? restName(o.restaurantId) : null, o.note ? t("order.noteValue", { note: o.note }) : null].filter(Boolean).join(" · ");
          return (
            <div key={o.id} className={cx(orow, editingId === o.id && "-mx-2 rounded-lg bg-accent-soft px-2")}>
              <span className="max-[600px]:col-span-full max-[600px]:font-semibold">{nameLabel(o.colleague)}</span>
              <div className="grid min-w-0 gap-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {o.code && <span className={code}>{o.code}</span>}
                  <span>{o.dishName}</span>
                  {o.custom && <span className={badge}>{t("common.new")}</span>}
                </div>
                {sub && <span className={cx(muted, small)}>{sub}</span>}
              </div>
              <span className={cx(num, "text-right max-[600px]:text-left max-[600px]:before:content-['×_']")}>{o.qty}</span>
              <span className={cx(num, "text-right")}>{euro(lineTotal(o))}</span>
              {editable ? (
                <div className="flex justify-end gap-0.5">
                  <button className={btnGhost} type="button" onClick={() => onEdit(o)}>{t("common.edit")}</button>
                  <ConfirmButton label={t("common.delete")} armedLabel={t("order.areYouSure")} onConfirm={() => write((s) => s.del("orders", o.id), t("order.deleted"))} />
                </div>
              ) : <span />}
            </div>
          );
        })}
      </div>
      <div className={total}><span>{t("common.total")}</span><span className={totalNum}>{euro(sum(orders))}</span></div>
    </div>
  );
}
