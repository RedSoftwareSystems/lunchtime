import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ById, CollectionName, Collections } from "../types";

export type DataState = { [C in CollectionName]: ById<Collections[C]> } & {
  /** collezioni lette almeno una volta dal server (non solo dalla cache) */
  loaded: Partial<Record<CollectionName, boolean>>;
};

const initialState: DataState = { restaurants: {}, lunches: {}, orders: {}, colleagues: {}, settings: {}, loaded: {} };

export interface CollectionReceived<C extends CollectionName = CollectionName> {
  coll: C;
  docs: Collections[C][];
  fromCache: boolean;
}

const dataSlice = createSlice({
  name: "data",
  initialState,
  reducers: {
    collectionReceived(state, { payload }: PayloadAction<CollectionReceived>) {
      (state[payload.coll] as ById<object>) = Object.fromEntries(payload.docs.map((d) => [d.id, d]));
      if (!payload.fromCache) state.loaded[payload.coll] = true;
    },
  },
});

export const { collectionReceived } = dataSlice.actions;
export default dataSlice.reducer;
