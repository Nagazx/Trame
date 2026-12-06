#!/usr/bin/env node
// Hook PreToolUse (Bash) : refuse tout `git commit` / `git push` quand la branche courante est `main`,
// et tout `git push` qui nomme `main` (ex. `git push origin HEAD:main`), quelle que soit la branche.
// Complète la règle de AGENTS.md par un blocage déterministe. Sortie 2 = appel refusé,
// le message sur stderr est renvoyé à Claude.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

let command;
try {
  command = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command;
} catch {
  process.exit(0); // entrée illisible : ne bloque pas
}
if (typeof command !== "string") process.exit(0);

// Détection volontairement large (multi-lignes, `env git`, `/usr/bin/git`, `bash -c "…"`).
// Faux positifs possibles (`git log --grep push`), mais ils ne bloquent que sur `main`.
if (!/\bgit\b[\s\S]*\b(commit|push)\b/.test(command)) process.exit(0);

const refuse = (raison) => {
  process.stderr.write(
    `Refusé : ${raison} (AGENTS.md). Travaille sur une branche et ouvre une PR.\n`,
  );
  process.exit(2);
};

if (/\bgit\b[\s\S]*\bpush\b[\s\S]*\bmain\b/.test(command))
  refuse("push vers `main` interdit");

let branch = "";
try {
  branch = execFileSync("git", ["branch", "--show-current"], {
    cwd: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
} catch {
  process.exit(0); // hors dépôt git : rien à protéger
}

if (branch === "main")
  refuse(
    "commit/push depuis `main` interdit, crée une branche : git switch -c <type>/<sujet>",
  );
process.exit(0);
