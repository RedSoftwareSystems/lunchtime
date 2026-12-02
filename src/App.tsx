import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { COLLECTIONS, connectStore, type Connection } from "./store";
import type { ById, Colleague, CollectionName, Lunch, Order, Restaurant, Settings, Store, StoreError } from "./types";
import { byName, ls, makeNameLabel, resolveColleague, unpaidShares, type NameLabel } from "./utils";
import LunchList from "./components/LunchList";
import LunchDetail from "./components/LunchDetail";
import Restaurants from "./components/Restaurants";
import History from "./components/History";
import Colleagues from "./components/Colleagues";
import ThemeSwitch from "./components/ThemeSwitch";
import { banner, cx, empty, emptyTitle } from "./cls";

type Tab = "pranzi" | "ristoranti" | "colleghi" | "storico";
export type LunchSub = "ordini" | "riepilogo";
type Data = { restaurants: ById<Restaurant>; lunches: ById<Lunch>; orders: ById<Order>; colleagues: ById<Colleague>; settings: ById<Settings> };

export interface AppContext extends Data {
  restaurantsSorted: Restaurant[];
  colleaguesSorted: Colleague[];
  /** nome da mostrare: soprannome prima, se c'è */
  nameLabel: NameLabel;
  /** nome canonico: soprannome o nome scritto -> nome completo del collega registrato */
  canon: NameLabel;
  /** dominio mail aziendale senza @, "" se non impostato */
  emailDomain: string;
  restName: (id: string) => string;
  lunchOrders: (lunchId: string) => Order[];
  allOrders: Order[];
  canWrite: boolean;
  /** Esegue una scrittura, mostra un messaggio e gestisce gli errori. true se riuscita. */
  write: (fn: (s: Store) => Promise<unknown>, okMsg?: string) => Promise<boolean>;
  toast: (msg: string) => void;
  openLunch: (id: string, sub?: LunchSub) => void;
  closeLunch: (toTab?: Tab) => void;
}

const AppCtx = createContext<AppContext | null>(null);
export function useApp(): AppContext {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp fuori da <App>");
  return ctx;
}

const TABS: Tab[] = ["pranzi", "ristoranti", "colleghi", "storico"];
const TAB_LABEL: Record<Tab, string> = { pranzi: "Pranzi", ristoranti: "Ristoranti", colleghi: "Colleghi", storico: "Storico" };

