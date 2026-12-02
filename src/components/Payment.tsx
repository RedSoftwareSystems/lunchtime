import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useApp } from "../App";
import type { Lunch, PaymentMethod } from "../types";
import { PAYMENT_METHODS, colleagueOptions, methodsText, resolveColleague } from "../utils";
import Combobox from "./Combobox";
import { btnGhost, btnPrimary, comboWrap, fieldLabel, grid2, listbox, muted, panel, row } from "../cls";

/** Tendina a scelta multipla dei metodi di pagamento accettati. */
export function MethodsSelect({ value, onChange }: { value: PaymentMethod[]; onChange: (v: PaymentMethod[]) => void }) {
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
        <span className={value.length ? undefined : muted}>{value.length ? methodsText(value) : "Scegli i metodi"}</span>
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
  const { colleaguesSorted, nameLabel } = useApp();
  const options = useMemo(() => colleagueOptions(colleaguesSorted), [colleaguesSorted]);
  return (
    <div className={grid2}>
      <label className={fieldLabel}>Chi paga
        <Combobox value={nameLabel(value.payer)} onChange={(payer) => onChange({ ...value, payer })} options={options}
          placeholder="Scegli o scrivi il nome" aria-label="Chi paga"
          emptyText={options.length ? "Non in elenco: verrà usato il nome scritto" : "Scrivi il nome di chi paga"} />
      </label>
      <div className={fieldLabel}>Metodi di pagamento accettati
        <MethodsSelect value={value.methods} onChange={(methods) => onChange({ ...value, methods })} />
      </div>
    </div>
  );
}

/** Modifica del pagamento dal dettaglio di un pranzo già aperto. */
export function PaymentEditor({ lunch, onClose }: { lunch: Lunch; onClose: () => void }) {
  const { write, colleaguesSorted } = useApp();
  const [draft, setDraft] = useState<PaymentDraft>({ payer: lunch.payer || "", methods: lunch.paymentMethods || [] });
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await write((s) => s.update("lunches", lunch.id, { payer: resolveColleague(draft.payer, colleaguesSorted), paymentMethods: draft.methods }), "Pagamento aggiornato");
    if (ok) onClose();
  };
  return (
    <form className={panel} onSubmit={save} autoComplete="off">
      <h3>Pagamento</h3>
      <PaymentFields value={draft} onChange={setDraft} />
      <div className={row}>
        <button className={btnPrimary} type="submit">Salva</button>
        <button className={btnGhost} type="button" onClick={onClose}>Annulla</button>
      </div>
    </form>
  );
}
