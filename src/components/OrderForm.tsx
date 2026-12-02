import { useMemo, useRef, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { useApp } from "../App";
import type { Lunch, MenuItem, Order } from "../types";
import { byCode, codeKey, colleagueOptions, euro, ls, parsePrice, resolveColleague } from "../utils";
import Combobox, { type ComboOption } from "./Combobox";
import { badge, between, btnGhost, btnPrimary, code as codeCls, cx, err, fieldLabel, mono, muted, num, panel, req, row, small } from "../cls";

export interface OrderDraft {
  editingId: string | null;
  colleague: string;
  rid: string;
  code: string;
  /** solo per un codice nuovo, che verrà aggiunto al menu */
  dish: string;
  price: string;
  qty: string;
  note: string;
  error: string;
}

export function blankOrder(rids: string[], keep: { colleague?: string; rid?: string } = {}): OrderDraft {
  return {
    editingId: null,
    colleague: keep.colleague ?? ls.get("pranzo-nome", ""),
    rid: keep.rid ?? rids[0] ?? "",
    code: "", dish: "", price: "", qty: "1", note: "", error: "",
  };
}
export function orderToDraft(o: Order): OrderDraft {
  return {
    editingId: o.id, colleague: o.colleague, rid: o.restaurantId, code: o.code || "",
    dish: o.dishName, price: (o.unitPrice / 100).toFixed(2).replace(".", ","),
    qty: String(o.qty), note: o.note || "", error: "",
  };
}

interface Props {
  lunch: Lunch;
  rids: string[];
  draft: OrderDraft;
  setDraft: Dispatch<SetStateAction<OrderDraft>>;
}

const wide = "col-span-2 max-[680px]:col-span-full";
const lookup = "col-span-full flex flex-wrap items-center gap-2.5 rounded-lg bg-surface-2 px-3 py-2 text-[0.9rem]";

export default function OrderForm({ lunch, rids, draft: d, setDraft }: Props) {
  const { restaurants, restName, colleaguesSorted, orders, write, nameLabel } = useApp();
  const codeRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<OrderDraft>) => setDraft((x) => ({ ...x, ...patch, error: "" }));
  const rid = rids.includes(d.rid) ? d.rid : rids[0] || "";
  const rest = restaurants[rid];
  const menu = rest?.menu || [];
  const code = d.code.trim();
  const found = code ? menu.find((m) => codeKey(m.code) === codeKey(code)) : undefined;
  const isNew = !!code && !found;
  const qtyNum = parseInt(d.qty, 10) || 0;

  const colleagueOpts = useMemo<ComboOption[]>(
    () => colleagueOptions(colleaguesSorted),
    [colleaguesSorted],
  );
  const codeOptions = useMemo<ComboOption[]>(
    () => [...menu].sort(byCode).map((m) => ({ value: m.code, label: m.name, hint: euro(m.price) })),
    [menu],
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const colleague = resolveColleague(d.colleague, colleaguesSorted);
    const qty = parseInt(d.qty, 10);
    let dishName = "", unitPrice: number | null = null, error = "";
    if (!colleague) error = "Scegli un collega dall'elenco o scrivi il tuo nome.";
    else if (!rid) error = "Scegli il ristorante.";
    else if (!code) error = "Il codice pietanza è obbligatorio: sceglilo dall'elenco o scrivine uno nuovo.";
    else if (!(qty >= 1 && qty <= 99)) error = "La quantità deve essere tra 1 e 99.";
    else if (found) { dishName = found.name; unitPrice = found.price; }
    else {
      dishName = d.dish.trim();
      unitPrice = parsePrice(d.price);
      if (!dishName) error = `Il codice ${code} è nuovo: scrivi il nome della pietanza.`;
      else if (unitPrice == null) error = `Il codice ${code} è nuovo: indica il prezzo (es. 7,50).`;
    }
    if (error || unitPrice == null) return setDraft((x) => ({ ...x, error }));

    const prev = d.editingId ? orders[d.editingId] : null;
    const doc = {
      lunchId: lunch.id, restaurantId: rid, colleague, code, dishName, unitPrice, qty,
      custom: isNew, note: d.note.trim(), createdAt: prev?.createdAt || Date.now(),
    };
    const price = unitPrice;
    ls.set("pranzo-nome", colleague);
    const ok = await write(async (s) => {
      if (isNew && rest) {
        // Il nuovo codice entra nel menu del ristorante, così la prossima volta basta sceglierlo.
        const newItem: MenuItem = { code, name: dishName, price };
        const { id: _id, ...restData } = rest;
        await s.set("restaurants", rid, { ...restData, menu: [...menu, newItem] });
      }
      await s.set("orders", d.editingId || s.newId("orders"), doc);
    }, isNew ? `Ordine aggiunto e codice ${code} salvato nel menu di ${restName(rid)}` : d.editingId ? "Ordine aggiornato" : "Ordine aggiunto");
    if (ok) { setDraft(blankOrder(rids, { colleague, rid })); codeRef.current?.focus(); }
  };

  return (
    <form className={panel} onSubmit={submit} autoComplete="off">
      <div className={cx(row, between)}>
        <h2>{d.editingId ? "Modifica ordine" : "Aggiungi un piatto"}</h2>
        {d.editingId && <button type="button" className={btnGhost} onClick={() => setDraft(blankOrder(rids, { colleague: d.colleague, rid }))}>Annulla modifica</button>}
      </div>
      <div className="grid grid-cols-[1.3fr_1.3fr_1fr_0.6fr] items-end gap-3 max-[680px]:grid-cols-2">
        <label className={fieldLabel}><span>Collega<span className={req} aria-hidden>*</span></span>
          <Combobox value={nameLabel(d.colleague)} onChange={(v) => set({ colleague: v })} options={colleagueOpts}
            placeholder="Scegli o scrivi il tuo nome" aria-label="Collega"
            emptyText={colleagueOpts.length ? "Non in elenco: verrà usato il nome scritto" : "Nessun collega registrato: scrivi il tuo nome"} />
        </label>
        <label className={fieldLabel}>Ristorante
          <select value={rid} onChange={(e) => set({ rid: e.target.value })}>
            {rids.map((id) => <option key={id} value={id}>{restName(id)}</option>)}
          </select>
        </label>
        <label className={fieldLabel}><span>Codice pietanza<span className={req} aria-hidden>*</span></span>
          <Combobox value={d.code} onChange={(v) => set({ code: v })} options={codeOptions}
            inputRef={codeRef} inputClassName={mono} valueClassName={codeCls} aria-label="Codice pietanza"
            placeholder={menu.length ? "Scegli o scrivi" : "Scrivi un codice"}
            emptyText={code ? `Codice nuovo: verrà aggiunto al menu` : "Menu vuoto: scrivi un codice"} />
        </label>
        <label className={fieldLabel}>Quantità
          <input type="number" min="1" max="99" inputMode="numeric" value={d.qty} onChange={(e) => set({ qty: e.target.value })} />
        </label>

        {found ? (
          <div className={lookup}>
            <span className={codeCls}>{found.code}</span><b>{found.name}</b><span className={num}>{euro(found.price)}</span>
            {qtyNum > 1 && <span className={cx(muted, num)}>= {euro(found.price * qtyNum)}</span>}
          </div>
        ) : isNew ? (
          <div className={lookup}>
            <span className={badge}>Nuovo codice</span>
            <span className={cx(muted, small)}>Il codice {code} non è nel menu di {rest?.name || "questo ristorante"}: scrivi pietanza e prezzo, verrà salvato nel menu.</span>
          </div>
        ) : (
          <div className={lookup}>
            <span className={cx(muted, small)}>
              {menu.length ? `Scegli un piatto dal menu di ${rest?.name} (${menu.length} piatti) o scrivi un codice nuovo.`
                : `${rest?.name || "Questo ristorante"} non ha ancora un menu: scrivi un codice, verrà aggiunto al menu.`}
            </span>
          </div>
        )}

        {isNew && (
          <label className={cx(fieldLabel, wide)}><span>Pietanza<span className={req} aria-hidden>*</span></span>
            <input value={d.dish} placeholder="es. Insalatona con tonno" onChange={(e) => set({ dish: e.target.value })} />
          </label>
        )}
        {isNew && (
          <label className={fieldLabel}><span>Prezzo unitario (€)<span className={req} aria-hidden>*</span></span>
            <input className={mono} inputMode="decimal" value={d.price} placeholder="0,00" onChange={(e) => set({ price: e.target.value })} />
          </label>
        )}
        <label className={cx(fieldLabel, !isNew && wide)}>Nota
          <input value={d.note} placeholder="es. senza glutine" onChange={(e) => set({ note: e.target.value })} />
        </label>

        <div className={cx(row, "col-span-full")}>
          <button className={btnPrimary} type="submit">{d.editingId ? "Salva modifiche" : "Aggiungi all'ordine"}</button>
          {d.error && <span className={err}>{d.error}</span>}
        </div>
      </div>
    </form>
  );
}
