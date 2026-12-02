// Hook per i componenti: leggono e scrivono direttamente sullo store Redux.
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { Order, Store } from "../types";
import { writeRequested } from "./actions";
import {
  selectCanWrite, selectColleaguesSorted, selectOrdersByLunch, selectRestaurants, selectRestaurantsSorted,
} from "./selectors";
import { useAppDispatch, useAppSelector } from "./store";
import { lunchClosed, lunchOpened, toastShown, type LunchSub, type Tab } from "./uiSlice";

export { useAppDispatch, useAppSelector };

const NO_ORDERS: Order[] = [];

/** Esegue una scrittura, mostra okMsg e gestisce gli errori. Risolve true se riuscita. */
export function useWrite() {
  const dispatch = useAppDispatch();
  return useCallback(
    (fn: (s: Store) => Promise<unknown>, okMsg?: string) =>
      new Promise<boolean>((resolve) => { dispatch(writeRequested({ fn, okMsg, resolve })); }),
    [dispatch],
  );
}

export function useToast() {
  const dispatch = useAppDispatch();
  return useCallback((msg: string) => { dispatch(toastShown(msg)); }, [dispatch]);
}

export const useCanWrite = () => useAppSelector(selectCanWrite);

/** Ordini di un pranzo, in ordine di inserimento. */
export function useLunchOrders() {
  const byLunch = useAppSelector(selectOrdersByLunch);
  return useCallback((lunchId: string) => byLunch[lunchId] || NO_ORDERS, [byLunch]);
}

/** Nome del ristorante, o "ristorante eliminato" nella lingua corrente. */
export function useRestName() {
  const { t } = useTranslation();
  const restaurants = useAppSelector(selectRestaurants);
  return useCallback((id: string) => restaurants[id]?.name || t("app.deletedRestaurant"), [restaurants, t]);
}

// L'ordine alfabetico segue la lingua: si riordina anche al cambio di lingua.
export function useRestaurantsSorted() {
  const { i18n } = useTranslation();
  return useAppSelector((s) => selectRestaurantsSorted(s, i18n.language));
}
export function useColleaguesSorted() {
  const { i18n } = useTranslation();
  return useAppSelector((s) => selectColleaguesSorted(s, i18n.language));
}

export function useNavigation() {
  const dispatch = useAppDispatch();
  return useMemo(() => ({
    openLunch: (id: string, sub?: LunchSub, rid?: string) => { dispatch(lunchOpened({ id, sub, rid })); },
    closeLunch: (toTab?: Tab) => { dispatch(lunchClosed(toTab)); },
  }), [dispatch]);
}
