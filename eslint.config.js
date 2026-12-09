import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";
import nounsanitized from "eslint-plugin-no-unsanitized";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import markdown from "@eslint/markdown";
import jsxA11y from "eslint-plugin-jsx-a11y-x";

export default defineConfig([
  // node_modules/ et .git/ sont déjà ignorés par défaut par ESLint.
  // jsx.d.ts : simple déclaration de type, réservée au lint des .astro (voir tsconfig.eslint.json).
  globalIgnores(["dist/", ".astro/", "jsx.d.ts"]),

  // Code : JS, TS, composants Preact (.tsx) et frontmatter/scripts des composants Astro.
  {
    files: ["**/*.{js,mjs,ts,tsx,astro}"],
    extends: [
      js.configs.recommended,
      // Lint avec types (recommandation typescript-eslint) : attrape les promesses
      // non attendues, indispensable avec WebCrypto (entièrement asynchrone).
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      astro.configs.recommended,
      // Accessibilité des .astro (alt, labels, rôles ARIA) via eslint-plugin-jsx-a11y-x,
      // fork compatible ESLint 10 de eslint-plugin-jsx-a11y (bloqué à ESLint 9).
      astro.configs["jsx-a11y-recommended"],
      // Injection de HTML brut : innerHTML, outerHTML, insertAdjacentHTML, document.write…
      nounsanitized.configs.recommended,
      comments.recommended,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      // AGENTS.md : pas de set:html sur une donnée non maîtrisée. Exception = eslint-disable justifié.
      "astro/no-set-html-directive": "error",
      // Toute désactivation doit dire pourquoi : `// eslint-disable-next-line règle -- raison`.
      "@eslint-community/eslint-comments/require-description": "error",
    },
  },
  {
    // Composants Preact des ateliers : mêmes règles d'accessibilité que les .astro
    // (configuration plate fournie par eslint-plugin-jsx-a11y-x, voir son README).
    files: ["**/*.tsx"],
    extends: [jsxA11y.configs.recommended],
  },
  {
    // astro-eslint-parser ne gère pas `projectService` : tsconfig dédié au lint, qui ajoute
    // jsx.d.ts (correctif documenté des faux positifs no-unsafe-return dans les templates).
    files: ["**/*.astro"],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: "./tsconfig.eslint.json",
      },
    },
  },
  {
    // <script> des .astro : extraits en fichiers virtuels (X.astro/0_0.ts) inconnus du projet TS.
    // Avec les types, l'erreur d'analyse est avalée en silence et le script n'est plus linté du tout.
    // => règles sans types ici ; la logique des îlots va dans des modules .ts (lint avec types).
    files: ["**/*.astro/*.{js,ts}"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      parserOptions: { projectService: false, project: null },
    },
  },
  {
    // Fichiers JS (configs, hooks Claude) : pas de types Node ni de types pour certains plugins.
    // Approche documentée par typescript-eslint : désactiver les règles avec types sur le JS.
    files: ["**/*.{js,mjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // Scripts Node (config, hooks Claude) : déclarer les globals sans ajouter le paquet `globals`.
    files: ["*.config.{js,mjs}", ".claude/hooks/**/*.mjs"],
    languageOptions: { globals: { process: "readonly" } },
  },

  // Contenu Markdown : alt des images, hiérarchie des titres, liens vides.
  {
    files: ["**/*.md"],
    plugins: { markdown },
    // GFM : cases à cocher, tableaux (modèle de PR, futurs articles).
    language: "markdown/gfm",
    // Sans ça, le frontmatter YAML est lu comme du texte (titre setext, `[reseau]` vu comme
    // référence de lien manquante). Source : README de @eslint/markdown, « Enabling Front Matter ».
    languageOptions: { frontmatter: "yaml" },
    extends: ["markdown/recommended"],
  },
]);
