import { useState, type FormEvent } from "react";
import { useApp } from "../App";
import type { MenuItem, Restaurant } from "../types";
import { byCode, codeKey, parsePaste, parsePrice, priceInput } from "../utils";
import { ConfirmButton } from "./ui";

export default function Restaurants() {
  const { restaurantsSorted: rs, canWrite, write } = useApp();
  const [editing, setEditing] = useState<string | null>(null); // null | "new" | id ristorante

  return (
    <>
      <div className="row between">
        <h1>Ristoranti</h1>
        {canWrite && !editing && <button className="btn primary" onClick={() => setEditing("new")}>Nuovo ristorante</button>}
      </div>
      {editing === "new" && <RestaurantEditor onClose={() => setEditing(null)} />}
      {!rs.length && !editing && (
        <div className="panel empty">
          <b>Nessun ristorante salvato</b>
          <p>Aggiungi i ristoranti dove ordinate di solito. Il menu è facoltativo: con il menu basta digitare il codice e prezzo e nome compaiono da soli.</p>
          {canWrite && <button className="btn primary" onClick={() => setEditing("new")}>Nuovo ristorante</button>}
        </div>
      )}
      {rs.length > 0 && (
        <div className="panel" style={{ gap: 0 }}>
          {rs.map((r) => editing === r.id ? (
            <div key={r.id} style={{ padding: "12px 0" }}><RestaurantEditor restaurant={r} onClose={() => setEditing(null)} /></div>
          ) : (
            <div key={r.id} className="rcard">
              <div className="stack" style={{ gap: 2, minWidth: 0 }}>
                <b style={{ fontFamily: "var(--font-display)", fontSize: "1.05rem" }}>{r.name}</b>
                <span className="muted small">
                  {[(r.menu || []).length ? `${r.menu.length} piatti in menu` : "Senza menu", r.phone ? "Tel. " + r.phone : null, r.notes || null].filter(Boolean).join(" · ")}
                </span>
              </div>
              {canWrite && (
                <div className="row" style={{ gap: 4 }}>
                  <button className="btn" onClick={() => setEditing(r.id)}>{(r.menu || []).length ? "Modifica menu" : "Aggiungi menu"}</button>
                  <ConfirmButton label="Elimina" armedLabel="Conferma" onConfirm={() => write((s) => s.del("restaurants", r.id), "Ristorante eliminato")} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

interface Row { k: number; code: string; name: string; price: string }
let rowSeq = 0;
const row = (m: { code?: string; name?: string; price?: string } = {}): Row => ({ k: ++rowSeq, code: m.code || "", name: m.name || "", price: m.price ?? "" });

function RestaurantEditor({ restaurant: r, onClose }: { restaurant?: Restaurant; onClose: () => void }) {
  const { write, toast } = useApp();
  const [name, setName] = useState(r?.name || "");
  const [phone, setPhone] = useState(r?.phone || "");
  const [notes, setNotes] = useState(r?.notes || "");
  const [menu, setMenu] = useState<Row[]>(() => (r?.menu || []).slice().sort(byCode).map((m) => row({ ...m, price: priceInput(m.price) })));
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");

  const setRow = (k: number, patch: Partial<Row>) => setMenu((rows) => rows.map((x) => (x.k === k ? { ...x, ...patch } : x)));

  const importPaste = () => {
    const { rows, bad } = parsePaste(paste);
    setMenu((m) => m.filter((x) => x.code.trim() || x.name.trim()).concat(rows.map(row)));
    setPaste(bad.join("\n"));
    setError(bad.length ? `${rows.length} righe importate, ${bad.length} non riconosciute (restano nel riquadro).` : "");
    if (rows.length) toast(`${rows.length} piatti importati`);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const out: MenuItem[] = [], seen = new Set<string>();
    let err = "";
    for (const [i, m] of menu.entries()) {
      if (!m.code.trim() && !m.name.trim() && !String(m.price).trim()) continue;
      const price = parsePrice(m.price);
      if (!m.name.trim()) { err = `Riga ${i + 1}: manca il nome della pietanza.`; break; }
      if (price == null) { err = `Riga ${i + 1}: prezzo non valido (es. 7,50).`; break; }
      const k = codeKey(m.code);
      if (k && seen.has(k)) { err = `Il codice “${m.code.trim()}” compare due volte.`; break; }
      if (k) seen.add(k);
      out.push({ code: m.code.trim(), name: m.name.trim(), price });
    }
    if (!err && !name.trim()) err = "Il ristorante ha bisogno di un nome.";
    setError(err);
    if (err) return;
    const ok = await write((s) => s.set("restaurants", r?.id || s.newId("restaurants"), { name: name.trim(), phone: phone.trim(), notes: notes.trim(), menu: out }), "Ristorante salvato");
    if (ok) onClose();
  };

  return (
    <form className={r ? "stack" : "panel"} onSubmit={save} autoComplete="off">
      <h2>{r ? "Modifica " + (name || "ristorante") : "Nuovo ristorante"}</h2>
      <div className="grid2">
        <label className="f">Nome<input autoFocus value={name} placeholder="es. Trattoria da Gino" onChange={(e) => setName(e.target.value)} /></label>
        <label className="f">Telefono per ordinare<input className="mono" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className="f">Note (facoltativo)<input value={notes} placeholder="es. chiamare entro le 11:30" onChange={(e) => setNotes(e.target.value)} /></label>
      </div>

      <div className="stack">
        <div className="row between">
          <h3>Menu ({menu.length})</h3>
          <span className="muted small">Lascialo vuoto se il ristorante non ha un menu fisso.</span>
        </div>
        {menu.length > 0 && (
          <div className="stack" style={{ gap: 6 }}>
            <div className="mrow head"><span>Codice</span><span>Pietanza</span><span>Prezzo €</span><span /></div>
            {menu.map((m) => (
              <div key={m.k} className="mrow">
                <input className="mono" aria-label="Codice" value={m.code} onChange={(e) => setRow(m.k, { code: e.target.value })} />
                <input aria-label="Pietanza" value={m.name} onChange={(e) => setRow(m.k, { name: e.target.value })} />
                <input className="mono" aria-label="Prezzo" inputMode="decimal" placeholder="0,00" value={m.price} onChange={(e) => setRow(m.k, { price: e.target.value })} />
                <button type="button" className="btn ghost" aria-label="Togli riga" onClick={() => setMenu((rows) => rows.filter((x) => x.k !== m.k))}>✕</button>
              </div>
            ))}
          </div>
        )}
        <div className="row"><button type="button" className="btn" onClick={() => setMenu((rows) => [...rows, row()])}>+ Aggiungi piatto</button></div>
        <label className="f">
          Importa velocemente: una riga per piatto, nel formato codice;pietanza;prezzo (va bene anche copiato da un foglio di calcolo)
          <textarea value={paste} placeholder={"12;Pizza margherita;6,50\n13;Pizza diavola;7,50\n40;Insalata mista;5"} onChange={(e) => setPaste(e.target.value)} />
        </label>
        <div className="row"><button type="button" className="btn" onClick={importPaste}>Importa righe</button></div>
      </div>

      {error && <p className="err">{error}</p>}
      <div className="row">
        <button className="btn primary" type="submit">Salva ristorante</button>
        <button className="btn ghost" type="button" onClick={onClose}>Annulla</button>
      </div>
    </form>
  );
}
