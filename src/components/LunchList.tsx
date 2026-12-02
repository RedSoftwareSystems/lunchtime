import { useState, type FormEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useAppSelector, useCanWrite, useColleaguesSorted, useLunchOrders, useNavigation, useRestName, useWrite } from "../state/hooks";
import { selectCanon, selectLunches, selectNameLabel } from "../state/selectors";
import { euro, fmtDateLong, ls, personKey, resolveColleague, sum, todayISO, unpaidShares } from "../utils";
import type { RestaurantPayment } from "../types";
import { LunchCard } from "./LunchCard";
import { QuickAddRestaurant } from "./QuickAddRestaurant";
import { RestaurantChecks } from "./RestaurantChecks";
import { PaymentFields, type PaymentDraft } from "./Payment";
import { bannerDue, bannerInfo, between, btn, btnGhost, btnPrimary, cx, empty, emptyTitle, err, fieldLabel, grid2, panel, row, sectionLabel, stack } from "../cls";

/** Promemoria per chi usa questo dispositivo: cosa deve ancora pagare, o cosa deve ancora ricevere. */
function MyBalance() {
  const { t } = useTranslation();
  const lunches = useAppSelector(selectLunches);
  const lunchOrders = useLunchOrders();
  const colleaguesSorted = useColleaguesSorted();
  const nameLabel = useAppSelector(selectNameLabel);
  const canon = useAppSelector(selectCanon);
  const { openLunch } = useNavigation();
  const raw = ls.get("pranzo-nome", "");
  if (!raw.trim()) return null;
  const me = resolveColleague(raw, colleaguesSorted);
  const meKey = personKey(canon(me));
  // Debiti per pranzo e pagatore: se la stessa persona paga due ristoranti del pranzo, è un unico importo.
  const owe = new Map<string, { key: string; lunchId: string; rid: string; date: string; payer: string; amount: number }>();
  let toReceive = 0, toReceiveFrom = 0;
  for (const l of Object.values(lunches)) {
    for (const d of unpaidShares(l, lunchOrders(l.id), canon)) {
      const payerKey = personKey(canon(d.payer));
      if (personKey(d.person.name) === meKey) {
        const key = `${l.id}|${payerKey}`;
        const cur = owe.get(key) ?? { key, lunchId: l.id, rid: d.rid, date: l.date, payer: d.payer, amount: 0 };
        cur.amount += sum(d.person.orders);
        owe.set(key, cur);
      }
      if (payerKey === meKey) { toReceive += sum(d.person.orders); toReceiveFrom++; }
    }
  }
  if (!owe.size && !toReceive) return null;
  const oweList = [...owe.values()].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className={bannerDue}>
      {oweList.map((o) => (
        <div key={o.key} className={cx(row, between)}>
          <span><Trans i18nKey="lunches.owe" values={{ amount: euro(o.amount), name: nameLabel(o.payer), date: fmtDateLong(o.date) }} components={{ b: <b /> }} /></span>
          <button type="button" className={btn} onClick={() => openLunch(o.lunchId, "riepilogo", o.rid)}>{t("lunches.seeShare")}</button>
        </div>
      ))}
      {toReceive > 0 && (
        <span><Trans i18nKey="lunches.toReceive" count={toReceiveFrom} values={{ amount: euro(toReceive) }} components={{ b: <b /> }} /></span>
      )}
    </div>
  );
}

export default function LunchList() {
  const { t } = useTranslation();
  const lunches = useAppSelector(selectLunches);
  const canWrite = useCanWrite();
  const { openLunch } = useNavigation();
  const [opening, setOpening] = useState(false);
  const open = Object.values(lunches)
    .filter((l) => l.status !== "inviato")
    .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));

  return (
    <>
      <div className={cx(row, between)}>
        <h1>{t("lunches.title")}</h1>
        {canWrite && !opening && <button className={btnPrimary} onClick={() => setOpening(true)}>{t("lunches.open")}</button>}
      </div>
      <MyBalance />
      {opening && <OpenLunchForm onDone={(id) => { setOpening(false); if (id) openLunch(id); }} />}
      {!open.length && !opening && (
        <div className={empty}>
          <b className={emptyTitle}>{t("lunches.emptyTitle")}</b>
          <p>{t("lunches.emptyText")}</p>
          {canWrite && <button className={btnPrimary} onClick={() => setOpening(true)}>{t("lunches.open")}</button>}
        </div>
      )}
      {open.length > 0 && (
        <div className="grid gap-2.5">{open.map((l) => <LunchCard key={l.id} lunch={l} onOpen={() => openLunch(l.id)} />)}</div>
      )}
    </>
  );
}

