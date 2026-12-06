#!/usr/bin/env node
// Hook PostToolUse : formate et lint chaque fichier modifié par Claude.
// - Prettier corrige la forme, ESLint --fix corrige ce qui est automatique.
// - S'il reste des erreurs ESLint, sortie 2 : Claude les reçoit et doit les corriger.
// Utilise uniquement les binaires locaux (node_modules/.bin), jamais npx/réseau.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const projectDir = path.resolve(
  process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
);

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // entrée illisible : ne bloque pas
}

const filePath = input?.tool_input?.file_path;
if (typeof filePath !== "string") process.exit(0);

const abs = path.resolve(projectDir, filePath);
// Sécurité : ne jamais toucher un fichier hors du projet
if (!abs.startsWith(projectDir + path.sep) || !existsSync(abs)) process.exit(0);

const rel = path.relative(projectDir, abs);
// Comparer le premier segment : `startsWith("dist")` excluait aussi `distribution.md`.
if (["node_modules", "dist", ".astro"].includes(rel.split(path.sep)[0]))
  process.exit(0);

const ext = path.extname(abs);
const prettierExts = [
  ".astro",
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".json",
  ".css",
  ".md",
  ".mdx",
  ".yml",
  ".yaml",
];
// .md : lint Markdown (alt des images, hiérarchie des titres) via @eslint/markdown.
const eslintExts = [".astro", ".ts", ".tsx", ".js", ".mjs", ".md"];

const bin = (name) => path.join(projectDir, "node_modules", ".bin", name);
const run = (name, args) => {
  if (!existsSync(bin(name))) return { ok: true, out: "" }; // outil pas encore installé
  try {
    execFileSync(bin(name), args, {
      cwd: projectDir,
      stdio: "pipe",
      encoding: "utf8",
    });
    return { ok: true, out: "" };
  } catch (err) {
    return { ok: false, out: `${err.stdout ?? ""}${err.stderr ?? ""}` };
  }
};

// Ordre recommandé par la doc Prettier : ESLint d'abord, Prettier ensuite. Dans l'autre sens,
// un autofix ESLint (ex. prefer-optional-chain) peut laisser le fichier non formaté → CI rouge.
// --max-warnings 0 : même seuil que `npm run check` et la CI, sinon un warning passe ici
// en silence puis casse la CI.
const eslintArgs = ["--max-warnings", "0"];
const lint = eslintExts.includes(ext)
  ? run("eslint", [...eslintArgs, "--fix", abs])
  : null;

if (prettierExts.includes(ext)) {
  const fmt = run("prettier", ["--write", "--log-level", "warn", abs]);
  // Erreur de syntaxe (souvent .json/.yml, non lintés) : la renvoyer au lieu de l'avaler.
  if (!fmt.ok) {
    process.stderr.write(
      `Prettier n'a pas pu formater ${rel} (syntaxe ?) :\n${fmt.out}`,
    );
    process.exit(2);
  }
}

if (lint && !lint.ok) {
  // Relancer sans --fix après Prettier pour des numéros de ligne exacts.
  const res = run("eslint", [...eslintArgs, abs]);
  if (!res.ok) {
    process.stderr.write(
      `ESLint signale des erreurs dans ${rel} — à corriger :\n${res.out}`,
    );
    process.exit(2);
  }
}

process.exit(0);