export default function App() {
  const [conn, setConn] = useState<Connection>({ store: null, mode: "loading", canWrite: true });
  const [data, setData] = useState<Data>({ restaurants: {}, lunches: {}, orders: {}, colleagues: {}, settings: {} });
  const [loaded, setLoaded] = useState<Partial<Record<CollectionName, boolean>>>({});
  const [notice, setNotice] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [tab, setTab] = useState<Tab>(() => { const t = ls.get("pranzo-tab", "pranzi") as Tab; return TABS.includes(t) ? t : "pranzi"; });
  const [lunchView, setLunchView] = useState<{ id: string; sub: LunchSub } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2800);
  }, []);

  // Connessione e sottoscrizioni: una volta sola.
  useEffect(() => {
    let unsubs: Array<() => void> = [], timer: ReturnType<typeof setTimeout> | undefined, cancelled = false;
    connectStore().then((c) => {
      if (cancelled) return;
      setConn(c);
      timer = setTimeout(() => setNotice((n) => n || "Non riesco a raggiungere i dati condivisi. Controlla la connessione: la pagina si aggiorna da sola appena torna disponibile."), 10000);
      const store = c.store!;
      const done = new Set<CollectionName>();
      unsubs = COLLECTIONS.map((coll) => store.listen(coll, (docs, meta) => {
        setData((d) => ({ ...d, [coll]: Object.fromEntries(docs.map((x) => [x.id, x])) }));
        if (!meta?.fromCache) {
          done.add(coll);
          setLoaded((l) => (l[coll] ? l : { ...l, [coll]: true }));
          if (done.size === COLLECTIONS.length) { clearTimeout(timer); setNotice((n) => (n.startsWith("Non riesco") ? "" : n)); }
        }
      }, (err: StoreError) => {
        clearTimeout(timer);
        setNotice(err?.code === "revoked" ? "L'accesso ai dati di questa pagina non è più disponibile." : "Aggiornamento dei dati interrotto. Ricarica la pagina per riprovare.");
      }));
    });
    return () => { cancelled = true; clearTimeout(timer); unsubs.forEach((u) => u && u()); };
  }, []);

  const write = useCallback<AppContext["write"]>(async (fn, okMsg) => {
    if (!conn.store) return false;
    try { await fn(conn.store); if (okMsg) toast(okMsg); return true; }
    catch (e) {
      const code = (e as StoreError | undefined)?.code;
      if ((code === "invalid_argument" && conn.mode === "shared") || code === "revoked") {
        setConn((c) => ({ ...c, canWrite: false })); toast("Non hai il permesso di modificare questa pagina.");
      } else if (code === "quota_exceeded") toast("Spazio dati esaurito: elimina qualche pranzo vecchio dallo storico.");
      else if (code === "resource_exhausted") toast("Troppe modifiche in poco tempo: riprova tra qualche secondo.");
      else toast("Salvataggio non riuscito. Riprova.");
      return false;
    }
  }, [conn, toast]);

  const ctx = useMemo<AppContext>(() => {
    const cols = Object.values(data.colleagues);
    const canon: NameLabel = (n) => resolveColleague(n, cols);
    const labelBase = makeNameLabel(cols);
    const restaurants = Object.values(data.restaurants).sort(byName);
    const orders = Object.values(data.orders);
    return {
      ...data,
      restaurantsSorted: restaurants,
      colleaguesSorted: Object.values(data.colleagues).sort(byName),
      nameLabel: (n: string) => labelBase(canon(n)),
      canon,
      emailDomain: data.settings.general?.emailDomain || "",
      restName: (id: string) => data.restaurants[id]?.name || "Ristorante eliminato",
      lunchOrders: (lid: string) => orders.filter((o) => o.lunchId === lid).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)),
      allOrders: orders,
      canWrite: conn.canWrite,
      write, toast,
      openLunch: (id: string, sub: LunchSub = "ordini") => { setTab("pranzi"); setLunchView({ id, sub }); window.scrollTo(0, 0); },
      closeLunch: (toTab: Tab = "pranzi") => { setTab(toTab); setLunchView(null); window.scrollTo(0, 0); },
    };
  }, [data, conn, write, toast]);

  const goTab = (t: Tab) => { setTab(t); setLunchView(null); ls.set("pranzo-tab", t); window.scrollTo(0, 0); };
  const openCount = Object.values(data.lunches).filter((l) => l.status !== "inviato").length;
  // Pranzi già inviati con quote ancora da pagare: segnalati sulla scheda Storico.
  const unpaidSent = Object.values(data.lunches).filter((l) => l.status === "inviato" && unpaidShares(l, ctx.lunchOrders(l.id), ctx.canon).length > 0).length;
  const lunch = lunchView && data.lunches[lunchView.id];
  const ready = conn.mode !== "loading" && (loaded.lunches || notice);

  const tabCls = (active: boolean) => cx(
    "inline-flex items-center gap-1.5 rounded-full border-0 px-3.5 py-[7px] text-[0.9rem] font-medium",
    active ? "bg-surface text-fg shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "bg-transparent text-muted hover:text-fg",
  );
  const countCls = "rounded-full px-[7px] text-[0.72rem] leading-[1.6]";

  return (
    <AppCtx.Provider value={ctx}>
      <div className="mx-auto grid max-w-[960px] gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3 pt-5 pb-1">
          <div className="flex items-baseline gap-2.5">
            <b className="font-display text-[1.3rem]">LunchTime</b>
            <span className="text-[0.85rem] text-muted">prenotazioni pranzo condivise</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <nav className="flex gap-1 rounded-full bg-surface-2 p-1" aria-label="Sezioni">
              {TABS.map((t) => (
                <button key={t} className={tabCls(tab === t)} aria-current={tab === t ? "page" : undefined} onClick={() => goTab(t)}>
                  {TAB_LABEL[t]}
                  {t === "pranzi" && openCount > 0 && <span className={cx(countCls, "bg-accent text-accent-fg")}>{openCount}</span>}
                  {t === "storico" && unpaidSent > 0 && <span className={cx(countCls, "bg-warn text-surface")} title="Pranzi con quote ancora aperte">{unpaidSent}</span>}
                </button>
              ))}
            </nav>
            <ThemeSwitch />
          </div>
        </header>

        {conn.mode === "local" && (
          <div className={banner}>Modalità locale: i dati restano solo in questo browser. Apri la pagina dal link condiviso su claude.ai per vedere gli ordini dei colleghi.</div>
        )}
        {conn.mode === "shared" && !conn.canWrite && (
          <div className={banner}>Puoi consultare i pranzi ma non modificarli. Chiedi a chi ha condiviso la pagina l'accesso come Contributor.</div>
        )}
        {notice && <div className={banner}>{notice}</div>}

        {!ready ? (
          <div className={empty}><b className={emptyTitle}>Carico i pranzi…</b><p>Un attimo, sto leggendo ordini e ristoranti condivisi.</p></div>
        ) : tab === "pranzi" ? (
          lunch ? <LunchDetail key={lunch.id} lunch={lunch} initialSub={lunchView.sub} /> : <LunchList />
        ) : tab === "ristoranti" ? <Restaurants /> : tab === "colleghi" ? <Colleagues /> : <History />}
      </div>
      {toastMsg && (
        <div role="status" className="fixed bottom-[calc(18px+env(safe-area-inset-bottom,0px))] left-1/2 z-20 max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg bg-fg px-4 py-2.5 text-[0.9rem] text-bg shadow-[0_6px_20px_rgb(0_0_0/0.2)] motion-safe:animate-rise">
          {toastMsg}
        </div>
      )}
    </AppCtx.Provider>
  );
}
