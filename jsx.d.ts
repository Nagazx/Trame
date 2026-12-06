// Lint uniquement (chargé par tsconfig.eslint.json, exclu de tsconfig.json) :
// Astro type les éléments JSX en `HTMLElement | any`, ce qui déclenche
// @typescript-eslint/no-unsafe-return sur chaque `.map(() => <li/>)` des templates.
// Correctif documenté : https://ota-meshi.github.io/eslint-plugin-astro/user-guide/
import "astro/astro-jsx";

declare global {
  namespace JSX {
    type Element = HTMLElement;
  }
}
