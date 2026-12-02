import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector, useColleaguesSorted, useWrite } from "../state/hooks";
import { selectNameLabel } from "../state/selectors";
import type { Lunch, PaymentMethod, RestaurantPayment } from "../types";
import { PAYMENT_METHODS, colleagueOptions, methodsText, payerLinks, paymentFor, resolveColleague } from "../utils";
import Combobox from "./Combobox";
import { btnGhost, btnPrimary, comboWrap, cx, fieldLabel, grid2, listbox, muted, panel, row } from "../cls";

/** Tendina a scelta multipla dei metodi di pagamento accettati. */
export function MethodsSelect({ value, onChange }: { value: PaymentMethod[]; onChange: (v: PaymentMethod[]) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const toggle = (m: PaymentMethod) => onChange(value.includes(m) ? value.filter((x) => x !== m) : [...value, m]);

  // Chiude la tendina con un clic fuori (il blur non basta: su macOS le checkbox non prendono il focus).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div className={comboWrap} ref={wrap}
      onBlur={(e) => { const to = e.relatedTarget as Node | null; if (to && !wrap.current?.contains(to)) setOpen(false); }}>
      <button type="button" className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-bg px-[11px] py-[9px] text-left text-[15px] font-normal text-fg" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
        <span className={value.length ? undefined : muted}>{value.length ? methodsText(value) : t("payment.chooseMethods")}</span>
        <span className="text-[0.8rem] text-muted" aria-hidden>▼</span>
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-multiselectable="true" className={listbox}>
          {PAYMENT_METHODS.map((m) => (
            <li key={m.id} role="option" aria-selected={value.includes(m.id)} className="rounded-md aria-selected:bg-accent-soft">
              <label className="flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-[0.9rem] text-fg">
                <input type="checkbox" checked={value.includes(m.id)} onChange={() => toggle(m.id)}
                  onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} />
                {m.label}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface PaymentDraft {
  payer: string;
  methods: PaymentMethod[];
}

/** Campi "Chi paga" + "Metodi accettati", usati all'apertura del pranzo e nel dettaglio. */
export function PaymentFields({ value, onChange }: { value: PaymentDraft; onChange: (v: PaymentDraft) => void }) {
  const { t } = useTranslation();
  const colleaguesSorted = useColleaguesSorted();
  const nameLabel = useAppSelector(selectNameLabel);
  const options = useMemo(() => colleagueOptions(colleaguesSorted), [colleaguesSorted]);
  return (
    <div className={grid2}>
      <label className={fieldLabel}>{t("payment.payer")}
        <Combobox value={nameLabel(value.payer)} onChange={(payer) => onChange({ ...value, payer })} options={options}
          placeholder={t("payment.payerPlaceholder")} aria-label={t("payment.payer")}
          emptyText={options.length ? t("common.notListed") : t("payment.writePayer")} />
      </label>
      <div className={fieldLabel}>{t("payment.methods")}
        <MethodsSelect value={value.methods} onChange={(methods) => onChange({ ...value, methods })} />
      </div>
    </div>
  );
}

/** Etichette dei metodi accettati: diventano link se chi paga ha salvato il link QR di Satispay/PayPal. */
export function MethodChips({ pay, className }: { pay: RestaurantPayment; className: string }) {
  const { t } = useTranslation();
  const colleaguesSorted = useColleaguesSorted();
  const links = payerLinks(pay, colleaguesSorted);
  return <>
    {PAYMENT_METHODS.filter((m) => pay.paymentMethods?.includes(m.id)).map((m) => {
      const l = links.find((x) => x.method === m.id);
      return l
        ? <a key={m.id} className={cx(className, "hover:underline")} href={l.url} target="_blank" rel="noopener noreferrer" title={t("payment.payWith", { method: m.label })}>{m.label} ↗</a>
        : <span key={m.id} className={className}>{m.label}</span>;
    })}
  </>;
}

/** Modifica del pagamento di un ristorante dal dettaglio del pranzo. */
export function PaymentEditor({ lunch, rid, title, onClose }: { lunch: Lunch; rid: string; title: string; onClose: () => void }) {
  const { t } = useTranslation();
  const write = useWrite();
  const colleaguesSorted = useColleaguesSorted();
  const cur = paymentFor(lunch, rid);
  const [draft, setDraft] = useState<PaymentDraft>({ payer: cur.payer || "", methods: cur.paymentMethods || [] });
  const save = async (e: FormEvent) => {
    e.preventDefault();
    // I flag "pagato" restano: si cambia solo chi paga e i metodi.
    const next: RestaurantPayment = { ...cur, payer: resolveColleague(draft.payer, colleaguesSorted), paymentMethods: draft.methods };
    const ok = await write((s) => s.update("lunches", lunch.id, { payments: { ...(lunch.payments || {}), [rid]: next } }), t("payment.updated"));
    if (ok) onClose();
  };
  return (
    <form className={panel} onSubmit={save} autoComplete="off">
      <h3>{t("payment.titleFor", { name: title })}</h3>
      <PaymentFields value={draft} onChange={setDraft} />
      <div className={row}>
        <button className={btnPrimary} type="submit">{t("common.save")}</button>
        <button className={btnGhost} type="button" onClick={onClose}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}
