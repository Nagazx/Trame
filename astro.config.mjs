// @ts-check
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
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
