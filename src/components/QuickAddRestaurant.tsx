import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useWrite } from "../state/hooks";
import { btn, cx, field, mono, row } from "../cls";

/** Crea un ristorante (nome + telefono facoltativo, senza menu) e restituisce il suo id a onAdded. */
export function QuickAddRestaurant({ onAdded }: { onAdded: (id: string, name: string) => void }) {
  const { t } = useTranslation();
  const write = useWrite();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const add = async () => {
    const n = name.trim();
    if (!n) return;
    let id = "";
    const ok = await write((s) => { id = s.newId("restaurants"); return s.set("restaurants", id, { name: n, phone: phone.trim(), notes: "", menu: [] }); });
    if (ok) { setName(""); setPhone(""); onAdded(id, n); }
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") { e.preventDefault(); add(); } };
  return (
    <div className={row}>
      <input value={name} placeholder={t("ui.newRestaurant")} aria-label={t("ui.newRestaurantName")} className={cx(field, "min-w-[170px] flex-[2]")}
        onChange={(e) => setName(e.target.value)} onKeyDown={onKey} />
      <input value={phone} type="tel" placeholder={t("ui.phoneOptional")} aria-label={t("ui.phoneToOrder")} className={cx(field, mono, "min-w-[150px] flex-1")}
        onChange={(e) => setPhone(e.target.value)} onKeyDown={onKey} />
      <button type="button" className={btn} onClick={add} disabled={!name.trim()}>{t("common.add")}</button>
    </div>
  );
}
