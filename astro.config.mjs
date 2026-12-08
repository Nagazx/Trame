// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import preact from "@astrojs/preact";

// Polices auto-hébergées : Astro les télécharge depuis Fontsource au build et les sert depuis
// notre domaine (font-src 'self'). Aucune dépendance npm, aucune requête tierce côté visiteur.
// Source : https://docs.astro.build/en/guides/fonts/
// Graisses limitées à celles du design (docs/decisions/2026-12-06-identite-visuelle.md).

// https://astro.build/config
export default defineConfig({
  // Preact pour les ateliers interactifs (îlots) : API de React, environ 3 Ko.
  // Source : https://docs.astro.build/en/guides/integrations-guide/preact/
  integrations: [preact()],

  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Chakra Petch",
      cssVariable: "--font-chakra",
      weights: [500, 600, 700],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "IBM Plex Sans",
      cssVariable: "--font-plex-sans",
      weights: [400, 500, 600],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["system-ui", "sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "IBM Plex Mono",
      cssVariable: "--font-plex-mono",
      weights: [400, 500, 600],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["monospace"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Source Serif 4",
      cssVariable: "--font-source-serif",
      weights: [400, 600],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Georgia", "serif"],
    },
    // Italique réel pour l'emphase dans les articles (sinon le navigateur penche le romain).
    // Même name + cssVariable : Astro fusionne les deux entrées.
    {
      provider: fontProviders.fontsource(),
      name: "Source Serif 4",
      cssVariable: "--font-source-serif",
      weights: [400],
      styles: ["italic"],
      subsets: ["latin"],
      fallbacks: ["Georgia", "serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Caveat",
      cssVariable: "--font-caveat",
      weights: [600, 700],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["cursive"],
    },
  ],

  // Prism pose des classes CSS (stylées dans src/styles/code.css) ; Shiki, le défaut, écrit des
  // attributs style="…" que la CSP bloquerait.
  // Source : https://docs.astro.build/en/guides/syntax-highlighting/#add-a-prism-stylesheet
  markdown: { syntaxHighlight: "prism" },

  // Feuilles de style en fichiers externes plutôt qu'inline (cache navigateur, CSP plus lisible).
  build: { inlineStylesheets: "never" },

  // CSP générée par Astro dans une <meta> par page : script-src et style-src reçoivent les hashes
  // des scripts/styles inline qu'Astro produit (îlots, scripts traités). Une CSP fixe dans
  // public/_headers les bloquerait. Testable uniquement avec `build` + `preview`, pas en `dev`.
  // Source : https://docs.astro.build/en/reference/configuration-reference/#securitycsp
  // frame-ancestors est ignoré dans une <meta> : il reste dans public/_headers.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ],
    },
  },
});