function OpenLunchForm({ onDone }: { onDone: (id: string | null) => void }) {
  const { t } = useTranslation();
  const write = useWrite();
  const colleaguesSorted = useColleaguesSorted();
  const lunches = useAppSelector(selectLunches);
  const restName = useRestName();
  const { openLunch } = useNavigation();
  const [date, setDate] = useState(todayISO());
  const [rids, setRids] = useState<string[]>([]);
  const [name, setName] = useState(() => ls.get("pranzo-nome", ""));
  // Pagamento per ristorante: chiave = id del ristorante.
  const [payments, setPayments] = useState<Record<string, PaymentDraft>>({});
  const blankPayment: PaymentDraft = { payer: "", methods: [] };
  const [error, setError] = useState("");

  const toggle = (id: string) => setRids((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));

  // Un solo pranzo aperto per giorno: se la data ne ha già uno aperto, si rimanda a quello.
  const existing = date ? Object.values(lunches).find((l) => l.date === date && l.status !== "inviato") : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = !date ? t("lunches.errNoDate")
      : existing ? t("lunches.errExists")
      : !rids.length ? t("lunches.errNoRestaurant")
      : !name.trim() ? t("lunches.errNoName") : "";
    setError(err);
    if (err) return;
    ls.set("pranzo-nome", name.trim());
    // Il primo pranzo del giorno ha come id la data: se due colleghi lo aprono nello stesso momento, resta un solo pranzo.
    // Se quel giorno c'è già un pranzo (inviato), il nuovo prende un id generato.
    let id = date;
    const ok = await write((s) => {
      if (lunches[date]) id = s.newId("lunches");
      const pays: Record<string, RestaurantPayment> = {};
      for (const rid of rids) {
        const p = payments[rid];
        if (p && (p.payer.trim() || p.methods.length)) pays[rid] = { payer: resolveColleague(p.payer, colleaguesSorted), paymentMethods: p.methods };
      }
      return s.set("lunches", id, { date, restaurantIds: rids, openedBy: name.trim(), payments: pays, status: "aperto", createdAt: Date.now() });
    }, t("lunches.opened"));
    if (ok) onDone(id);
  };

  return (
    <form className={panel} onSubmit={submit}>
      <h2>{t("lunches.open")}</h2>
      <div className={grid2}>
        <label className={fieldLabel}>{t("lunches.date")}
          <input type="date" value={date} required autoFocus onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className={fieldLabel}>{t("lunches.openedBy")}
          <input value={name} placeholder={t("lunches.yourName")} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
      </div>
      {existing && (
        <div className={cx(bannerInfo, row, between)}>
          <span>
            {t("lunches.existing", { date: fmtDateLong(existing.date), name: existing.openedBy || t("lunches.aColleague") })}
            {" "}{t("lunches.oneADay")}
          </span>
          <button type="button" className={btn} onClick={() => { onDone(null); openLunch(existing.id); }}>{t("lunches.goTo")}</button>
        </div>
      )}
      <div className={stack}>
        <span className={sectionLabel}>{t("lunches.restaurants")}</span>
        <RestaurantChecks selected={rids} onToggle={toggle} />
        <QuickAddRestaurant onAdded={(id) => setRids((r) => [...r, id])} />
      </div>
      {rids.length > 0 && (
        <div className={stack}>
          <span className={sectionLabel}>{t("lunches.payment")}</span>
          {rids.map((rid) => (
            <div key={rid} className={stack}>
              {rids.length > 1 && <b>{restName(rid)}</b>}
              <PaymentFields value={payments[rid] ?? blankPayment} onChange={(v) => setPayments((p) => ({ ...p, [rid]: v }))} />
            </div>
          ))}
        </div>
      )}
      {error && <p className={err}>{error}</p>}
      <div className={row}>
        <button className={btnPrimary} type="submit" disabled={!!existing}>{t("lunches.submit")}</button>
        <button className={btnGhost} type="button" onClick={() => onDone(null)}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}
