import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { ls } from "../utils";

export type Tab = "pranzi" | "ristoranti" | "colleghi" | "storico";
export type LunchSub = "ordini" | "riepilogo";
export const TABS: Tab[] = ["pranzi", "ristoranti", "colleghi", "storico"];
export const TAB_KEY = "pranzo-tab";

export interface UiState {
  toast: string;
  tab: Tab;
  /** pranzo aperto nella scheda Pranzi, con la sotto-vista e il ristorante (tab) da mostrare */
  lunchView: { id: string; sub: LunchSub; rid?: string } | null;
}

function initialTab(): Tab {
  const t = ls.get(TAB_KEY, "pranzi") as Tab;
  return TABS.includes(t) ? t : "pranzi";
}

const uiSlice = createSlice({
  name: "ui",
  initialState: (): UiState => ({ toast: "", tab: initialTab(), lunchView: null }),
  reducers: {
    toastShown(state, { payload }: PayloadAction<string>) { state.toast = payload; },
    toastHidden(state) { state.toast = ""; },
    /** scelta di una scheda dal menu (viene ricordata nel browser) */
    tabSelected(state, { payload }: PayloadAction<Tab>) { state.tab = payload; state.lunchView = null; },
    lunchOpened(state, { payload }: PayloadAction<{ id: string; sub?: LunchSub; rid?: string }>) {
      state.tab = "pranzi";
      state.lunchView = { id: payload.id, sub: payload.sub ?? "ordini", rid: payload.rid };
    },
    lunchClosed(state, { payload }: PayloadAction<Tab | undefined>) { state.tab = payload ?? "pranzi"; state.lunchView = null; },
  },
});

export const { toastShown, toastHidden, tabSelected, lunchOpened, lunchClosed } = uiSlice.actions;
export default uiSlice.reducer;
