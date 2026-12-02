import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Nomi di file fissi: la pagina artifact (artifact/index.html) li richiama così.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  // Una sola istanza di React: le librerie che usano gli hook vengono pre-bundlate insieme a React
  // fin dal primo avvio, invece di essere scoperte dopo (che genera una seconda copia → "Invalid hook call").
  resolve: { dedupe: ["react", "react-dom"] },
  optimizeDeps: {
    include: ["react", "react-dom", "react-dom/client", "react-redux", "react-i18next", "i18next", "i18next-browser-languagedetector", "@reduxjs/toolkit", "redux-saga"],
  },
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: (a) => (a.names?.[0] ?? a.name ?? "").endsWith(".css") ? "assets/app.css" : "assets/[name][extname]",
      },
    },
  },
});
