// Store sul servizio REST (futuro), attivo se VITE_API_URL è impostato.
//
// Contratto che il servizio deve esporre, per ogni collezione
// (restaurants, lunches, orders, colleagues, settings):
//   GET    {base}/{coll}        -> 200, array JSON di documenti, ognuno con il proprio "id"
//   PUT    {base}/{coll}/{id}   -> crea o sostituisce il documento (corpo: dati senza "id")
//   PATCH  {base}/{coll}/{id}   -> aggiorna solo i campi inviati
//   DELETE {base}/{coll}/{id}   -> elimina il documento
// Gli id li genera il client (UUID). Errori: 400 dati non validi, 401/403 accesso negato,
// 413 spazio finito, 429 troppe richieste. REST non avvisa dei cambi: le letture vanno a polling.
import type { CollectionName, Collections, Store, StoreError } from "./types";

const POLL_MS = 5000;

function errorFor(status: number): StoreError {
  if (status === 400) return { code: "invalid_argument" };
  if (status === 401 || status === 403) return { code: "revoked" };
  if (status === 413) return { code: "quota_exceeded" };
  if (status === 429) return { code: "resource_exhausted" };
  return { code: "unavailable", message: `HTTP ${status}` };
}

export function makeApiStore(baseUrl: string): Store {
  const base = baseUrl.replace(/\/+$/, "");

  async function request(method: string, path: string, body?: unknown): Promise<Response> {
    let res: Response;
    try {
      res = await fetch(`${base}/${path}`, {
        method,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw { code: "unavailable", message: "network" } satisfies StoreError;
    }
    if (!res.ok) throw errorFor(res.status);
    return res;
  }

  const docPath = (coll: CollectionName, id: string) => `${coll}/${encodeURIComponent(id)}`;

  return {
    listen(coll, cb, onErr) {
      let stopped = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const poll = async () => {
        try {
          const docs = (await (await request("GET", coll)).json()) as Collections[typeof coll][];
          if (!stopped) cb(Array.isArray(docs) ? docs : [], { fromCache: false });
        } catch (e) {
          if (!stopped) onErr?.(e as StoreError);
          // Accesso revocato: inutile riprovare.
          if ((e as StoreError).code === "revoked") return;
        }
        if (!stopped) timer = setTimeout(poll, POLL_MS);
      };
      poll();
      return () => { stopped = true; clearTimeout(timer); };
    },
    newId: () => crypto.randomUUID(),
    async set(coll, id, data) { await request("PUT", docPath(coll, id), data); },
    async update(coll, id, data) { await request("PATCH", docPath(coll, id), data); },
    async del(coll, id) { await request("DELETE", docPath(coll, id)); },
  };
}
