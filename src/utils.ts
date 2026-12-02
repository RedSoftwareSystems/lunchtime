// Helper puri: soldi (in centesimi), date, raggruppamenti, testi da copiare.
import type { Colleague, Lunch, Order, PaymentMethod, Restaurant, RestaurantPayment } from "./types";
import i18n, { locale } from "./i18n";

export const ls = {
  get(k: string, d: string): string { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k: string, v: string): void { try { localStorage.setItem(k, v); } catch { /* storage non disponibile */ } },
};

// Formati di numeri e date: seguono la lingua scelta (i prezzi restano in euro).
const eurFmts = new Map<string, Intl.NumberFormat>();
export function euro(cents: number | null | undefined): string {
  const l = locale();
  if (!eurFmts.has(l)) eurFmts.set(l, new Intl.NumberFormat(l, { style: "currency", currency: "EUR" }));
  return eurFmts.get(l)!.format((cents || 0) / 100);
}
/** Separatore decimale della lingua in uso: "," in italiano, "." in inglese. */
const decimalSep = () => new Intl.NumberFormat(locale()).formatToParts(1.5).find((p) => p.type === "decimal")?.value || ",";

/** "7,50" | "7.50" | "€ 7" | "1.000,50" | "1,000.50" -> centesimi; null se non valido. */
export function parsePrice(str: string | number | null | undefined): number | null {
  let s = String(str ?? "").trim().replace(/[€\s]/g, "");
  if (!s) return null;
  // Con entrambi i separatori, quello più a destra è il decimale.
  if (s.includes(",") && s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(/,/g, "");
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
export const priceInput = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(".", decimalSep()));

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const dateObj = (iso: string) => new Date(iso + "T12:00:00");
export const fmtDateLong = (iso: string) => (iso ? dateObj(iso).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "");
export const fmtDay = (iso: string) => String(dateObj(iso).getDate());
export const fmtMon = (iso: string) => dateObj(iso).toLocaleDateString(locale(), { month: "short" }).replace(".", "");
export const fmtWeekday = (iso: string) => dateObj(iso).toLocaleDateString(locale(), { weekday: "long" });
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const personKey = (n: string | undefined) => String(n || "").trim().toLowerCase().replace(/\s+/g, " ");
export const codeKey = (c: string | undefined) => String(c || "").trim().toLowerCase();
export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, locale(), { sensitivity: "base" });

type Coded = { code?: string; name?: string; dishName?: string };
export const byCode = (a: Coded, b: Coded) =>
  String(a.code || "~").localeCompare(String(b.code || "~"), locale(), { numeric: true }) ||
  String(a.dishName ?? a.name ?? "").localeCompare(String(b.dishName ?? b.name ?? ""), locale());

/** Trasforma un nome salvato nel nome da mostrare. */
export type NameLabel = (name: string) => string;
export const plainName: NameLabel = (n) => n.trim();

/** "Maria Rossi" -> "Mari" se il collega ha un soprannome (si mostra solo quello). */
export function makeNameLabel(list: { name: string; nickname?: string }[]): NameLabel {
  const nick = new Map(list.filter((c) => c.nickname).map((c) => [personKey(c.name), c.nickname!]));
  return (name) => {
    const n = name.trim();
    const k = nick.get(personKey(n));
    return k || n;
  };
}

export const lineTotal = (o: Order) => (o.unitPrice || 0) * (o.qty || 0);
export const sum = (orders: Order[]) => orders.reduce((t, o) => t + lineTotal(o), 0);
export const pieces = (orders: Order[]) => orders.reduce((t, o) => t + (o.qty || 0), 0);

export interface Person {
  name: string;
  orders: Order[];
}
export function peopleOf(orders: Order[], canon: NameLabel = plainName): Person[] {
  const m = new Map<string, Person>();
  for (const o of orders) {
    const name = canon(o.colleague);
    const k = personKey(name);
    if (!m.has(k)) m.set(k, { name, orders: [] });
    m.get(k)!.orders.push(o);
  }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, locale()));
}

export interface AggregatedLine {
  key: string;
  code: string;
  dishName: string;
  unitPrice: number;
  custom: boolean;
  qty: number;
  notes: { text: string; qty: number; who: string }[];
  names: string[];
}
/** Righe per il ristorante: stessi codice+pietanza+prezzo sommati. */
export function aggregate(orders: Order[], label: NameLabel = plainName): AggregatedLine[] {
  const m = new Map<string, AggregatedLine>();
  for (const o of orders) {
    const k = `${codeKey(o.code)}|${o.dishName}|${o.unitPrice}`;
    if (!m.has(k)) m.set(k, { key: k, code: o.code, dishName: o.dishName, unitPrice: o.unitPrice, custom: o.custom, qty: 0, notes: [], names: [] });
    const a = m.get(k)!;
    a.qty += o.qty;
    const who = label(o.colleague);
    a.names.push(o.qty > 1 ? `${who} ×${o.qty}` : who);
    if (o.note) a.notes.push({ text: o.note, qty: o.qty, who });
  }
  return [...m.values()].sort(byCode);
}

