// Ningún enlace simbólico puede llevar al prompt el contenido de otro archivo (learn.md L20): el script
// real contra un `agy` simulado que guarda lo que le llega.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, mkdirSync, chmodSync, symlinkSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const ENV_GIT = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@example.com", GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@example.com" };
const SECRETO = "MARCA-SECRETA";
const INFORME = [
  "## Veredicto: SIN BLOQUEANTES", "", "## Hallazgos", "", "## Superficie de entrada", "- Texto libre", "",
  "## Sondas", "```json", "[]", "```", "", "## Qué verifiqué", "- Leí el diff", "", "## Evidencia", "```", "src/a.txt:1", "```", "",
  "## Qué supuse", "Ninguno", "", "## Qué no pude verificar", "- El navegador", ""
].join("\n");
const FAKE_AGY = `#!/usr/bin/env node
const fs = require("node:fs");
fs.appendFileSync(process.env.FAKE_LOG, fs.readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify({ event: "result", result: { status: "SUCCESS", response: ${JSON.stringify(INFORME)} } }) + "\\n");
`;

let raiz, repo, log;
const en = (rel) => path.join(repo, rel);
const git = (...args) => execFileSync("git", args, { cwd: repo, env: { ...process.env, ...ENV_GIT } });

function escribir(rel, texto) {
  mkdirSync(path.dirname(en(rel)), { recursive: true });
  writeFileSync(en(rel), texto);
}

/** Reemplaza `rel` por un enlace a `destino` (relativo a la raíz del proyecto, o absoluto). */
function enlazar(rel, destino) {
  rmSync(en(rel), { recursive: true, force: true });
  mkdirSync(path.dirname(en(rel)), { recursive: true });
  symlinkSync(path.isAbsolute(destino) ? destino : path.relative(path.dirname(en(rel)), en(destino)), en(rel));
}

function revisar(rol, env = {}) {
  const r = spawnSync(process.execPath, ["scripts/revision/gemini.mjs", rol, "--tarea", "T9.1"], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, AGY_BIN: path.join(raiz, "agy"), FAKE_LOG: log, GEMINI_API_KEY: "", GEMINI_MOTOR: "", AGY_REINTENTO_MS: "1", AGY_MODEL: "", AGY_MODEL_SEGURIDAD: "gemini-4-argon-medium", ...env }
  });
  return { codigo: r.status, error: r.stderr, enviado: existsSync(log) ? readFileSync(log, "utf8") : "" };
}

beforeEach(() => {
  raiz = realpathSync(mkdtempSync(path.join(tmpdir(), "ia-factory-enlaces-")));
  repo = path.join(raiz, "proyecto");
  log = path.join(raiz, "enviado.jsonl");
  mkdirSync(repo);
  git("init", "--quiet", "-b", "main");
  execFileSync(path.resolve(import.meta.dirname, "../instalar.sh"), [repo, "--carril", "software"], { encoding: "utf8" });
  escribir(".gitignore", ".env*\nlocal_privado/\n.revision/\n");
  escribir("src/a.txt", "original\n");
  escribir("specs/T9.1.md", "# T9.1\n");
  git("add", ".");
  git("commit", "--quiet", "-m", "base");
  escribir("src/a.txt", "cambiado\n");
  escribir(".env.local", `# ${SECRETO}\n`);
  writeFileSync(path.join(raiz, "agy"), FAKE_AGY);
  chmodSync(path.join(raiz, "agy"), 0o755);
});

afterEach(() => rmSync(raiz, { recursive: true, force: true }));

function esperarCorte(r) {
  expect(r.enviado).not.toContain(SECRETO);
  expect(r.enviado).toBe("");
  expect(r.codigo).toBe(1);
  expect(r.error).toMatch(/enlace simbólico/);
}

describe("archivos sin seguimiento del diff", () => {
  it("aborta ante un enlace a .env.local con nombre inocente", () => {
    enlazar("docs/notas.txt", ".env.local");
    esperarCorte(revisar("seguridad"));
  });

  it("aborta ante un enlace a un archivo fuera del repo", () => {
    writeFileSync(path.join(raiz, "ajeno.txt"), `${SECRETO}\n`);
    enlazar("docs/notas.txt", path.join(raiz, "ajeno.txt"));
    esperarCorte(revisar("seguridad"));
  });

  it("aborta con su motivo ante un enlace a una carpeta", () => {
    escribir("local_privado/dato.csv", `${SECRETO}\n`);
    enlazar("docs/datos", "local_privado");
    esperarCorte(revisar("logica"));
  });

  it("un enlace ya añadido a git no filtra: el diff solo muestra a dónde apunta", () => {
    enlazar("docs/notas.txt", ".env.local");
    git("add", "docs/notas.txt");
    const r = revisar("seguridad");
    expect(r.codigo, r.error).toBe(0);
    expect(r.enviado).not.toContain(SECRETO);
  });
});

describe("otros archivos que entran al prompt", () => {
  it.each([
    ["seguridad", "specs/T9.1.md"],
    ["spec", "planner.md"],
    ["seguridad", "constitucion-software.md"],
    ["seguridad", "scripts/revision/roles/_contexto.md"],
    ["seguridad", "scripts/revision/roles/seguridad.md"],
    ["seguridad", "scripts/revision/roles/_sondas.md"],
    ["seguridad", "scripts/revision/roles/_formato.md"],
    ["seguridad", ".revision/T9.1/evidencia/matriz.md"]
  ])("%s aborta si %s es un enlace", (rol, rel) => {
    enlazar(rel, ".env.local");
    esperarCorte(revisar(rol));
  });
});

describe("lo que sigue funcionando", () => {
  it("el .env.local enlazado por worktree.sh se lee como configuración", () => {
    writeFileSync(path.join(raiz, "env-principal"), "AGY_MODEL=modelo-del-enlace\n");
    enlazar(".env.local", path.join(raiz, "env-principal"));
    const r = revisar("seguridad", { AGY_MODEL_SEGURIDAD: "" });
    expect(r.codigo, r.error).toBe(0);
    expect(readFileSync(en(".revision/T9.1/seguridad.md"), "utf8")).toMatch(/modelo-del-enlace/);
  });

  it("el auditor de spec no se cae por un enlace a carpeta que no envía", () => {
    mkdirSync(en("local_privado"));
    enlazar("docs/datos", "local_privado");
    const r = revisar("spec");
    expect(r.codigo, r.error).toBe(0);
  });
});
