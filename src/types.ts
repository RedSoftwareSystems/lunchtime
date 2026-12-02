// Modello dati. Tutti i prezzi sono in centesimi di euro (interi).

export interface MenuItem {
  code: string;
  name: string;
  price: number;
}

export interface Restaurant {
  id: string;
  name: string;
  phone: string;
  notes: string;
  menu: MenuItem[];
}

export type LunchStatus = "aperto" | "inviato";

export type PaymentMethod = "satispay" | "paypal" | "contanti";

/** Pagamento di un ristorante del pranzo. */
export interface RestaurantPayment {
  /** chi paga il ristorante e raccoglie le quote */
  payer?: string;
  /** metodi con cui chi paga accetta i rimborsi */
  paymentMethods?: PaymentMethod[];
  /** quote segnate come pagate da chi paga: chiave = personKey del collega */
  paid?: Record<string, boolean>;
}

export interface Lunch {
  id: string;
  /** YYYY-MM-DD, scelta da chi apre il pranzo */
  date: string;
  restaurantIds: string[];
  openedBy: string;
  /** pagamento per ristorante: chiave = id del ristorante. Si legge con paymentFor(). */
  payments?: Record<string, RestaurantPayment>;
  /** @deprecated pranzi vecchi: pagamento unico, vale per i ristoranti senza una voce in payments */
  payer?: string;
  /** @deprecated vedi payer */
  paymentMethods?: PaymentMethod[];
  /** @deprecated vedi payer */
  paid?: Record<string, boolean>;
  status: LunchStatus;
  createdAt: number;
}

export interface Order {
  id: string;
  lunchId: string;
  restaurantId: string;
  colleague: string;
  code: string;
  /** Nome e prezzo copiati al momento dell'ordine: cambi futuri al menu non toccano lo storico. */
  dishName: string;
  unitPrice: number;
  qty: number;
  /** true se il piatto è stato aggiunto al menu del ristorante insieme a questo ordine */
  custom: boolean;
  note: string;
  createdAt: number;
}

export interface Colleague {
  id: string;
  name: string;
  /** facoltativo, es. "Mari": si può cercare nelle tendine */
  nickname?: string;
  /** mail aziendale */
  email: string;
  /** facoltativo: link personale Satispay (quello del QR code "Ricevi"), es. https://web.satispay.com/... */
  satispayUrl?: string;
  /** facoltativo: link PayPal.me, es. https://paypal.me/mariorossi */
  paypalUrl?: string;
}

/** Documento unico settings/general */
export interface Settings {
  id: string;
  /** es. "azienda.it": se impostato, le mail dei colleghi devono finire con @azienda.it */
  emailDomain: string;
}

export interface Collections {
  restaurants: Restaurant;
  lunches: Lunch;
  orders: Order;
  colleagues: Colleague;
  settings: Settings;
}
export type CollectionName = keyof Collections;
export type DocData<C extends CollectionName> = Omit<Collections[C], "id">;
export type ById<T> = Record<string, T>;

export interface StoreError {
  code: string;
  message?: string;
}

export interface Store {
  listen<C extends CollectionName>(
    coll: C,
    cb: (docs: Collections[C][], meta?: { fromCache: boolean }) => void,
    onErr?: (e: StoreError) => void,
  ): () => void;
  newId(coll: CollectionName): string;
  set<C extends CollectionName>(coll: C, id: string, data: DocData<C>): Promise<void>;
  update<C extends CollectionName>(coll: C, id: string, data: Partial<DocData<C>>): Promise<void>;
  del(coll: CollectionName, id: string): Promise<void>;
}

export type StoreMode = "loading" | "api" | "shared" | "local";
