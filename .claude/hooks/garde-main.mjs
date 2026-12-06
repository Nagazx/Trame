#!/usr/bin/env node
// Hook PreToolUse (Bash) : empêche Claude d'écrire sur `main` (AGENTS.md).
// Refuse :
// - `git commit` / `git push` quand la branche courante est `main` ;
// - `git push` dont une refspec cible `main` (`main`, `:main`, `HEAD:main`, `refs/heads/main`),
//   ou `--all` / `--mirror` ;
// - `git push` sans refspec quand la destination par défaut (`@{push}`) est `<remote>/main`.
// Sortie 2 = appel refusé, le message sur stderr est renvoyé à Claude.
//
// Garde-fou côté client seulement : alias git, scripts ou sous-shells exotiques y échappent.
// La vraie protection est la règle de protection de branche sur GitHub.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

let command;
try {
  command = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command;
} catch {
  process.exit(0); // entrée illisible : ne bloque pas
}
if (typeof command !== "string") process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const git = (args) => {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
};

const refuse = (raison) => {
  process.stderr.write(
    `Refusé : ${raison} (AGENTS.md). Travaille sur une branche et ouvre une PR.\n`,
  );
  process.exit(2);
};

// Découpage approximatif : guillemets retirés (couvre `bash -c "git push …"`), puis segments
// séparés par les opérateurs shell. Le message d'un `git commit -m "… push … main"` reste
// dans le segment du commit et n'est donc jamais lu comme une refspec.
const segments = command
  .replace(/\\\r?\n/g, "") // continuation de ligne : `git pu\<LF>sh` = `git push`
  .replace(/["'`]/g, " ")
  .split(/[;&|()\n]+/)
  .map((s) => s.trim().split(/\s+/).filter(Boolean));

// Options globales de git qui prennent une valeur séparée (`git -C dir push`).
const globalOptsWithValue = new Set(["-C", "-c", "--git-dir", "--work-tree"]);
// Options de `git push` qui prennent une valeur séparée.
const pushOptsWithValue = new Set([
  "-o",
  "--push-option",
  "--repo",
  "--receive-pack",
  "--exec",
]);

/** Renvoie { sub, args } si le segment est une commande git, sinon null. */
const parseGit = (tokens) => {
  const i = tokens.findIndex((t) => t === "git" || t.endsWith("/git"));
  if (i === -1) return null;
  let j = i + 1;
  while (j < tokens.length && tokens[j].startsWith("-")) {
    j += globalOptsWithValue.has(tokens[j]) ? 2 : 1;
  }
  return { sub: tokens[j], args: tokens.slice(j + 1) };
};

const ciblesMain = (ref) => /^(refs\/heads\/)?main$/.test(ref);

const gitCmds = segments.map(parseGit).filter((c) => c !== null);
const relevant = gitCmds.filter((c) => c.sub === "commit" || c.sub === "push");
if (relevant.length === 0) process.exit(0);

for (const { sub, args } of relevant) {
  if (sub !== "push") continue;

  // Expansion shell ($VAR, $(…)) : la cible réelle est inconnue ici → refuser par prudence.
  if (args.some((a) => a.includes("$")))
    refuse(
      "`git push` avec expansion shell non vérifiable, écris la branche en clair",
    );

  const positional = [];
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a === "--all" || a === "--mirror")
      refuse(`\`git push ${a}\` interdit (pousserait \`main\`)`);
    if (pushOptsWithValue.has(a)) k++;
    else if (!a.startsWith("-")) positional.push(a);
  }

  // positional[0] = remote, le reste = refspecs `[+]<src>[:<dst>]`.
  const refspecs = positional.slice(1);
  for (const spec of refspecs) {
    const s = spec.replace(/^\+/, "");
    const dst = s.includes(":") ? s.slice(s.indexOf(":") + 1) : s;
    if (ciblesMain(dst)) refuse(`push vers \`main\` interdit (\`${spec}\`)`);
  }

  // Sans refspec, git pousse vers la destination configurée de la branche courante.
  if (refspecs.length === 0) {
    const dest = git([
      "rev-parse",
      "--abbrev-ref",
      "--symbolic-full-name",
      "@{push}",
    ]);
    if (dest !== null && /\/main$/.test(dest))
      refuse(`\`git push\` pousserait vers \`${dest}\``);
  }
}

const branch = git(["branch", "--show-current"]);
if (branch === "main")
  refuse(
    "commit/push depuis `main` interdit, crée une branche : git switch -c <type>/<sujet>",
  );
process.exit(0);
