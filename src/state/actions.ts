import { createAction } from "@reduxjs/toolkit";
import type { Store } from "../types";

/** Scrittura sui dati, eseguita da writeSaga con lo Store attivo. */
export interface WriteRequest {
  fn: (s: Store) => Promise<unknown>;
  /** messaggio da mostrare se la scrittura riesce */
  okMsg?: string;
  /** riceve true se la scrittura è riuscita */
  resolve: (ok: boolean) => void;
}

// Il payload contiene funzioni: non serializzabile, escluso dal controllo in store.ts.
export const writeRequested = createAction<WriteRequest>("data/writeRequested");
