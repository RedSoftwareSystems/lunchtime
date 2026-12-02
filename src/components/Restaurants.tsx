import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useCanWrite, useRestaurantsSorted, useToast, useWrite } from "../state/hooks";
import type { MenuItem, Restaurant } from "../types";
import { byCode, codeKey, parsePaste, parsePrice, priceInput } from "../utils";
import { ConfirmButton } from "./ConfirmButton";
import { between, btn, btnGhost, btnPrimary, cx, empty, emptyTitle, err, fieldLabel, grid2, listRow, listTitle, mono, muted, panel, panelFlush, row, small, stack, tableHead } from "../cls";

const mrow = "grid grid-cols-[90px_minmax(0,1fr)_100px_auto] items-center gap-2 max-[520px]:grid-cols-[70px_minmax(0,1fr)_80px_auto]";

export default function Restaurants() {
  const { t } = useTranslation();
  const rs = useRestaurantsSorted();
  const canWrite = useCanWrite();
  const write = useWrite();
  const [editing, setEditing] = useState<string | null>(null); // null | "new" | id ristorante

  return (
    <>
      <div className={cx(row, between)}>
        <h1>{t("restaurants.title")}</h1>
        {canWrite && !editing && <button className={btnPrimary} onClick={() => setEditing("new")}>{t("restaurants.new")}</button>}
      </div>
      {editing === "new" && <RestaurantEditor onClose={() => setEditing(null)} />}
      {!rs.length && !editing && (
        <div className={empty}>
          <b className={emptyTitle}>{t("restaurants.emptyTitle")}</b>
          <p>{t("restaurants.emptyText")}</p>
          {canWrite && <button className={btnPrimary} onClick={() => setEditing("new")}>{t("restaurants.new")}</button>}
        </div>
      )}
      {rs.length > 0 && (
        <div className={panelFlush}>
          {rs.map((r) => editing === r.id ? (
            <div key={r.id} className="py-3"><RestaurantEditor restaurant={r} onClose={() => setEditing(null)} /></div>
          ) : (
            <div key={r.id} className={listRow}>
              <div className="grid min-w-0 gap-0.5">
                <b className={listTitle}>{r.name}</b>
                <span className={cx(muted, small)}>
                  {[(r.menu || []).length ? t("restaurants.menuCount", { count: r.menu.length }) : t("restaurants.noMenu"), r.phone ? `${t("common.phone")} ${r.phone}` : null, r.notes || null].filter(Boolean).join(" · ")}
                </span>
              </div>
              {canWrite && (
                <div className={cx(row, "gap-1")}>
                  <button className={btn} onClick={() => setEditing(r.id)}>{(r.menu || []).length ? t("restaurants.editMenu") : t("restaurants.addMenu")}</button>
                  <ConfirmButton label={t("common.delete")} armedLabel={t("common.confirm")} onConfirm={() => write((s) => s.del("restaurants", r.id), t("restaurants.deleted"))} />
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
const menuRow = (m: { code?: string; name?: string; price?: string } = {}): Row => ({ k: ++rowSeq, code: m.code || "", name: m.name || "", price: m.price ?? "" });

function RestaurantEditor({ restaurant: r, onClose }: { restaurant?: Restaurant; onClose: () => void }) {
  const { t } = useTranslation();
  const write = useWrite();
  const toast = useToast();
  const [name, setName] = useState(r?.name || "");
  const [phone, setPhone] = useState(r?.phone || "");
  const [notes, setNotes] = useState(r?.notes || "");
  const [menu, setMenu] = useState<Row[]>(() => (r?.menu || []).slice().sort(byCode).map((m) => menuRow({ ...m, price: priceInput(m.price) })));
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");

  const setRow = (k: number, patch: Partial<Row>) => setMenu((rows) => rows.map((x) => (x.k === k ? { ...x, ...patch } : x)));

  const importPaste = () => {
    const { rows, bad } = parsePaste(paste);
    setMenu((m) => m.filter((x) => x.code.trim() || x.name.trim()).concat(rows.map(menuRow)));
    setPaste(bad.join("\n"));
    setError(bad.length ? t("restaurants.importResult", { rows: rows.length, bad: bad.length }) : "");
    if (rows.length) toast(t("restaurants.imported", { count: rows.length }));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const out: MenuItem[] = [], seen = new Set<string>();
    let err = "";
    for (const [i, m] of menu.entries()) {
      if (!m.code.trim() && !m.name.trim() && !String(m.price).trim()) continue;
      const price = parsePrice(m.price);
      if (!m.name.trim()) { err = t("restaurants.errRowNoName", { row: i + 1 }); break; }
      if (price == null) { err = t("restaurants.errRowPrice", { row: i + 1, example: priceInput(750) }); break; }
      const k = codeKey(m.code);
      if (k && seen.has(k)) { err = t("restaurants.errDuplicateCode", { code: m.code.trim() }); break; }
      if (k) seen.add(k);
      out.push({ code: m.code.trim(), name: m.name.trim(), price });
    }
    if (!err && !name.trim()) err = t("restaurants.errNoName");
    setError(err);
    if (err) return;
    const ok = await write((s) => s.set("restaurants", r?.id || s.newId("restaurants"), { name: name.trim(), phone: phone.trim(), notes: notes.trim(), menu: out }), t("restaurants.saved"));
    if (ok) onClose();
  };

  return (
    <form className={r ? stack : panel} onSubmit={save} autoComplete="off">
      <h2>{r ? t("restaurants.editTitle", { name: name || t("restaurants.fallbackName") }) : t("restaurants.new")}</h2>
      <div className={grid2}>
        <label className={fieldLabel}>{t("restaurants.name")}<input autoFocus value={name} placeholder={t("restaurants.namePlaceholder")} onChange={(e) => setName(e.target.value)} /></label>
        <label className={fieldLabel}>{t("restaurants.phone")}<input className={mono} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className={fieldLabel}>{t("restaurants.notes")}<input value={notes} placeholder={t("restaurants.notesPlaceholder")} onChange={(e) => setNotes(e.target.value)} /></label>
      </div>

      <div className={stack}>
        <div className={cx(row, between)}>
          <h3>{t("restaurants.menu", { count: menu.length })}</h3>
          <span className={cx(muted, small)}>{t("restaurants.menuHint")}</span>
        </div>
        {menu.length > 0 && (
          <div className="grid gap-1.5">
            <div className={cx(mrow, tableHead)}><span>{t("restaurants.code")}</span><span>{t("restaurants.dish")}</span><span>{t("restaurants.priceEur")}</span><span /></div>
            {menu.map((m) => (
              <div key={m.k} className={mrow}>
                <input className={mono} aria-label={t("restaurants.code")} value={m.code} onChange={(e) => setRow(m.k, { code: e.target.value })} />
                <input aria-label={t("restaurants.dish")} value={m.name} onChange={(e) => setRow(m.k, { name: e.target.value })} />
                <input className={mono} aria-label={t("restaurants.price")} inputMode="decimal" placeholder={priceInput(0)} value={m.price} onChange={(e) => setRow(m.k, { price: e.target.value })} />
                <button type="button" className={btnGhost} aria-label={t("restaurants.removeRow")} onClick={() => setMenu((rows) => rows.filter((x) => x.k !== m.k))}>✕</button>
              </div>
            ))}
          </div>
        )}
        <div className={row}><button type="button" className={btn} onClick={() => setMenu((rows) => [...rows, menuRow()])}>{t("restaurants.addDish")}</button></div>
        <label className={fieldLabel}>
          {t("restaurants.importLabel")}
          <textarea value={paste} placeholder={t("restaurants.importPlaceholder")} onChange={(e) => setPaste(e.target.value)} />
        </label>
        <div className={row}><button type="button" className={btn} onClick={importPaste}>{t("restaurants.importRows")}</button></div>
      </div>

      {error && <p className={err}>{error}</p>}
      <div className={row}>
        <button className={btnPrimary} type="submit">{t("restaurants.save")}</button>
        <button className={btnGhost} type="button" onClick={onClose}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}
