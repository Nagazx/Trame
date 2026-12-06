---
name: audit-outillage
description: Compare la configuration d'outillage du projet (ESLint, TypeScript, Prettier, Astro, CI, Claude Code) à la documentation officielle à jour et liste ce qui est conforme, inutile ou à ajouter. À lancer avec /audit-outillage, éventuellement suivi d'un outil (ex. /audit-outillage eslint).
disable-model-invocation: true
---

Objectif : un état des lieux **sourcé**, pas un avis de mémoire. Ne modifie aucun fichier.

1. Lis la configuration concernée (tout, ou l'outil donné en argument) et note les versions
   installées (`package.json`, `npm ls --depth=0`, `.nvmrc`).
2. Consulte la doc officielle de chaque outil — jamais de blog ni de forum :
   - Astro : MCP `astro-docs` (sinon https://docs.astro.build/en/editor-setup/,
     /en/guides/typescript/, /en/guides/build-with-ai/, /en/reference/cli-reference/)
   - ESLint : https://eslint.org/docs/latest/use/configure/configuration-files et /use/configure/ignore
   - typescript-eslint : https://typescript-eslint.io/getting-started/ et /users/configs/
   - eslint-plugin-astro : https://ota-meshi.github.io/eslint-plugin-astro/user-guide/ (et sa liste de règles)
   - Prettier : https://prettier.io/docs/configuration et https://github.com/withastro/prettier-plugin-astro
   - Claude Code : https://code.claude.com/docs/en/hooks , /permissions , /memory , /plugins/anthropic-marketplaces
   - GitHub Actions : https://github.com/actions/setup-node
3. Quand la doc ne tranche pas, teste dans le projet (fichier temporaire supprimé ensuite)
   plutôt que de supposer.
4. Réponds par un tableau par outil : **Conforme** / **Inutile** / **À ajouter ou moderniser**,
   avec pour chaque ligne la source (URL) et le coût (dépendance ? lignes ? impact CI ?).
   Termine par ce que tu n'as pas pu vérifier.
