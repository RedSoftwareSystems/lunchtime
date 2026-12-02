# LunchTime

Piccola webapp React + TypeScript (Vite), con stato in Redux + redux-saga e stile in Tailwind CSS v4, per raccogliere gli ordini del pranzo tra colleghi.

- Un collega **apre un pranzo**: sceglie la data e uno o più ristoranti, e (anche dopo) **chi paga** e i **metodi di rimborso accettati** (Satispay, PayPal, Contanti).
- Nella pagina del pranzo c'è il **telefono per ordinare** di ogni ristorante (link per chiamare + Copia).
- Ognuno aggiunge i propri piatti: **Collega** si sceglie dalla tendina dei colleghi registrati o si scrive a mano;
  **Codice pietanza** (obbligatorio) si sceglie dal menu o si scrive. Un codice nuovo chiede nome e prezzo e viene salvato nel menu del ristorante.
- **Riepilogo**: una lista per ristorante pronta da copiare, quota di ciascun collega, totale.
- **Ristoranti**: menu facoltativo (codice, pietanza, prezzo), importabile incollando righe `codice;pietanza;prezzo`.
- **Colleghi**: nome, soprannome facoltativo (si cerca anche per soprannome), mail aziendale e, facoltativi, i link QR di Satispay e PayPal
  (si incollano quelli condivisi dalle app). Se chi paga un pranzo ha i link, i metodi accettati diventano cliccabili e i link finiscono nel testo "Copia quote"; il dominio aziendale (es. `azienda.it`) si imposta nella stessa sezione e le mail fuori dominio vengono rifiutate.
- **Storico** dei pranzi segnati come inviati.

## Sviluppo

```bash
npm install
npm run dev        # sviluppo
npm run typecheck  # solo controllo TypeScript
```

In locale i dati restano nel `localStorage` del browser (banner "Modalità locale").

## Lingue

L'interfaccia è in italiano e inglese ([i18next](https://www.i18next.com/) + react-i18next). Alla prima apertura segue la lingua del browser (italiano se non è supportata);
il selettore in alto la cambia e la scelta resta salvata nel browser (`lunchtime-lang`). Anche i testi da copiare (ordine per il ristorante, quote) seguono la lingua scelta.

- I testi stanno in `src/i18n/locales/`: `it.ts` è il riferimento, le altre lingue hanno le stesse chiavi (`npm run typecheck` segnala chiavi mancanti o sbagliate).
- Per aggiungere una lingua: copia `en.ts` (es. in `fr.ts`), traducilo e registralo in `src/i18n/index.ts` (`LANGUAGES` e `resources`).

## Servizio dati

Lo stato globale sta in Redux (Redux Toolkit) e tutto l'I/O sui dati passa dalle saga (redux-saga, `src/state/sagas.ts`):
connessione, sottoscrizione alle collezioni, scritture, avvisi di connessione e toast.

La sorgente dei dati si sceglie all'avvio, in quest'ordine:

1. **Servizio REST**, se è impostata `VITE_API_URL` (copia `.env.example` in `.env.local`). Per ogni collezione
   (`restaurants`, `lunches`, `orders`, `colleagues`, `settings`) il servizio deve esporre
   `GET /{coll}` (array di documenti con `id`), `PUT /{coll}/{id}`, `PATCH /{coll}/{id}` e `DELETE /{coll}/{id}`.
   Gli id li genera il client; le letture vanno a polling ogni 5 secondi. Contratto completo in `src/api.ts`.
2. **Database condiviso** dell'artifact claude.ai.
3. **localStorage** del browser.

Per provare la modalità REST senza il servizio vero basta un mock, ad esempio
`npx json-server db.json` con le cinque collezioni come array, e `VITE_API_URL=http://localhost:3000 npm run dev`.

## Pubblicazione

`npm run build` produce `dist/` con `assets/app.js`, `assets/app.css` e `artifact.html`.
La versione condivisa è pubblicata come artifact claude.ai con il database condiviso (`db`):
`src/store.ts` usa quello quando disponibile, altrimenti il `localStorage`.

## Struttura

- `src/types.ts` – modello dati (ristoranti, pranzi, ordini, colleghi, impostazioni)
- `src/store.ts` – accesso ai dati: sceglie tra servizio REST, database condiviso o localStorage
- `src/api.ts` – client del servizio REST (stessa interfaccia `Store`)
- `src/state/` – Redux: slice (`data`, `connection`, `ui` con scheda e pranzo aperto), selettori derivati, saga;
  `hooks.ts` contiene gli hook usati dai componenti per leggere e scrivere i dati (`useWrite`, `useLunchOrders`, `useNavigation`…)
- `src/utils.ts` – prezzi in centesimi, date, raggruppamenti, testi da copiare
- `src/App.tsx` – sceglie la vista da mostrare (pranzi, dettaglio, ristoranti, colleghi, storico) dentro il `Layout`
- `src/styles.css` – Tailwind e colori del tema (chiaro/scuro) come variabili CSS: `bg-surface`, `text-muted`, `bg-accent`…
- `src/cls.ts` – classi Tailwind condivise (pulsanti, campi, etichette, riquadri)
- `src/i18n/` – lingue dell'interfaccia (configurazione i18next e testi in `locales/`)
- `src/components/` – `Layout` (intestazione, schede, avvisi, toast), lista pranzi, dettaglio, form ordine, riepilogo, ristoranti, colleghi, storico, `Combobox` (tendina con ricerca)
