import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import type { NameLabel } from "../utils";
import { byName, makeNameLabel, resolveColleague, unpaidShares } from "../utils";
import type { Order } from "../types";
import { COLLECTIONS } from "../store";

export const selectConnection = (s: RootState) => s.connection;
export const selectToast = (s: RootState) => s.ui.toast;

export const selectRestaurants = (s: RootState) => s.data.restaurants;
export const selectLunches = (s: RootState) => s.data.lunches;
export const selectOrders = (s: RootState) => s.data.orders;
export const selectColleagues = (s: RootState) => s.data.colleagues;
export const selectCanWrite = (s: RootState) => s.connection.canWrite;
export const selectTab = (s: RootState) => s.ui.tab;
export const selectLunchView = (s: RootState) => s.ui.lunchView;

// Il secondo argomento (lingua) serve solo a riordinare quando cambia: byName usa la lingua corrente.
const selectLanguage = (_: RootState, language: string) => language;
export const selectRestaurantsSorted = createSelector([selectRestaurants, selectLanguage], (r) => Object.values(r).sort(byName));
export const selectColleaguesSorted = createSelector([selectColleagues, selectLanguage], (c) => Object.values(c).sort(byName));
export const selectAllOrders = createSelector(selectOrders, (o) => Object.values(o));
export const selectEmailDomain = (s: RootState) => s.data.settings.general?.emailDomain || "";

/** ordini raggruppati per pranzo, in ordine di inserimento */
export const selectOrdersByLunch = createSelector(selectAllOrders, (orders) => {
  const out: Record<string, Order[]> = {};
  for (const o of orders) (out[o.lunchId] ??= []).push(o);
  for (const list of Object.values(out)) list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  return out;
});

/** nome canonico: soprannome o nome scritto -> nome completo del collega registrato */
export const selectCanon = createSelector(selectColleagues, (c): NameLabel => {
  const cols = Object.values(c);
  return (n) => resolveColleague(n, cols);
});

/** nome da mostrare: soprannome prima, se c'è */
export const selectNameLabel = createSelector(selectColleagues, selectCanon, (c, canon): NameLabel => {
  const labelBase = makeNameLabel(Object.values(c));
  return (n) => labelBase(canon(n));
});

export const selectOpenCount = createSelector(selectLunches, (l) => Object.values(l).filter((x) => x.status !== "inviato").length);

/** pranzi già inviati con quote ancora da pagare */
export const selectUnpaidSent = createSelector(selectLunches, selectOrdersByLunch, selectCanon, (l, byLunch, canon) =>
  Object.values(l).filter((x) => x.status === "inviato" && unpaidShares(x, byLunch[x.id] || [], canon).length > 0).length);

export const selectAllLoaded = (s: RootState) => COLLECTIONS.every((c) => s.data.loaded[c]);

/** si può mostrare il contenuto: connessi e pranzi letti, oppure c'è un avviso da mostrare */
export const selectReady = (s: RootState) => s.connection.mode !== "loading" && Boolean(s.data.loaded.lunches || s.connection.notice);
