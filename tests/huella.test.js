// Huella del árbol revisado (mejora 1 de la revisión de competidores): cada informe de revisor
// lleva el SHA del base y un hash del contenido del diff, y el gatekeeper lo recalcula.
// Debe ser igual antes y después de `git add`/commit, o los informes válidos darían falso rechazo.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { resolverBase, huellaDelArbol } from "../skills/ia-factory/plantillas/revision/scripts/revision/huella.mjs";

const git = (cwd, ...args) => {
  const r = spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

let raiz;
const escribir = (f, t) => {
  mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true });
  writeFileSync(path.join(raiz, f), t);
};

beforeEach(() => {
  raiz = mkdtempSync(path.join(tmpdir(), "huella-"));
  git(raiz, "init", "-q", "-b", "main");
  escribir("a.js", "uno\n");
  git(raiz, "add", "a.js");
  git(raiz, "commit", "-q", "-m", "base");
});

afterEach(() => rmSync(raiz, { recursive: true, force: true }));

describe("resolverBase", () => {
  it("devuelve el SHA del ref y null si no existe", () => {
    expect(resolverBase(raiz, "HEAD")).toBe(git(raiz, "rev-parse", "HEAD"));
    expect(resolverBase(raiz, "no-existe")).toBeNull();
  });
});

describe("huellaDelArbol", () => {
  it("es un SHA-256 de 64 hex y no cambia si no cambia el código", () => {
    const base = resolverBase(raiz, "HEAD");
    const h = huellaDelArbol(raiz, base);
    expect(h).toMatch(/^[a-f0-9]{64}$/);
    expect(huellaDelArbol(raiz, base)).toBe(h);
  });

  it("cambia si cambia el contenido de un archivo modificado", () => {
    const base = resolverBase(raiz, "HEAD");
    escribir("a.js", "uno\n");
    const antes = huellaDelArbol(raiz, base);
    escribir("a.js", "dos\n");
    expect(huellaDelArbol(raiz, base)).not.toBe(antes);
  });

  it("es la misma antes y después de hacer add y commit (archivo nuevo incluido)", () => {
    const base = resolverBase(raiz, "HEAD");
    escribir("nuevo.js", "export const x = 1;\n");
    escribir("a.js", "cambiado\n");
    const antesDelCommit = huellaDelArbol(raiz, base);
    git(raiz, "add", "-A");
    git(raiz, "commit", "-q", "-m", "tarea");
    expect(huellaDelArbol(raiz, base)).toBe(antesDelCommit);
  });

  it("cambia si un archivo se borra, y distingue borrado de archivo vacío", () => {
    const base = resolverBase(raiz, "HEAD");
    const conArchivo = huellaDelArbol(raiz, base);
    unlinkSync(path.join(raiz, "a.js"));
    const borrado = huellaDelArbol(raiz, base);
    expect(borrado).not.toBe(conArchivo);
    escribir("a.js", "");
    expect(huellaDelArbol(raiz, base)).not.toBe(borrado);
  });

  it("ignora .revision/ y package-lock.json, como el diff que ve el revisor", () => {
    const base = resolverBase(raiz, "HEAD");
    const h = huellaDelArbol(raiz, base);
    escribir(".revision/T1.1/veredicto.md", "x");
    escribir("package-lock.json", "{}");
    expect(huellaDelArbol(raiz, base)).toBe(h);
  });
});
