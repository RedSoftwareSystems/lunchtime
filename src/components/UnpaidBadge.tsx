import { useTranslation } from "react-i18next";
import { useAppSelector, useLunchOrders } from "../state/hooks";
import { selectCanon } from "../state/selectors";
import type { Lunch } from "../types";
import { euro, lunchRestIds, paymentFor, peopleOf, personKey, sum, unpaidShares, isPayerName, ls } from "../utils";
import { pillDue, pillOpen } from "../cls";

/**
 * Quote ancora aperte (una per collega e ristorante). Per chi incassa almeno un ristorante
 * (riconosciuto dal nome su questo dispositivo): le quote che deve riscuotere lui; per tutti gli altri: tutte le quote da pagare.
 */
export function UnpaidBadge({ lunch }: { lunch: Lunch }) {
  const { t } = useTranslation();
  const lunchOrders = useLunchOrders();
  const canon = useAppSelector(selectCanon);
  const orders = lunchOrders(lunch.id);
  if (!orders.length) return null;
  // Ristoranti con chi paga impostato e almeno un ordine.
  const paying = lunchRestIds(lunch, orders).filter((rid) => paymentFor(lunch, rid).payer && orders.some((o) => o.restaurantId === rid));
  if (!paying.length) return null;
  const me = ls.get("pranzo-nome", "").trim();
  const iCollect = !!me && paying.some((rid) => isPayerName(paymentFor(lunch, rid), me, canon));
  const all = unpaidShares(lunch, orders, canon);
  const unpaid = iCollect ? all.filter((d) => personKey(canon(d.payer)) === personKey(canon(me))) : all;
  if (!unpaid.length) {
    // Se ha ordinato solo chi paga non c'è niente da rimborsare: nessuna etichetta.
    const others = paying.some((rid) => peopleOf(orders.filter((o) => o.restaurantId === rid), canon).some((p) => !isPayerName(paymentFor(lunch, rid), p.name, canon)));
    return others ? <span className={pillOpen}>{iCollect ? t("ui.allCollected") : t("ui.allPaid")}</span> : null;
  }
  const amount = unpaid.reduce((t, d) => t + sum(d.person.orders), 0);
  const opts = { count: unpaid.length, amount: euro(amount) };
  return <span className={pillDue}>{iCollect ? t("ui.unpaidToCollect", opts) : t("ui.unpaidToPay", opts)}</span>;
}
