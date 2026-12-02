// Classi Tailwind condivise. Ogni variante contiene i propri colori (mai due bg-/text- in conflitto
// nella stessa lista), così non dipende dall'ordine delle regole nel CSS generato.

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

// Layout
export const row = "flex flex-wrap items-center gap-2.5";
export const between = "justify-between";
export const stack = "grid gap-2.5";
export const grid2 = "grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3";

// Testo
export const muted = "text-muted";
export const small = "text-[0.85rem]";
export const mono = "font-mono tabular-nums";
export const num = "whitespace-nowrap tabular-nums";
export const err = "text-[0.88rem] text-danger";
export const sectionLabel = "text-[0.85rem] font-medium text-muted";

// Contenitori
const panelBase = "grid min-w-0 rounded-[10px] border border-line bg-surface";
export const panel = cx(panelBase, "gap-3.5 p-[18px]");
export const panelFlush = cx(panelBase, "gap-0 px-[18px] py-1.5");
export const empty = cx(panelBase, "justify-items-center gap-2.5 px-3 py-7 text-center text-muted");
export const emptyTitle = "font-display text-[1.1rem] font-bold text-fg";

// Pulsanti
const btnBase = "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border text-[0.9rem] font-semibold disabled:cursor-not-allowed disabled:opacity-50";
export const btn = cx(btnBase, "border-line bg-surface px-3.5 py-2 text-fg hover:bg-surface-2");
export const btnPrimary = cx(btnBase, "border-accent bg-accent px-3.5 py-2 text-accent-fg hover:brightness-110");
export const btnGhost = cx(btnBase, "border-transparent bg-transparent px-2 py-2 text-muted hover:bg-surface-2 hover:text-fg");
export const btnDanger = cx(btnBase, "border-line bg-surface px-3.5 py-2 text-danger hover:bg-danger-soft");
export const btnDangerArmed = cx(btnBase, "border-danger bg-danger px-3.5 py-2 text-surface");
export const btnSmall = cx(btnBase, "border-transparent bg-transparent px-2 py-0.5 text-[0.8rem] text-muted hover:bg-surface-2 hover:text-fg");
export const link = "border-0 bg-transparent p-0 text-[0.9rem] font-medium text-accent hover:underline";

// Campi
export const field = "w-full min-w-0 rounded-lg border border-line bg-bg px-[11px] py-[9px] text-[15px] text-fg placeholder:text-muted/70";
export const fieldLabel = "grid min-w-0 gap-1 text-[0.82rem] font-medium text-muted";
export const req = "ml-0.5 text-danger";
export const checkbox = "m-0 size-4 accent-accent";

/** Casella con etichetta a forma di pulsante (ristoranti, "Includi i nomi", "Pagato"). */
export const check = (on: boolean, opts: { locked?: boolean; compact?: boolean } = {}) =>
  cx(
    "inline-flex items-center gap-2 rounded-lg border",
    opts.compact ? "px-2.5 py-1 text-[0.85rem]" : "px-3 py-[7px] text-[0.92rem]",
    on ? "border-accent bg-accent-soft" : "border-line bg-bg",
    opts.locked ? "cursor-default opacity-75" : "cursor-pointer",
  );

// Etichette
const pillBase = "inline-block self-start justify-self-start whitespace-nowrap rounded-full px-[9px] py-[3px] text-[0.72rem] font-semibold uppercase tracking-[0.06em]";
export const pillOpen = cx(pillBase, "bg-accent-soft text-accent");
export const pillSent = cx(pillBase, "bg-surface-2 text-muted");
export const pillDue = cx(pillBase, "bg-warn-soft text-warn");
export const chip = "inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-[3px] text-[0.85rem]";
export const badge = "rounded-md bg-warn-soft px-[7px] py-px text-[0.7rem] font-semibold uppercase tracking-[0.05em] text-warn";
export const code = "rounded-[5px] bg-surface-2 px-1.5 py-px font-mono text-[0.82rem] tabular-nums";
export const method = "inline-block rounded-full bg-accent-soft px-[9px] py-0.5 text-[0.78rem] font-semibold text-accent";

// Avvisi
const bannerBase = "rounded-[10px] px-3.5 py-2.5 text-[0.9rem] text-fg";
export const banner = cx(bannerBase, "bg-warn-soft");
export const bannerInfo = cx(bannerBase, "bg-accent-soft");
export const bannerDue = cx(bannerBase, "grid gap-2 border-l-4 border-warn bg-warn-soft");

// Testi da copiare
export const copyText = "m-0 whitespace-pre-wrap break-words rounded-lg bg-surface-2 px-3 py-2.5 font-mono text-[0.82rem] leading-normal";

// Righe di tabella fatte a griglia
export const tableHead = "text-[0.75rem] font-semibold uppercase tracking-[0.06em] text-muted";

// Righe di elenco con separatore (ristoranti, colleghi)
export const listRow = "flex flex-wrap items-center justify-between gap-2.5 border-t border-line py-3 first:border-t-0";
export const listTitle = "font-display text-[1.05rem] font-bold";

// Totali
export const total = "flex items-baseline justify-between border-t-2 border-fg pt-2 font-semibold";
export const totalNum = "whitespace-nowrap font-display text-[1.2rem] tabular-nums";
export const payline = "flex flex-wrap items-center gap-2 text-[0.9rem]";

// Tendine (Combobox, metodi di pagamento)
export const comboWrap = "relative min-w-0";
export const listbox = "absolute top-[calc(100%+4px)] right-0 left-0 z-20 m-0 max-h-[260px] min-w-[220px] list-none overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-[0_8px_24px_rgb(0_0_0/0.14)]";
