// Tutto l'I/O sui dati: connessione, sottoscrizioni alle collezioni, scritture, avvisi e toast.
// Lo Store attivo (non serializzabile) non sta nello stato Redux: connectSaga lo passa alle saga che lo usano.
import { eventChannel, type EventChannel } from "redux-saga";
import { all, call, delay, fork, put, race, select, take, takeEvery, takeLatest } from "redux-saga/effects";
import i18n from "../i18n";
import { COLLECTIONS, connectStore, type Connection } from "../store";
import type { CollectionName, Store, StoreError } from "../types";
import { writeRequested } from "./actions";
import { connected, noticeCleared, noticeSet, writeDenied } from "./connectionSlice";
import { collectionReceived, type CollectionReceived } from "./dataSlice";
import { selectAllLoaded } from "./selectors";
import type { RootState } from "./store";
import { lunchClosed, lunchOpened, TAB_KEY, tabSelected, toastHidden, toastShown } from "./uiSlice";
import { ls } from "../utils";

const OFFLINE_AFTER_MS = 10000;
const TOAST_MS = 2800;

type CollectionEvent = { docs: CollectionReceived["docs"]; fromCache: boolean } | { error: StoreError };

function collectionChannel(store: Store, coll: CollectionName): EventChannel<CollectionEvent> {
  return eventChannel<CollectionEvent>((emit) =>
    store.listen(
      coll,
      (docs, meta) => emit({ docs, fromCache: Boolean(meta?.fromCache) }),
      (error) => emit({ error: error ?? { code: "unknown" } }),
    ),
  );
}

function* subscribeSaga(store: Store, coll: CollectionName) {
  const chan: EventChannel<CollectionEvent> = yield call(collectionChannel, store, coll);
  try {
    while (true) {
      // Quando il canale si chiude (END) la saga termina da sola: qui arrivano solo eventi.
      const ev: CollectionEvent = yield take(chan);
      if ("error" in ev) {
        const code = ev.error.code;
        // "unavailable" (solo servizio REST): il polling continua e l'avviso sparisce da solo.
        yield put(noticeSet(code === "revoked" ? "revoked" : code === "unavailable" ? "offline" : "interrupted"));
        continue;
      }
      yield put(collectionReceived({ coll, docs: ev.docs, fromCache: ev.fromCache }));
      if (ev.fromCache) continue;
      const allLoaded: boolean = yield select(selectAllLoaded);
      if (allLoaded) yield put(noticeCleared("offline"));
    }
  } finally {
    chan.close();
  }
}

function* waitAllLoaded() {
  while (true) {
    const allLoaded: boolean = yield select(selectAllLoaded);
    if (allLoaded) return;
    yield take(collectionReceived.type);
  }
}

/** Se dopo 10 s non sono arrivate tutte le collezioni, avvisa che i dati non sono raggiungibili. */
function* offlineWatchdog() {
  const { timeout }: { timeout?: true } = yield race({
    loaded: call(waitAllLoaded),
    timeout: delay(OFFLINE_AFTER_MS, true),
  });
  if (timeout) yield put(noticeSet("offline"));
}

function* writeSaga(store: Store, { payload: { fn, okMsg, resolve } }: ReturnType<typeof writeRequested>) {
  try {
    yield call(fn, store);
    if (okMsg) yield put(toastShown(okMsg));
    resolve(true);
  } catch (e) {
    const code = (e as StoreError | undefined)?.code;
    const mode: RootState["connection"]["mode"] = yield select((s: RootState) => s.connection.mode);
    if ((code === "invalid_argument" && mode === "shared") || code === "revoked") {
      yield put(writeDenied());
      yield put(toastShown(i18n.t("app.noPermission")));
    } else if (code === "quota_exceeded") yield put(toastShown(i18n.t("app.quotaExceeded")));
    else if (code === "resource_exhausted") yield put(toastShown(i18n.t("app.rateLimited")));
    else yield put(toastShown(i18n.t("app.saveFailed")));
    resolve(false);
  }
}

function* hideToastLater() {
  yield delay(TOAST_MS);
  yield put(toastHidden());
}

/** Cambio di vista: si torna in cima; la scheda scelta dal menu resta salvata nel browser. */
function* navigationSaga(action: { type: string; payload?: unknown }) {
  if (tabSelected.match(action)) yield call([ls, ls.set], TAB_KEY, action.payload);
  if (typeof window !== "undefined" && typeof window.scrollTo === "function") yield call([window, window.scrollTo], 0, 0);
}

function* connectSaga() {
  const conn: Connection = yield call(connectStore);
  const store = conn.store!;
  yield put(connected({ mode: conn.mode, canWrite: conn.canWrite }));
  // Le scritture arrivano solo a connessione avvenuta: prima l'interfaccia mostra il caricamento.
  yield takeEvery(writeRequested.type, writeSaga, store);
  yield fork(offlineWatchdog);
  yield all(COLLECTIONS.map((coll) => fork(subscribeSaga, store, coll)));
}

export default function* rootSaga() {
  yield takeLatest(toastShown.type, hideToastLater);
  yield takeEvery([tabSelected.type, lunchOpened.type, lunchClosed.type], navigationSaga);
  yield fork(connectSaga);
}
