/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base del servizio dati REST (vedi src/api.ts). Vuoto = db condiviso claude.ai o localStorage. */
  readonly VITE_API_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
