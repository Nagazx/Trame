---
name: explique-diff
description: Explique le diff en cours (ou celui d'une branche) pour que l'humain le comprenne avant de committer ou merger. À lancer avec /explique-diff, éventuellement suivi d'un nom de branche.
disable-model-invocation: true
---

Objectif : que l'utilisateur puisse expliquer ce changement à un collègue sans relire le code ligne à ligne.

1. Récupère le diff : si un nom de branche est donné, `git diff main...<branche>` ;
   sinon `git diff` puis `git diff --staged`, et `git status --short` pour repérer les fichiers
   non suivis, que tu lis en entier (ils n'apparaissent pas dans `git diff`).
2. Réponds en français, dans cet ordre :
   - **En une phrase** : ce que fait le changement, du point de vue du site.
   - **Parcours guidé** : fichier par fichier, dans l'ordre où il faut les lire pour comprendre
     (pas l'ordre alphabétique). Pour chacun : son rôle, ce qui change, et le _pourquoi_.
   - **Concepts à connaître** : tout mécanisme Astro, TypeScript, Web ou crypto utilisé
     que l'utilisateur pourrait ne pas maîtriser, expliqué en 2-3 phrases avec un lien vers
     la documentation officielle — uniquement un lien dont tu es sûr ; sinon nomme la page à chercher.
   - **Alternatives** : une ou deux autres façons de faire, et pourquoi celle-ci a été retenue.
   - **Risques** : ce qui pourrait casser, et comment le tester.
   - **3 questions de contrôle** : des questions courtes que l'utilisateur doit savoir
     répondre pour considérer qu'il a compris (sans donner les réponses ; il peut les demander).
3. Ne modifie aucun fichier.
