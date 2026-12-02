import { useApp } from "../App";
import type { Order } from "../types";
import { euro, lineTotal, sum } from "../utils";
import { ConfirmButton } from "./ui";

interface Props {
  orders: Order[];
  multi: boolean;
  editable: boolean;
  editingId: string | null;
  onEdit: (o: Order) => void;
}

export default function OrderList({ orders, multi, editable, editingId, onEdit }: Props) {
  const { restName, write, nameLabel } = useApp();
  if (!orders.length) {
    return (
      <div className="panel empty">
        <b>Ancora nessun ordine</b>
        <p>I piatti aggiunti da te e dai colleghi compariranno qui, con il totale di ciascuno.</p>
      </div>
    );
  }
  return (
    <div className="panel">
      <div className="olist">
        <div className="orow head"><span>Collega</span><span>Pietanza</span><span className="r">Qtà</span><span className="r">Importo</span><span /></div>
        {orders.map((o) => {
          const sub = [multi ? restName(o.restaurantId) : null, o.note ? "nota: " + o.note : null].filter(Boolean).join(" · ");
          return (
            <div key={o.id} className={"orow" + (editingId === o.id ? " editing" : "")}>
              <span className="who">{nameLabel(o.colleague)}</span>
              <div className="dish">
                <div className="l1">
                  {o.code && <span className="code">{o.code}</span>}
                  <span>{o.dishName}</span>
                  {o.custom && <span className="badge">nuovo</span>}
                </div>
                {sub && <span className="muted small">{sub}</span>}
              </div>
              <span className="r num q">{o.qty}</span>
              <span className="r num">{euro(lineTotal(o))}</span>
              {editable ? (
                <div className="actions">
                  <button className="btn ghost" type="button" onClick={() => onEdit(o)}>Modifica</button>
                  <ConfirmButton label="Elimina" armedLabel="Sicuro?" onConfirm={() => write((s) => s.del("orders", o.id), "Ordine eliminato")} />
                </div>
              ) : <span />}
            </div>
          );
        })}
      </div>
      <div className="total"><span>Totale</span><span className="num">{euro(sum(orders))}</span></div>
    </div>
  );
}
