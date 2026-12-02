import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { StoreMode } from "../types";

/** Avviso sulla connessione ai dati: chiave del testo in app.* ("" = nessun avviso) */
export type Notice = "" | "offline" | "revoked" | "interrupted";

export interface ConnectionState {
  mode: StoreMode;
  canWrite: boolean;
  notice: Notice;
}

const initialState: ConnectionState = { mode: "loading", canWrite: true, notice: "" };

const connectionSlice = createSlice({
  name: "connection",
  initialState,
  reducers: {
    connected(state, { payload }: PayloadAction<{ mode: StoreMode; canWrite: boolean }>) {
      state.mode = payload.mode;
      state.canWrite = payload.canWrite;
    },
    /** Imposta l'avviso. "offline" non sostituisce un avviso già presente (più grave). */
    noticeSet(state, { payload }: PayloadAction<Exclude<Notice, "">>) {
      if (payload === "offline" && state.notice) return;
      state.notice = payload;
    },
    /** Toglie l'avviso solo se è quello indicato. */
    noticeCleared(state, { payload }: PayloadAction<Exclude<Notice, "">>) {
      if (state.notice === payload) state.notice = "";
    },
    writeDenied(state) {
      state.canWrite = false;
    },
  },
});

export const { connected, noticeSet, noticeCleared, writeDenied } = connectionSlice.actions;
export default connectionSlice.reducer;