/** Ristoranti del pranzo + eventuali ristoranti tolti che hanno ancora ordini. */
export function lunchRestIds(lunch: Lunch, orders: Order[]): string[] {
  const ids = [...(lunch.restaurantIds || [])];
  for (const o of orders) if (!ids.includes(o.restaurantId)) ids.push(o.restaurantId);
  return ids;
}

export interface MenuRowInput { code: string; name: string; price: string }
/** Testo incollato "codice;pietanza;prezzo" (o con tab) -> righe del menu. */
export function parsePaste(text: string): { rows: MenuRowInput[]; bad: string[] } {
  const rows: MenuRowInput[] = [], bad: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\t|;/).map((s) => s.trim());
    if (parts.length < 3) { bad.push(line); continue; }
    const price = parts[parts.length - 1], code = parts[0], name = parts.slice(1, -1).join(" ");
    if (parsePrice(price) == null || !name) { bad.push(line); continue; }
    rows.push({ code, name, price });
  }
  return { rows, bad };
}

export function restaurantText(p: { date: string; restaurant?: Restaurant; name: string; agg: AggregatedLine[]; includeNames: boolean }): string {
  const { date, restaurant, name, agg, includeNames } = p;
  const lines = [i18n.t("copy.orderTitle", { date: fmtDateLong(date) }), name + (restaurant?.phone ? ` (${restaurant.phone})` : ""), ""];
  for (const a of agg) {
    lines.push(`${a.qty} × ${a.code ? `[${a.code}] ` : ""}${a.dishName}` + (includeNames ? ` (${a.names.join(", ")})` : ""));
    for (const n of a.notes) lines.push(`    · ${n.text}${n.qty > 1 ? ` (×${n.qty})` : ""}${includeNames ? ` – ${n.who}` : ""}`);
  }
  const count = agg.reduce((t, a) => t + a.qty, 0);
  const tot = agg.reduce((t, a) => t + a.qty * a.unitPrice, 0);
  lines.push("", `${i18n.t("copy.total", { amount: euro(tot) })} · ${i18n.t("copy.dishes", { count })}`);
  return lines.join("\n");
}

// Satispay e PayPal sono nomi propri; "contanti" si traduce (getter: segue il cambio di lingua).
export const PAYMENT_METHODS: { readonly id: PaymentMethod; readonly label: string }[] = [
  { id: "satispay", label: "Satispay" },
  { id: "paypal", label: "PayPal" },
  { id: "contanti", get label() { return i18n.t("payment.cash"); } },
];
const methodLabel = (m: PaymentMethod) => PAYMENT_METHODS.find((x) => x.id === m)?.label ?? m;
/** "Satispay, PayPal o Contanti" / "Satispay, PayPal, or Cash" */
export function methodsText(methods: PaymentMethod[] | undefined): string {
  const ls = PAYMENT_METHODS.filter((m) => methods?.includes(m.id)).map((m) => methodLabel(m.id));
  return new Intl.ListFormat(locale(), { type: "disjunction" }).format(ls);
}
/** "Paga Maria Rossi · rimborsi con Satispay o Contanti", "" se non impostato */
export function paymentLine(pay: RestaurantPayment, label: NameLabel = plainName): string {
  const m = methodsText(pay.paymentMethods);
  if (!pay.payer && !m) return "";
  return [pay.payer ? i18n.t("copy.pays", { name: label(pay.payer) }) : "", m ? i18n.t("copy.refundWith", { methods: m }) : ""].filter(Boolean).join(" · ");
}

/** Testo delle quote di un ristorante del pranzo, da incollare in chat. */
export function sharesText(p: { lunch: Lunch; restaurant: string; pay: RestaurantPayment; people: Person[]; label?: NameLabel; canon?: NameLabel; links?: { label: string; url: string }[] }): string {
  const { lunch, restaurant, pay, people, label = plainName, canon = plainName, links = [] } = p;
  const lines = [i18n.t("copy.sharesTitle", { date: fmtDateLong(lunch.date) }), restaurant, ""];
  for (const x of people) {
    const st = isPayerName(pay, x.name, canon) ? " " + i18n.t("copy.collects") : isPaid(pay, x.name, canon) ? " " + i18n.t("copy.paid") : "";
    lines.push(`${label(x.name)}: ${euro(sum(x.orders))}${st}`);
  }
  lines.push("", i18n.t("copy.total", { amount: euro(people.reduce((t, x) => t + sum(x.orders), 0)) }));
  const line = paymentLine(pay, label);
  if (line) lines.push(line.charAt(0).toUpperCase() + line.slice(1));
  for (const l of links) lines.push(`${l.label}: ${l.url}`);
  return lines.join("\n");
}

