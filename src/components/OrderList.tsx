import { useApp } from "../App";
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
  const { restName, write, nameLabel } = useApp();
  if (!orders.length) {
    return (
      <div className={empty}>
        <b className={emptyTitle}>Ancora nessun ordine</b>
        <p>I piatti aggiunti da te e dai colleghi compariranno qui, con il totale di ciascuno.</p>
      </div>
    );
  }
  return (
    <div className={panel}>
      <div className="grid">
        <div className={cx(orow, tableHead, "pt-0 max-[600px]:hidden")}><span>Collega</span><span>Pietanza</span><span className="text-right">Qtà</span><span className="text-right">Importo</span><span /></div>
        {orders.map((o) => {
          const sub = [multi ? restName(o.restaurantId) : null, o.note ? "nota: " + o.note : null].filter(Boolean).join(" · ");
          return (
            <div key={o.id} className={cx(orow, editingId === o.id && "-mx-2 rounded-lg bg-accent-soft px-2")}>
              <span className="max-[600px]:col-span-full max-[600px]:font-semibold">{nameLabel(o.colleague)}</span>
              <div className="grid min-w-0 gap-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {o.code && <span className={code}>{o.code}</span>}
                  <span>{o.dishName}</span>
                  {o.custom && <span className={badge}>nuovo</span>}
                </div>
                {sub && <span className={cx(muted, small)}>{sub}</span>}
              </div>
              <span className={cx(num, "text-right max-[600px]:text-left max-[600px]:before:content-['×_']")}>{o.qty}</span>
              <span className={cx(num, "text-right")}>{euro(lineTotal(o))}</span>
              {editable ? (
                <div className="flex justify-end gap-0.5">
                  <button className={btnGhost} type="button" onClick={() => onEdit(o)}>Modifica</button>
                  <ConfirmButton label="Elimina" armedLabel="Sicuro?" onConfirm={() => write((s) => s.del("orders", o.id), "Ordine eliminato")} />
                </div>
              ) : <span />}
            </div>
          );
        })}
      </div>
      <div className={total}><span>Totale</span><span className={totalNum}>{euro(sum(orders))}</span></div>
    </div>
  );
}
