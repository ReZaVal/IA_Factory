#!/usr/bin/env node
// Huella del código que revisa un informe (IA Factory, mejora de la revisión de competidores):
// `resolverBase` fija el SHA del base en el momento de revisar; `huellaDelArbol` hashea el contenido
// de cada archivo que difiere del base, sin importar si está en el índice o en un commit. Así el
// hash es el mismo antes y después de `git add`/commit, y cambia si alguien toca el código después.
import { readFileSync, lstatSync, readlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";

const EXCLUIR = [":(exclude)package-lock.json", ":(exclude).revision"];
const dentroDeExclusiones = (f) => f === "package-lock.json" || f === ".revision" || f.startsWith(".revision/");

/**
 * SHA del ref en `raiz`, o null si no existe.
 * @param {string} raiz @param {string} ref
 * @returns {string | null}
 */
export function resolverBase(raiz, ref) {
  const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: raiz, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

/** Archivos que difieren del base (tracked, en índice o commit) más los nuevos sin seguimiento. */
function archivosDelCambio(raiz, baseSha) {
  const tracked = spawnSync("git", ["diff", "--name-only", baseSha, "--", ".", ...EXCLUIR], { cwd: raiz, encoding: "utf8" }).stdout ?? "";
  const nuevos = spawnSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: raiz, encoding: "utf8" }).stdout ?? "";
  return [...new Set([...tracked.split("\n"), ...nuevos.split("\n")].filter(Boolean))]
    .filter((f) => !dentroDeExclusiones(f))
    .sort();
}

/** Contenido de un archivo para el hash: enlace por destino, borrado como marca aparte. */
function contenidoDe(raiz, f) {
  const ruta = path.join(raiz, f);
  try {
    const st = lstatSync(ruta);
    return st.isSymbolicLink() ? `enlace:${readlinkSync(ruta)}` : `archivo:${readFileSync(ruta).toString("base64")}`;
  } catch {
    return "<borrado>";
  }
}

/**
 * @param {string} raiz
 * @param {string} baseSha SHA devuelto por resolverBase
 * @returns {string} SHA-256 en hex (64 caracteres)
 */
export function huellaDelArbol(raiz, baseSha) {
  const hash = createHash("sha256");
  for (const f of archivosDelCambio(raiz, baseSha)) {
    hash.update(`${f}\0${contenidoDe(raiz, f)}\n`);
  }
  return hash.digest("hex");
}