/** "@Azienda.IT " -> "azienda.it" */
export const normalizeDomain = (d: string) => d.trim().toLowerCase().replace(/^@+/, "");

/** Messaggio d'errore per una mail aziendale non valida, "" se va bene. */
export function emailError(email: string, domain: string): string {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return i18n.t("errors.emailInvalid");
  if (domain && !email.endsWith("@" + domain)) return i18n.t("errors.emailDomain", { domain });
  return "";
}

/** Opzioni della tendina colleghi: nome, soprannome tra virgolette, mail. */
export function colleagueOptions(list: Colleague[]) {
  // Nel campo va il soprannome; al salvataggio resolveColleague lo trasforma nel nome completo.
  return list.map((c) => (c.nickname ? { value: c.nickname, label: c.name, hint: c.email } : { value: c.name, hint: c.email }));
}

/** Testo scritto nel campo -> nome del collega: un soprannome viene sostituito dal nome completo. */
export function resolveColleague(text: string, list: Colleague[]): string {
  const t = text.trim().replace(/\s+/g, " ");
  // "Mari (Maria Rossi)", come lo mostra il campo dopo la scelta dalla tendina
  const m = /^(.+?)\s*\((.+)\)$/.exec(t);
  if (m) {
    const byName = list.find((c) => personKey(c.name) === personKey(m[2]));
    if (byName) return byName.name;
  }
  const k = personKey(t);
  const hit = list.find((c) => personKey(c.name) === k || (c.nickname && personKey(c.nickname) === k));
  return hit ? hit.name : t;
}

export type LinkMethod = "satispay" | "paypal";

/** Link incollato dall'app (es. "paypal.me/mario") -> "https://paypal.me/mario"; "" se vuoto; null se non è un link web. */
export function normalizePayUrl(text: string): string | null {
  const t = text.trim();
  if (!t) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") ? u.toString() : null;
  } catch { return null; }
}

/** Link di pagamento di chi paga, solo per i metodi accettati per quel ristorante. */
export function payerLinks(pay: RestaurantPayment, list: Colleague[]): { method: LinkMethod; label: string; url: string }[] {
  if (!pay.payer) return [];
  const k = personKey(resolveColleague(pay.payer, list));
  const c = list.find((x) => personKey(x.name) === k);
  if (!c) return [];
  const out: { method: LinkMethod; label: string; url: string }[] = [];
  if (c.satispayUrl && pay.paymentMethods?.includes("satispay")) out.push({ method: "satispay", label: "Satispay", url: c.satispayUrl });
  if (c.paypalUrl && pay.paymentMethods?.includes("paypal")) out.push({ method: "paypal", label: "PayPal", url: c.paypalUrl });
  return out;
}

/**
 * Pagamento di un ristorante del pranzo. I pranzi vecchi hanno un pagamento unico sul pranzo:
 * vale per ogni ristorante che non ha una voce propria in payments.
 */
export function paymentFor(lunch: Lunch, rid: string): RestaurantPayment {
  return lunch.payments?.[rid] ?? { payer: lunch.payer, paymentMethods: lunch.paymentMethods, paid: lunch.paid };
}

/** true se questo collega è chi paga il ristorante (la sua quota non va rimborsata). */
export const isPayerName = (pay: RestaurantPayment, name: string, canon: NameLabel = plainName) =>
  !!pay.payer && personKey(canon(pay.payer)) === personKey(canon(name));
/** true se chi paga ha segnato la quota di questo collega come pagata. */
export const isPaid = (pay: RestaurantPayment, name: string, canon: NameLabel = plainName) =>
  !!(pay.paid?.[personKey(canon(name))] ?? pay.paid?.[personKey(name)]);

export interface Debt {
  rid: string;
  payer: string;
  person: Person;
}
/** Quote non ancora segnate come pagate, una per collega e ristorante (solo dove chi paga è impostato; chi paga è escluso). */
export function unpaidShares(lunch: Lunch, orders: Order[], canon: NameLabel = plainName): Debt[] {
  const out: Debt[] = [];
  for (const rid of lunchRestIds(lunch, orders)) {
    const pay = paymentFor(lunch, rid);
    if (!pay.payer) continue;
    for (const person of peopleOf(orders.filter((o) => o.restaurantId === rid), canon)) {
      if (!isPayerName(pay, person.name, canon) && !isPaid(pay, person.name, canon) && sum(person.orders) > 0) out.push({ rid, payer: pay.payer, person });
    }
  }
  return out;
}
