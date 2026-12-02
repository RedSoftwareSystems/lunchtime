// Implementazioni della stessa interfaccia Store, in ordine di scelta:
// - "api":    servizio REST, se VITE_API_URL è impostato (vedi api.ts)
// - "shared": database condiviso dell'artifact claude.ai (tutti i colleghi vedono gli stessi dati)
// - "local":  localStorage, usato in sviluppo (npm run dev) o se il db non è disponibile.
import { makeApiStore } from "./api";
import type { CollectionName, Collections, Store, StoreMode } from "./types";

export const COLLECTIONS: CollectionName[] = ["restaurants", "lunches", "orders", "colleagues", "settings"];

function makeDbStore(db: ClaudeDB): Store {
  return {
    listen(coll, cb, onErr) {
      return db.collection(coll).onSnapshot(
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Collections[typeof coll]), snap.metadata),
        onErr,
      );
    },
    newId: (coll) => db.collection(coll).doc().id,
    set: (coll, id, data) => db.doc(`${coll}/${id}`).set(data as Record<string, unknown>),
    update: (coll, id, data) => db.doc(`${coll}/${id}`).update(data as Record<string, unknown>),
    del: (coll, id) => db.doc(`${coll}/${id}`).delete(),
  };
}

type LocalData = Partial<Record<CollectionName, Record<string, object>>>;
type Listener = (docs: never[], meta: { fromCache: boolean }) => void;

function makeLocalStore(): Store {
  const KEY = "pranzo-local-v1";
  let data: LocalData = {};
  try { data = JSON.parse(localStorage.getItem(KEY) ?? "null") || {}; } catch { /* vuoto */ }
  const subs: Partial<Record<CollectionName, Listener[]>> = {};
  const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* pieno o bloccato */ } };
  const emit = (c: CollectionName) => {
    const docs = Object.entries(data[c] || {}).map(([id, v]) => ({ id, ...v })) as never[];
    (subs[c] || []).forEach((cb) => cb(docs, { fromCache: false }));
  };
  return {
    listen(c, cb) {
      const fn = cb as unknown as Listener;
      const list: Listener[] = (subs[c] ??= []);
      list.push(fn);
      setTimeout(() => emit(c));
      return () => { subs[c] = (subs[c] || []).filter((x) => x !== fn); };
    },
    newId: () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    async set(c, id, d) { const coll: Record<string, object> = (data[c] ??= {}); coll[id] = clone(d); save(); emit(c); },
    async update(c, id, d) {
      const cur = data[c]?.[id];
      if (!cur) throw { code: "invalid_argument" };
      Object.assign(cur, clone(d)); save(); emit(c);
    },
    async del(c, id) { if (data[c]) delete data[c]![id]; save(); emit(c); },
  };
}

export interface Connection {
  store: Store | null;
  mode: StoreMode;
  canWrite: boolean;
}

export async function connectStore(): Promise<Connection> {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (apiUrl) return { store: makeApiStore(apiUrl), mode: "api", canWrite: true };
  const claude = window.claude;
  if (claude && typeof claude.use === "function") {
    const [db, user] = await Promise.all([
      claude.use("db").catch(() => null),
      claude.use("user").catch(() => null),
    ]);
    if (db) {
      let canWrite = true;
      try { if ((await user?.can("data.write")) === false) canWrite = false; } catch { /* non noto */ }
      return { store: makeDbStore(db), mode: "shared", canWrite };
    }
  }
  return { store: makeLocalStore(), mode: "local", canWrite: true };
}
