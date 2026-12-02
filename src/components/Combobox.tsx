import { useId, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { comboWrap, cx, listbox, muted } from "../cls";

export interface ComboOption {
  /** testo inserito nel campo quando si sceglie l'opzione */
  value: string;
  /** testo mostrato al posto del valore (es. il soprannome); nel campo va comunque value */
  display?: string;
  /** testo secondario accanto al valore (es. nome della pietanza) */
  label?: string;
  /** a destra, in grigio (es. prezzo o mail) */
  hint?: string;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: ComboOption[];
  placeholder?: string;
  inputClassName?: string;
  emptyText?: string;
  inputRef?: Ref<HTMLInputElement>;
  "aria-label"?: string;
  /** testo del campo mostrato in grassetto (es. il codice) */
  valueClassName?: string;
}

/** Campo di testo con tendina: si può scrivere liberamente o scegliere un'opzione. */
export default function Combobox({ value, onChange, options, placeholder, inputClassName, emptyText, inputRef, valueClassName, ...rest }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q || showAll) return options;
    return options.filter((o) => [o.value, o.label, o.display].some((t) => (t || "").toLowerCase().includes(q)));
  }, [options, value, showAll]);

  const choose = (o: ComboOption) => { onChange(o.value); setOpen(false); setActive(-1); };
  const move = (delta: number) => {
    if (!open) { setOpen(true); setActive(0); return; }
    const next = Math.max(0, Math.min(filtered.length - 1, active + delta));
    setActive(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter" && open && active >= 0 && filtered[active]) { e.preventDefault(); choose(filtered[active]); }
    else if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); }
  };

  return (
    <div className={comboWrap}>
      <input
        ref={inputRef}
        className={cx(inputClassName, "pr-9")}
        value={value}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label={rest["aria-label"]}
        autoComplete="off"
        onChange={(e) => { onChange(e.target.value); setShowAll(false); setOpen(true); setActive(-1); }}
        onFocus={() => { setShowAll(true); setOpen(true); }}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <button type="button" className="absolute top-0.5 right-0.5 bottom-0.5 w-8 rounded-md text-[0.8rem] text-muted hover:bg-surface-2 hover:text-fg" tabIndex={-1} aria-label={t("ui.showList")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => { (e.currentTarget.previousElementSibling as HTMLInputElement | null)?.focus(); setShowAll(true); setOpen((o) => !o); }}>▼</button>
      {open && (
        <ul id={listId} role="listbox" ref={listRef} className={listbox}>
          {filtered.length === 0 ? (
            <li className="px-[9px] py-[7px] text-[0.9rem] text-muted">{emptyText || t("ui.noMatch")}</li>
          ) : filtered.map((o, i) => (
            <li key={o.value + "|" + (o.label || "")} role="option" aria-selected={i === active}
              className="flex cursor-pointer items-baseline justify-between gap-2.5 rounded-md px-[9px] py-[7px] text-[0.9rem] text-fg aria-selected:bg-accent-soft"
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(o)}>
              <span className="flex min-w-0 items-baseline gap-2 [&>span:last-child]:truncate">
                <span className={valueClassName}>{o.display ?? o.value}</span>
                {o.label && <span className={o.display ? muted : undefined}>{o.label}</span>}
              </span>
              {o.hint && <span className="whitespace-nowrap text-[0.8rem] text-muted">{o.hint}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
