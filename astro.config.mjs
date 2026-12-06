// @ts-check
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  // CSP stricte (public/_headers) : aucune feuille de style inline.
  build: { inlineStylesheets: "never" },
});
