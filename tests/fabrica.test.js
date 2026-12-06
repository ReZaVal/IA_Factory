// Orquestador de la fábrica (T1.6, bucle T1.7): funciones puras + pipeline completo en un repo
// temporal con `claude` y Gemini simulados (sin red ni costo).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, cpSync, mkdirSync, chmodSync, realpathSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseGrupos, problemasDeGrupo, confirmacionesDe, supuestosPendientes, rutasDeStatus, propuestaDeCommits, parseArgsGrupo, archivosNuevos, tituloDeTarea
} from "../skills/ia-factory/plantillas/revision/scripts/fabrica/grupo.mjs";
import { correr,
  parseArgs, configFabrica, argsClaude, resultadoClaude, conBloqueantes, veredictoDe, revisoresDeVia, informeUiNoAplica, SALIDA, RONDAS_SPEC, RONDAS_REVISION, PROMPTS
} from "../skills/ia-factory/plantillas/revision/scripts/fabrica/fabrica.mjs";

const SKILL = path.resolve(import.meta.dirname, "../skills/ia-factory");

describe("parseArgs", () => {
  it("lee tarea, carril, url, --solo-revision y --reiniciar-rondas", () => {
    expect(parseArgs(["T1.6", "--carril", "ml", "--url", "http://x/", "--solo-revision", "--reiniciar-rondas"])).toEqual({ tarea: "T1.6", carril: "ml", url: "http://x/", soloRevision: true, reiniciarRondas: true });
    expect(parseArgs(["T1.6"])).toEqual({ tarea: "T1.6", carril: "software", url: "", soloRevision: false, reiniciarRondas: false });
  });

  it("rechaza tareas o carriles inválidos", () => {
    expect(() => parseArgs([])).toThrow(/tarea inválida/);
    expect(() => parseArgs(["1.6"])).toThrow(/tarea inválida/);
    expect(() => parseArgs(["T1.6", "--carril", "../x"])).toThrow(/carril inválido/);
    expect(() => parseArgs(["T1.6", "--rondas", "3"])).toThrow(/desconocido/);
  });
});

describe("configFabrica", () => {
  it("entorno primero, luego .env.local, luego valores por defecto", () => {
    expect(configFabrica({}, "")).toEqual({ claude: "claude", tests: "npm test", cobertura: "", servidor: "", reproducir: "", reproducirArchivo: "", documentos: [], permitidos: [], modelos: {} });
    const cfg = configFabrica({ FABRICA_TESTS: "pytest" }, "FABRICA_TESTS=npm test\nFABRICA_PERMITIDOS=Bash(make lint:*), Bash(ls:*)\n");
    expect(cfg.tests).toBe("pytest");
    expect(cfg.permitidos).toEqual(["Bash(make lint:*)", "Bash(ls:*)"]);
  });
});

describe("argsClaude: agente amnésico con permisos acotados", () => {
  const args = argsClaude("constructor", { tests: "npm test", permitidos: ["Bash(make lint:*)"] });
  const lista = (flag) => {
    const i = args.indexOf(flag);
    const j = args.findIndex((a, k) => k > i && a.startsWith("--"));
    return args.slice(i + 1, j < 0 ? undefined : j);
  };

  it("acceptEdits, sin prompts de permiso y sin sesión guardada", () => {
    expect(args.slice(0, 3)).toEqual(["-p", "--agent", "constructor"]);
    expect(lista("--permission-mode")).toEqual(["acceptEdits"]);
    expect(lista("--permission-prompts")).toEqual(["none"]);
    expect(args).toContain("--no-session-persistence");
    expect(args).not.toContain("bypassPermissions");
  });

  it("permite tests, git de lectura y lo extra; niega commit y push", () => {
    expect(lista("--allowedTools")).toEqual(expect.arrayContaining(["Bash(npm test:*)", "Bash(git diff:*)", "Bash(make lint:*)"]));
    expect(lista("--allowedTools").some((t) => /commit|push/.test(t))).toBe(false);
    expect(lista("--disallowedTools")).toEqual(expect.arrayContaining(["Bash(git commit:*)", "Bash(git push:*)"]));
  });
});

describe("PROMPTS del bucle de corrección", () => {
  it("el constructor corrige contra el veredicto archivado y deja correcciones.md", () => {
    const p = PROMPTS.corregir("T1.7", "npm test", 2);
    expect(p).toMatch(/\.revision\/T1\.7\/ronda-2\/veredicto\.md/);
    expect(p).toMatch(/\.revision\/T1\.7\/ronda-2\/correcciones\.md/);
    expect(p).toMatch(/npm test/);
  });

  it("el aprobador sabe en qué ronda está y dónde están las anteriores", () => {
    expect(PROMPTS.aprobar("T1.7", "npm test", 1)).toMatch(/ronda 1 de 3/);
    expect(PROMPTS.aprobar("T1.7", "npm test", 1)).not.toMatch(/ronda-/);
    expect(PROMPTS.aprobar("T1.7", "npm test", 3)).toMatch(/\.revision\/T1\.7\/ronda-\*\//);
  });
});

describe("lectura de resultados", () => {
  it("resultadoClaude lee el JSON de claude -p y tolera texto plano", () => {
    expect(resultadoClaude('{"result":"listo","total_cost_usd":0.42,"is_error":false}')).toEqual({ texto: "listo", costo: 0.42, error: false, denegaciones: [] });
    expect(resultadoClaude(JSON.stringify({ result: "x", permission_denials: [{ tool_name: "Bash", tool_input: { command: "grep -rn a ." } }, { tool_name: "Write", tool_input: { file_path: "/x" } }] })).denegaciones)
      .toEqual(["Bash: grep -rn a .", "Write: /x"]);
    expect(resultadoClaude("hola\n")).toEqual({ texto: "hola", costo: 0, error: false, denegaciones: [] });
    expect(resultadoClaude('{"result":"x","is_error":true}').error).toBe(true);
  });

  it("conBloqueantes sigue el formato de _formato.md", () => {
    expect(conBloqueantes("x\n## Veredicto: CON BLOQUEANTES\n")).toBe(true);
    expect(conBloqueantes("## Veredicto: SIN BLOQUEANTES\nCON BLOQUEANTES si hay HIGH")).toBe(false);
  });

  it("veredictoDe lee la cabecera del aprobador", () => {
    expect(veredictoDe("# Veredicto: APROBADO\n")).toBe("APROBADO");
    expect(veredictoDe("## Veredicto de T1.6: **CAMBIOS REQUERIDOS**")).toBe("CAMBIOS REQUERIDOS");
    expect(veredictoDe("Nada de BLOQUEADO aquí")).toBeNull();
  });

  it("revisoresDeVia lee la salida de via.mjs", () => {
    expect(revisoresDeVia("FTD: seguridad codigo → .revision/T1.6/via.md\n")).toEqual({ via: "FTD", revisores: ["seguridad", "codigo"] });
    expect(() => revisoresDeVia("Error")).toThrow(/no devolvió la vía/);
  });

  it("el informe UI «no aplica» no tiene bloqueantes", () => {
    expect(conBloqueantes(informeUiNoAplica("T1.6"))).toBe(false);
    expect(informeUiNoAplica("T1.6")).toMatch(/No aplica/);
  });
});

// --- Pipeline completo en un repo de prueba --------------------------------

const ENV_GIT = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@example.com", GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@example.com" };
const SPEC = (archivos) => `# T9.1 — Suma
## Objetivo
Sumar dos números.

## Alcance
- Incluye: la función suma.
- No incluye: resta.

## Archivos
${archivos.map((a) => `- \`${a}\``).join("\n")}

## Criterios de aceptación
1. suma(2, 3) devuelve 5 → test \`tests/suma.test.js\`: suma básica

## Preguntas abiertas
Ninguna
`;
const PLANNER = (tocar) => `# planner
## 4. Backlog
| ID | Tarea | Dep. | Ses. | Leer | Tocar | Criterio de salida |
|---|---|---|---|---|---|---|
| ⬜ T9.1 | Suma | — | 1 | — | ${tocar} | suma |
`;

// `claude` simulado: actúa según --agent dentro del worktree y registra cada llamada.
const FAKE_CLAUDE = `#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const agente = process.argv[process.argv.indexOf("--agent") + 1];
const prompt = fs.readFileSync(0, "utf8");
fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify({ agente, args: process.argv.slice(2), prompt, cwd: process.cwd() }) + "\\n");
const escribir = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const t = (prompt.match(/T\\d+\\.\\d+/) || ["T9.1"])[0];
const env = (nombre) => process.env[nombre + "_" + t.replace(".", "_")] || process.env[nombre];
if (agente === "planificador" && process.env.FAKE_SPEC !== "-") escribir("specs/" + t + ".md", process.env.FAKE_SPEC);
const correcciones = prompt.match(/\\.revision\\/\\S+\\/correcciones\\.md/);
if (agente === "constructor" && correcciones) escribir(correcciones[0], "| # | Corregido |\\n");
else if (agente === "constructor") {
  const nombre = t === "T9.2" ? "resta" : "suma";
  for (const f of (env("FAKE_CODIGO") || "src/" + nombre + ".js").split(",")) escribir(f, "export const " + nombre + " = (a, b) => a " + (nombre === "resta" ? "-" : "+") + " b;\\n");
  escribir("tests/" + nombre + ".test.js", 'import assert from "node:assert";\\nimport { ' + nombre + ' } from "../src/' + nombre + '.js";\\nassert.equal(' + nombre + "(5, 3), " + (nombre === "resta" ? 2 : 8) + ");\\n");
}
if (process.env.FAKE_CLAUDE_CUOTA === agente) { process.stdout.write(JSON.stringify({ result: "Claude usage limit reached", is_error: true })); process.exit(1); }
if (agente === "probador" && process.env.FAKE_ESCENARIOS_MALO_UNA && !prompt.includes("fue rechazado")) escribir(".revision/" + t + "/escenarios.json", process.env.FAKE_ESCENARIOS_MALO_UNA);
else if (agente === "probador") escribir(".revision/" + t + "/escenarios.json", env("FAKE_ESCENARIOS") || (t === "T9.2"
  ? JSON.stringify({ tarea: t, escenarios: [{ id: "e01", criterio: 1, titulo: "resta", pasos: [{ id: "r", modulo: "src/resta.js", funcion: "resta", args: [5, 3], espera: { valor: 2 } }] }] })
  : JSON.stringify({ tarea: t, escenarios: [{ id: "e01", criterio: 1, titulo: "suma", pasos: [{ id: "r", modulo: "src/suma.js", funcion: "suma", args: [2, 3], espera: { valor: 5 } }] }] })));
// Informe que cumple el contrato común (evidencia.mjs); FAKE_INFORME_MALO lo rompe para ese agente.
const contrato = (citas) => "\\n## Qué verifiqué\\n- Leí el diff\\n\\n## Evidencia\\n" + citas + "\\n\\n## Qué supuse\\nNinguno\\n\\n## Qué no pude verificar\\nNada\\n";
const malo = process.env.FAKE_INFORME_MALO === agente || (process.env.FAKE_INFORME_MALO_UNA === agente && !prompt.includes("fue rechazado"));
const verifique = (texto) => (malo ? texto.replace("- Leí el diff", "Todo bien") : texto);
const capturas = (prompt.match(/\\.revision\\/\\S+\\.png/g) || []).map((c) => "\\x60" + c + "\\x60").join("\\n");
if (agente === "revisor-ui") escribir(".revision/" + t + "/ui.md", verifique("## Veredicto: SIN BLOQUEANTES\\n\\n## Recorrido\\n- Inicio: se ve bien\\n" + contrato(capturas)));
if (agente === "revisor-codigo") escribir(".revision/" + t + "/codigo.md", verifique("## Veredicto: SIN BLOQUEANTES\\n" + contrato("\\x60evidencia/matriz.md\\x60")));
// FAKE_VEREDICTO: uno por ronda separados por coma; el último se repite.
const ronda = fs.readFileSync(process.env.FAKE_LOG, "utf8").split("\\n").filter((l) => l.includes('"agente":"aprobador"')).length;
const veredictos = (process.env.FAKE_VEREDICTO || "APROBADO").split(",");
if (agente === "aprobador") escribir(".revision/" + t + "/veredicto.md", verifique("# Veredicto: " + veredictos[Math.min(ronda, veredictos.length) - 1] + "\\n" + (process.env.FAKE_ARRIBA || "") + "\\n" + contrato("\\x60evidencia/matriz.md\\x60")));
if (agente === "aprobador") {
  const malo = process.env.FAKE_JUICIO_MALO === "1" || (process.env.FAKE_JUICIO_MALO_UNA === "1" && !prompt.includes("fue rechazado"));
  escribir(".revision/" + t + "/veredicto.juicio.json", malo ? "{" : JSON.stringify({ hallazgos_confirmados: [], hallazgos_descartados: [], criterios: [{ numero: 1, modo: "ejecutado", evidencia: "matriz.md" }], tests: { comando: "npm test", salida: 0, fecha: "2026-11-09T00:00:00Z" } }));
}
process.stdout.write(JSON.stringify({ result: agente + " listo", total_cost_usd: 0.01, is_error: false, ...(process.env.FAKE_DENEGA === agente ? { permission_denials: [{ tool_name: "Bash", tool_input: { command: "grep -rn foo src/" } }] } : {}) }));
`;

// gemini.mjs simulado: conserva los exports del real y escribe el informe sin red.
const FAKE_GEMINI = `export * from "./gemini-real.mjs";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rol = process.argv[2];
  const tarea = process.argv[process.argv.indexOf("--tarea") + 1];
  fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify({ agente: "gemini " + rol, args: process.argv.slice(2), cwd: process.cwd() }) + "\\n");
  if (process.env.FAKE_GEMINI_CUOTA === rol) { process.stderr.write("Error: Cuota agotada en agy\\n"); process.exit(1); }
  if (process.env.FAKE_GEMINI_INVALIDO === rol) { process.stderr.write("Error: informe rechazado por evidencia.mjs tras 2 intentos:\\n- «Evidencia» no cita una ruta de evidencia/ ni trae salida literal\\n"); process.exit(1); }
  const bloquea = rol === "spec" && process.env.FAKE_SPEC_BLOQUEA === "1";
  fs.mkdirSync(".revision/" + tarea, { recursive: true });
  fs.writeFileSync(".revision/" + tarea + "/" + rol + ".md", "## Veredicto: " + (bloquea ? "CON BLOQUEANTES" : "SIN BLOQUEANTES") + "\\n" + (process.env["FAKE_INFORME_" + rol] || ""));
}
`;

// capturas.sh simulado: deja los PNG y los WebP de la pantalla y anota la URL.
const CAPTURAS_SH = `#!/bin/sh
echo "$2 $3" >> "$FAKE_LOG.capturas"
[ -n "$FAKE_SIN_WEBP" ] && exit 0
for v in 360-claro 360-oscuro 1280-claro 1280-oscuro; do
  printf png > ".revision/$1/captura-$3-$v.png"
  printf webp > ".revision/$1/captura-$3-$v.webp"
done
`;

let raiz, repo, log;

function git(...args) {
  return execFileSync("git", args, { cwd: repo, env: { ...process.env, ...ENV_GIT }, encoding: "utf8" });
}

/** Repo de prueba con la fábrica instalada y commiteada (el worktree sale de HEAD). */
function montarRepo({ tocar = "`src/suma.js`, `tests/suma.test.js`", sinAgentes = false, sinRevisorUi = false, python = null, investigacion = null } = {}) {
  execFileSync(path.resolve(import.meta.dirname, "../instalar.sh"), [repo, "--carril", "software"], { encoding: "utf8" });
  const scripts = path.join(repo, "scripts/revision");
  renameSync(path.join(scripts, "gemini.mjs"), path.join(scripts, "gemini-real.mjs"));
  writeFileSync(path.join(scripts, "gemini.mjs"), FAKE_GEMINI);
  writeFileSync(path.join(repo, "planner.md"), PLANNER(tocar));
  writeFileSync(path.join(repo, "package.json"), '{"type":"module"}\n');
  if (sinAgentes) rmSync(path.join(repo, ".claude/agents/aprobador.md"));
  if (sinRevisorUi) rmSync(path.join(repo, ".claude/agents/revisor-ui.md"));
  writeFileSync(path.join(repo, "scripts/revision/capturas.sh"), CAPTURAS_SH);
  if (python !== null) { // carril ML (T3.4): trae scripts/ml/verificar.mjs y código Python
    cpSync(path.join(SKILL, "carriles/ml/revision/scripts/ml"), path.join(repo, "scripts/ml"), { recursive: true });
    mkdirSync(path.join(repo, "src"), { recursive: true });
    writeFileSync(path.join(repo, "src/modelo.py"), python);
  }
  if (investigacion !== null) { // carril investigación (T4.5): scripts del corpus + archivos del paper de prueba
    cpSync(path.join(SKILL, "carriles/investigacion/proyecto/scripts/investigacion"), path.join(repo, "scripts/investigacion"), { recursive: true });
    for (const [ruta, texto] of Object.entries(investigacion)) {
      mkdirSync(path.dirname(path.join(repo, ruta)), { recursive: true });
      writeFileSync(path.join(repo, ruta), texto);
    }
  }
  git("add", ".");
  git("commit", "--quiet", "-m", "fábrica");
}

function fabrica(args, env = {}) {
  const r = spawnSync(process.execPath, [path.join(repo, "scripts/fabrica/fabrica.mjs"), ...args], {
    cwd: repo,
    encoding: "utf8",
    env: {
      ...process.env,
      FABRICA_CLAUDE: path.join(raiz, "claude"),
      FABRICA_WORKTREES: path.join(raiz, "worktrees"),
      FAKE_LOG: log,
      FABRICA_TESTS: "node tests/suma.test.js",
      FAKE_SPEC: SPEC(["src/suma.js", "tests/suma.test.js"]),
      ...env
    }
  });
  return { codigo: r.status, salida: r.stdout, error: r.stderr };
}

const llamadas = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : []);
const wt = () => path.join(raiz, "worktrees", "T9.1");

beforeEach(() => {
  raiz = realpathSync(mkdtempSync(path.join(tmpdir(), "ia-factory-fab-")));
  repo = path.join(raiz, "proyecto");
  log = path.join(raiz, "llamadas.jsonl");
  mkdirSync(repo);
  git("init", "--quiet", "-b", "main");
  writeFileSync(path.join(raiz, "claude"), FAKE_CLAUDE);
  chmodSync(path.join(raiz, "claude"), 0o755);
});

afterEach(() => {
  rmSync(raiz, { recursive: true, force: true });
});

describe("correr: un hijo que no lee stdin (L13)", () => {
  it("si termina antes de que le escriban, no tumba la fábrica", async () => {
    const r = await correr(process.execPath, ["-e", "process.exit(0)"], { cwd: raiz, entrada: "x".repeat(4_000_000) });
    expect(r.codigo).toBe(0);
  });
});

describe("fabrica TX.Y: pipeline completo", () => {
  it("FTD: spec → auditoría → construir → vía → Seguridad + Código → APROBADO, todo en el worktree", () => {
    montarRepo();
    const r = fabrica(["T9.1"]);
    expect(r.error).not.toMatch(/Error:/);
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(r.salida).toMatch(/T9\.1: APROBADO/);
    const orden = llamadas().map((l) => l.agente);
    expect(orden.slice(0, 4)).toEqual(["planificador", "gemini spec", "constructor", expect.any(String)]);
    expect(orden).toEqual(expect.arrayContaining(["gemini seguridad", "revisor-codigo"]));
    expect(orden).not.toContain("gemini logica");
    expect(orden.at(-1)).toBe("aprobador");
    expect(llamadas().every((l) => l.cwd === wt())).toBe(true);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/via.md"), "utf8")).toMatch(/Vía de T9\.1: FTD/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/ui.md"), "utf8")).toMatch(/No aplica/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/# Fábrica T9\.1: APROBADO[\s\S]*aprobador/);
    expect(existsSync(path.join(repo, "src/suma.js"))).toBe(false);
  });

  it("al APROBAR, fabrica.md deja el siguiente paso: commit manual y integrar.mjs --dry-run (T2.6, D4)", () => {
    montarRepo();
    fabrica(["T9.1"]);
    const informe = readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8");
    expect(informe).toMatch(/Siguiente paso[\s\S]*commitea[\s\S]*integrar\.mjs --tarea T9\.1 --ronda 1 --raiz \S+ --dry-run/);
  });

  it("los agentes Claude corren con acceptEdits y sin poder commitear", () => {
    montarRepo();
    fabrica(["T9.1"], { FABRICA_TESTS: "node tests/suma.test.js --ok" });
    const claude = llamadas().filter((l) => !l.agente.startsWith("gemini"));
    expect(claude.length).toBeGreaterThanOrEqual(4);
    for (const l of claude) {
      expect(l.args).toEqual(expect.arrayContaining(["acceptEdits", "Bash(node tests/suma.test.js --ok:*)", "Bash(git commit:*)"]));
    }
    expect(claude.find((l) => l.agente === "aprobador").prompt).toMatch(/node tests\/suma.test.js --ok/);
  });

  it("el probador corre tras construir y antes de revisar; la evidencia queda en el worktree", () => {
    montarRepo();
    expect(fabrica(["T9.1"]).codigo).toBe(SALIDA.APROBADO);
    const orden = llamadas().map((l) => l.agente);
    expect(orden.indexOf("probador")).toBe(orden.indexOf("constructor") + 1);
    expect(llamadas().find((l) => l.agente === "probador").prompt).toMatch(/No leas el código/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/evidencia/matriz.md"), "utf8")).toMatch(/en verde/);
    expect(llamadas().find((l) => l.agente === "aprobador").prompt).toMatch(/evidencia\/ \(matriz\.md\)/);
  });

  it("deja la página de evidencia (T1.12) y fabrica.md la enlaza", () => {
    montarRepo();
    expect(fabrica(["T9.1"]).codigo).toBe(SALIDA.APROBADO);
    const pagina = readFileSync(path.join(wt(), ".revision/T9.1/evidencia.html"), "utf8");
    expect(pagina).toMatch(/Evidencia de T9\.1/);
    expect(pagina).not.toMatch(/<script|src=|href=/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/Evidencia para ti: `\.revision\/T9\.1\/evidencia\.html`/);
  });

  it("con un bug sembrado la página dice «Con fallos»", () => {
    montarRepo();
    const mal = JSON.stringify({ tarea: "T9.1", escenarios: [{ id: "e01", criterio: 1, titulo: "suma", pasos: [{ id: "r", modulo: "src/suma.js", funcion: "suma", args: [2, 3], espera: { valor: 6 } }] }] });
    fabrica(["T9.1"], { FAKE_ESCENARIOS: mal });
    expect(readFileSync(path.join(wt(), ".revision/T9.1/evidencia.html"), "utf8")).toMatch(/Con fallos[\s\S]*esperaba 6, obtuvo 5/);
  });

  it("bug sembrado: el escenario falla → matriz con FALLA, ronda con CAMBIOS REQUERIDOS sin revisores ni aprobador", () => {
    montarRepo();
    const mal = JSON.stringify({ tarea: "T9.1", escenarios: [{ id: "e01", criterio: 1, titulo: "suma", pasos: [{ id: "r", modulo: "src/suma.js", funcion: "suma", args: [2, 3], espera: { valor: 6 } }] }] });
    const r = fabrica(["T9.1"], { FAKE_ESCENARIOS: mal });
    expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
    const orden = llamadas().map((l) => l.agente);
    expect(orden).not.toContain("aprobador");
    expect(orden).not.toContain("revisor-codigo");
    expect(orden.filter((a) => a === "constructor")).toHaveLength(1 + (RONDAS_REVISION - 1));
    const ronda1 = path.join(wt(), ".revision/T9.1/ronda-1");
    expect(readFileSync(path.join(ronda1, "veredicto.md"), "utf8")).toMatch(/CAMBIOS REQUERIDOS[\s\S]*escenario e01.*esperaba 6, obtuvo 5/);
    expect(readFileSync(path.join(ronda1, "evidencia/matriz.md"), "utf8")).toMatch(/❌ FALLA/);
    expect(r.salida).toMatch(/CAMBIOS REQUERIDOS/);
  });

  it("carril ML: aleatoriedad sin semilla → CAMBIOS REQUERIDOS sin revisores ni aprobador (T3.4)", () => {
    montarRepo({ python: "from sklearn.model_selection import train_test_split\ntrain_test_split(df, test_size=0.2)\n" });
    const r = fabrica(["T9.1"]);
    expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
    const orden = llamadas().map((l) => l.agente);
    expect(orden).not.toContain("aprobador");
    expect(orden).not.toContain("revisor-codigo");
    expect(readFileSync(path.join(wt(), ".revision/T9.1/ronda-1/veredicto.md"), "utf8")).toMatch(/semillas.*src\/modelo\.py:2.*train_test_split/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/semillas \(ronda 1\).*FALLA/);
  });

  it("carril ML: con semilla fija sigue el pipeline y deja .revision/TX.Y/ml/semillas.json (T3.4)", () => {
    montarRepo({ python: "SEMILLA = 7\ntrain_test_split(df, random_state=SEMILLA)\n" });
    const r = fabrica(["T9.1"]);
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(JSON.parse(readFileSync(path.join(wt(), ".revision/T9.1/ml/semillas.json"), "utf8")).hallazgos).toEqual([]);
  });

  it("carril ML: FABRICA_REPRODUCIR con salida distinta → CAMBIOS REQUERIDOS (T3.4)", () => {
    montarRepo({ python: "SEMILLA = 7\n" });
    const r = fabrica(["T9.1"], { FABRICA_REPRODUCIR: "node -e \"console.log(Math.random())\"" });
    expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/ronda-1/veredicto.md"), "utf8")).toMatch(/reproducir.*distintos/);
  });

  it("carril ML: FABRICA_REPRODUCIR estable con --archivo de métricas → sigue (T3.4)", () => {
    montarRepo({ python: "SEMILLA = 7\n" });
    const r = fabrica(["T9.1"], { FABRICA_REPRODUCIR: "node -e \"require('fs').writeFileSync('m.json','{}')\"", FABRICA_REPRODUCIR_ARCHIVO: "m.json" });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(JSON.parse(readFileSync(path.join(wt(), ".revision/T9.1/ml/reproducir.json"), "utf8")).ok).toBe(true);
  });

  it("proyecto sin scripts/ml: no se hace ninguna verificación ML (T3.4)", () => {
    montarRepo();
    fabrica(["T9.1"]);
    expect(existsSync(path.join(wt(), ".revision/T9.1/ml"))).toBe(false);
  });

  describe("carril investigación (T4.5)", () => {
    const fuente = (o = {}) => {
      const c = { clave: "perez-2020-redes", tipo: "libro", autores: "Pérez, A.", anio: "2020", titulo: "Redes", medio: "Editorial X",
        doi: "sin-doi", url: "https://ejemplo.org/redes", accedido: "2026-11-09", verificado: "", ...o };
      return `---\n${Object.entries(c).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n`;
    };

    it("corpus inválido → CAMBIOS REQUERIDOS sin revisores ni aprobador", () => {
      montarRepo({ investigacion: { "research/corpus/perez-2020-redes.md": fuente({ tipo: "tuit" }) } });
      const r = fabrica(["T9.1"]);
      expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
      const orden = llamadas().map((l) => l.agente);
      expect(orden).not.toContain("aprobador");
      expect(readFileSync(path.join(wt(), ".revision/T9.1/ronda-1/veredicto.md"), "utf8")).toMatch(/corpus: perez-2020-redes\.md: tipo/);
      expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/corpus \(ronda 1\).*FALLA/);
    });

    it("documento que cita un DOI fuera del corpus → CAMBIOS REQUERIDOS", () => {
      montarRepo({ investigacion: { "research/corpus/perez-2020-redes.md": fuente(), "paper.md": "Ver 10.9999/ajeno.1.\n" } });
      const r = fabrica(["T9.1"], { FABRICA_DOCUMENTOS: "paper.md" });
      expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
      expect(readFileSync(path.join(wt(), ".revision/T9.1/ronda-1/veredicto.md"), "utf8")).toMatch(/doi: paper\.md.*10\.9999\/ajeno\.1.*fuera del corpus/);
    });

    it("corpus válido y documento limpio → sigue y deja .revision/TX.Y/investigacion/", () => {
      montarRepo({ investigacion: { "research/corpus/perez-2020-redes.md": fuente(), "paper.md": "Sin DOI.\n" } });
      const r = fabrica(["T9.1"], { FABRICA_DOCUMENTOS: "paper.md" });
      expect(r.codigo).toBe(SALIDA.APROBADO);
      expect(readFileSync(path.join(wt(), ".revision/T9.1/investigacion/corpus.txt"), "utf8")).toMatch(/1 fuentes, 0 errores/);
    });

    it("Crossref inalcanzable → la corrida se corta, no culpa al constructor", () => {
      montarRepo({ investigacion: { "research/corpus/perez-2020-redes.md": fuente({ doi: "10.1000/abc.123", url: "" }) } });
      const r = fabrica(["T9.1"], { CROSSREF_API: "http://127.0.0.1:1/works/" });
      expect(r.codigo).not.toBe(SALIDA.APROBADO);
      expect(r.codigo).not.toBe(SALIDA["CAMBIOS REQUERIDOS"]);
      expect(r.salida + r.error).toMatch(/no pudo comprobar los DOI/);
    });

    it("Crossref caído NO esconde los fallos reales de la ronda: CAMBIOS REQUERIDOS con los otros fallos", () => {
      montarRepo({ investigacion: { "research/corpus/perez-2020-redes.md": fuente({ doi: "10.1000/abc.123", url: "" }) } });
      const r = fabrica(["T9.1"], { CROSSREF_API: "http://127.0.0.1:1/works/", FABRICA_TESTS: "node -e \"process.exit(1)\"" });
      expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
      expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/doi \(ronda 1\).*NO VERIFICABLE/);
    });

    it("proyecto sin scripts/investigacion: no se hace ninguna verificación (T4.5)", () => {
      montarRepo();
      fabrica(["T9.1"]);
      expect(existsSync(path.join(wt(), ".revision/T9.1/investigacion"))).toBe(false);
    });
  });

  it("escenarios.json inválido dos veces → error de la fábrica, no aprobación (L16)", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_ESCENARIOS: JSON.stringify({ escenarios: [{ id: "x" }] }) });
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.salida).toMatch(/escenarios\.json inválido/);
    expect(llamadas().filter((l) => l.agente === "probador")).toHaveLength(2);
    expect(llamadas().map((l) => l.agente)).not.toContain("aprobador");
  });

  it("escenarios.json inválido una vez: el probador reintenta con el motivo y la corrida sigue (L16)", () => {
    montarRepo();
    const malo = JSON.stringify({ tarea: "T9.1", escenarios: [{ id: "e01", criterio: 1, titulo: "x", comando: ["grep", "-n", "x", "local_privado/a"], espera: { codigo: 0 } }] });
    const r = fabrica(["T9.1"], { FAKE_ESCENARIOS_MALO_UNA: malo });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    const probador = llamadas().filter((l) => l.agente === "probador");
    expect(probador).toHaveLength(2);
    expect(probador[1].prompt).toMatch(/fue rechazado[\s\S]*secreto/);
  });

  it("escenarios.json que no es JSON: también se reintenta (L16)", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_ESCENARIOS_MALO_UNA: "no es json {" });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(llamadas().filter((l) => l.agente === "probador")[1].prompt).toMatch(/fue rechazado[\s\S]*JSON/);
  });

  it("SDD: alcance abierto en «Tocar» → corre también Lógica", () => {
    montarRepo({ tocar: "`src/`, `tests/`" });
    const r = fabrica(["T9.1"], { FAKE_SPEC: SPEC(["src/suma.js", "tests/suma.test.js"]) });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(llamadas().map((l) => l.agente)).toEqual(expect.arrayContaining(["gemini seguridad", "gemini logica", "revisor-codigo"]));
  });

  it("reutiliza la spec del repo principal sin commitear (no llama al planificador)", () => {
    montarRepo();
    mkdirSync(path.join(repo, "specs"));
    writeFileSync(path.join(repo, "specs/T9.1.md"), SPEC(["src/suma.js", "tests/suma.test.js"]));
    expect(fabrica(["T9.1"]).codigo).toBe(SALIDA.APROBADO);
    expect(llamadas().map((l) => l.agente)).not.toContain("planificador");
  });

  it(`auditoría con bloqueantes: el planificador corrige y a la ronda ${RONDAS_SPEC} se lleva al usuario`, () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_SPEC_BLOQUEA: "1" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/usuario.*rondas de auditoría/);
    const orden = llamadas().map((l) => l.agente);
    expect(orden.filter((a) => a === "gemini spec")).toHaveLength(RONDAS_SPEC);
    expect(orden.filter((a) => a === "planificador")).toHaveLength(RONDAS_SPEC);
    expect(orden).not.toContain("constructor");
  });

  it("spec con Preguntas abiertas → al usuario sin auditar ni construir", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_SPEC: SPEC(["src/suma.js"]).replace(/Ninguna\n$/, "- ¿Redondear?\n") });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/Preguntas abiertas/);
    expect(llamadas().map((l) => l.agente)).toEqual(["planificador"]);
  });

  it("tarea visible sin --url → al usuario antes de revisar; --solo-revision no reconstruye", () => {
    montarRepo({ tocar: "`src/suma.js`, `css/app.css`, `tests/suma.test.js`" });
    const env = { FAKE_SPEC: SPEC(["src/suma.js", "css/app.css", "tests/suma.test.js"]), FAKE_CODIGO: "src/suma.js,css/app.css" };
    const r = fabrica(["T9.1"], env);
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/--solo-revision --url/);
    expect(llamadas().map((l) => l.agente)).not.toContain("revisor-codigo");
    rmSync(log);
    const r2 = fabrica(["T9.1", "--solo-revision"], env);
    expect(r2.codigo).toBe(SALIDA.usuario);
    expect(llamadas().map((l) => l.agente)).toEqual([]);
  });

  it("tarea visible con --url: UI la revisa el agente Claude con las capturas, no Gemini (D13)", () => {
    montarRepo({ tocar: "`src/suma.js`, `css/app.css`, `tests/suma.test.js`" });
    const r = fabrica(["T9.1", "--url", "http://x/"], { FAKE_SPEC: SPEC(["src/suma.js", "css/app.css", "tests/suma.test.js"]), FAKE_CODIGO: "src/suma.js,css/app.css" });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    const ui = llamadas().find((l) => l.agente === "revisor-ui");
    expect(ui.prompt).toMatch(/\.revision\/T9\.1\/captura-inicio-360-claro\.png/);
    expect(llamadas().map((l) => l.agente)).not.toContain("gemini ui");
  });

  const VISIBLE = { tocar: "`src/suma.js`, `css/app.css`, `tests/suma.test.js`" };
  const envVisible = (extra = {}) => ({ FAKE_SPEC: SPEC(["src/suma.js", "css/app.css", "tests/suma.test.js"]), FAKE_CODIGO: "src/suma.js,css/app.css", ...extra });
  const ESCENARIO_SUMA = { id: "e01", criterio: 1, titulo: "suma", pasos: [{ id: "r", modulo: "src/suma.js", funcion: "suma", args: [2, 3], espera: { valor: 5 } }] };

  it("recorre las pantallas de escenarios.json y la página muestra las capturas (D16)", () => {
    montarRepo(VISIBLE);
    const pantallas = [{ id: "carrito", titulo: "Carrito", ruta: "/carrito" }, { id: "pago", titulo: "Pago", ruta: "/pago?x=1" }];
    const r = fabrica(["T9.1", "--url", "http://x/app/"], envVisible({ FAKE_ESCENARIOS: JSON.stringify({ tarea: "T9.1", escenarios: [ESCENARIO_SUMA], pantallas }) }));
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(readFileSync(`${log}.capturas`, "utf8")).toBe("http://x/carrito carrito\nhttp://x/pago?x=1 pago\n");
    const prompt = llamadas().find((l) => l.agente === "revisor-ui").prompt;
    expect(prompt).toMatch(/captura-carrito-360-claro\.png[\s\S]*captura-pago-1280-oscuro\.png/);
    expect(prompt).toMatch(/`carrito` es la ruta `\/carrito` \(Carrito\)/);
    const evidencia = path.join(wt(), ".revision/T9.1/evidencia");
    expect(JSON.parse(readFileSync(path.join(evidencia, "recorrido.json"), "utf8")).map((p) => p.capturas.length)).toEqual([4, 4]);
    expect(JSON.parse(readFileSync(path.join(evidencia, "hashes.json"), "utf8"))).toHaveProperty(["captura-pago-360-claro.webp"]);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/evidencia.html"), "utf8")).toMatch(/UX\/UI[\s\S]*Carrito[\s\S]*data:image\/webp/);
  });

  it("capturas.sh que no deja las imágenes: error claro, el revisor UI no opina sin ellas", () => {
    montarRepo(VISIBLE);
    const r = fabrica(["T9.1", "--url", "http://x/"], envVisible({ FAKE_SIN_WEBP: "1" }));
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.salida).toMatch(/capturas\.sh no dejó/);
    expect(llamadas().map((l) => l.agente)).not.toContain("revisor-ui");
  });

  it("revisor UI que no cita las capturas: informe rechazado, nunca aprueba", () => {
    montarRepo(VISIBLE);
    const r = fabrica(["T9.1", "--url", "http://x/"], envVisible({ FAKE_INFORME_MALO: "revisor-ui" }));
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.salida).toMatch(/revisor-ui: informe rechazado/);
    expect(llamadas().map((l) => l.agente)).not.toContain("aprobador");
  });

  it("informe de Código inválido: se reintenta una vez con el motivo y la corrida sigue", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_INFORME_MALO_UNA: "revisor-codigo" });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    const codigo = llamadas().filter((l) => l.agente === "revisor-codigo");
    expect(codigo).toHaveLength(2);
    expect(codigo[1].prompt).toMatch(/fue rechazado[\s\S]*no lista comprobaciones/);
  });

  it("informe de Código inválido dos veces: falla la ronda, no llega al aprobador", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_INFORME_MALO: "revisor-codigo" });
    expect(r.codigo).toBe(SALIDA.error);
    expect(llamadas().map((l) => l.agente)).not.toContain("aprobador");
  });

  it("cada revisor y el aprobador dejan su dictamen JSON válido, con el hash del informe (D18)", () => {
    montarRepo();
    expect(fabrica(["T9.1"]).codigo).toBe(SALIDA.APROBADO);
    const dir = path.join(wt(), ".revision/T9.1");
    const codigo = JSON.parse(readFileSync(path.join(dir, "codigo.dictamen.json"), "utf8"));
    expect(codigo).toMatchObject({ rol: "codigo", veredicto: "SIN BLOQUEANTES", tarea: "T9.1", ronda: 1 });
    const apr = JSON.parse(readFileSync(path.join(dir, "veredicto.dictamen.json"), "utf8"));
    expect(apr).toMatchObject({ rol: "aprobador", veredicto: "APROBADO" });
    expect(apr.dictamenes_vistos.map((d) => d.rol).sort()).toEqual(["codigo", "seguridad"]);
  });

  it("juicio del aprobador inválido una vez: se reintenta con el motivo y la corrida sigue", () => {
    montarRepo();
    expect(fabrica(["T9.1"], { FAKE_JUICIO_MALO_UNA: "1" }).codigo).toBe(SALIDA.APROBADO);
    expect(llamadas().filter((l) => l.agente === "aprobador")).toHaveLength(2);
  });

  it("juicio del aprobador inválido dos veces: falla la ronda", () => {
    montarRepo();
    expect(fabrica(["T9.1"], { FAKE_JUICIO_MALO: "1" }).codigo).toBe(SALIDA.error);
  });

  it("veredicto sin las secciones del contrato: nunca cuenta como aprobación", () => {
    montarRepo();
    expect(fabrica(["T9.1"], { FAKE_INFORME_MALO: "aprobador" }).codigo).toBe(SALIDA.error);
  });

  it("criterio sin escenario: el aprobador debe decir «leído» arriba o se rechaza", () => {
    montarRepo();
    const spec = SPEC(["src/suma.js", "tests/suma.test.js"]).replace("## Preguntas abiertas", "2. suma es pura → test `tests/suma.test.js`: pura\n\n## Preguntas abiertas");
    expect(fabrica(["T9.1"], { FAKE_SPEC: spec }).codigo).toBe(SALIDA.error);
    rmSync(path.join(raiz, "worktrees"), { recursive: true, force: true });
    git("worktree", "prune");
    git("branch", "-D", "fabrica/T9.1");
    expect(fabrica(["T9.1"], { FAKE_SPEC: spec, FAKE_ARRIBA: "Leído sin ejecutar: criterio 2." }).codigo).toBe(SALIDA.APROBADO);
  });

  it("una Dn sin commitear llega al aprobador: el worktree sale de HEAD y no la vería (L11)", () => {
    montarRepo();
    writeFileSync(path.join(repo, "memoria.md"), "## 3\n### D9 — Decisión recién tomada\n");
    expect(fabrica(["T9.1"]).codigo).toBe(SALIDA.APROBADO);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/memoria.md"), "utf8")).toMatch(/D9 — Decisión recién tomada/);
    expect(llamadas().find((l) => l.agente === "aprobador").prompt).toMatch(/\.revision\/T9\.1\/memoria\.md/);
    expect(git("-C", wt(), "status", "--porcelain", "memoria.md")).toBe("");
  });

  it("al relanzar se refresca la memoria: vale lo que el dueño decidió después", () => {
    montarRepo();
    writeFileSync(path.join(repo, "memoria.md"), "vieja\n");
    fabrica(["T9.1"]);
    writeFileSync(path.join(repo, "memoria.md"), "nueva\n");
    fabrica(["T9.1", "--solo-revision"]);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/memoria.md"), "utf8")).toBe("nueva\n");
  });

  it("L12: lo que claude -p le niega a un agente queda en denegaciones.md, con rol y comando", () => {
    montarRepo();
    expect(fabrica(["T9.1"], { FAKE_DENEGA: "aprobador" }).codigo).toBe(SALIDA.APROBADO);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/denegaciones.md"), "utf8")).toMatch(/aprobador.*Bash: grep -rn foo src\//);
  });

  it("L6: el fabrica.md de la corrida anterior se aparta a corrida-K/ y el aprobador sabe que no es material", () => {
    montarRepo();
    fabrica(["T9.1"]);
    const dir = path.join(wt(), ".revision/T9.1");
    writeFileSync(path.join(dir, "fabrica.md"), "CORRIDA VIEJA: 1 HIGH sin informe\n");
    fabrica(["T9.1", "--solo-revision"]);
    expect(readFileSync(path.join(dir, "corrida-1/fabrica.md"), "utf8")).toMatch(/CORRIDA VIEJA/);
    expect(readFileSync(path.join(dir, "fabrica.md"), "utf8")).not.toMatch(/CORRIDA VIEJA/);
    fabrica(["T9.1", "--solo-revision"]);
    expect(existsSync(path.join(dir, "corrida-2/fabrica.md"))).toBe(true);
    expect(llamadas().filter((l) => l.agente === "aprobador").at(-1).prompt).toMatch(/fabrica\.md.*no es material/);
  });

  it("las sondas de Seguridad corren antes del aprobador y llegan a la evidencia (D16)", () => {
    montarRepo();
    const sondas = [{ id: "a1", hallazgo: null, titulo: "Suma con texto", pasos: [{ id: "r", modulo: "src/suma.js", funcion: "suma", args: ["2", 3], espera: { valor: 5 } }] }];
    const informe = `## Superficie de entrada\n- suma(a, b)\n\n## Sondas\n\`\`\`json\n${JSON.stringify(sondas)}\n\`\`\`\n`;
    const r = fabrica(["T9.1"], { FAKE_INFORME_seguridad: informe });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    const evidencia = path.join(wt(), ".revision/T9.1/evidencia");
    const { seguridad } = JSON.parse(readFileSync(path.join(evidencia, "sondas.json"), "utf8"));
    expect(seguridad.sondas[0]).toMatchObject({ id: "a1", estado: "reproducido" });
    expect(llamadas().find((l) => l.agente === "aprobador").prompt).toMatch(/evidencia\/sondas\.json/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/evidencia.html"), "utf8")).toMatch(/Necesita tu OK[\s\S]*Suma con texto[\s\S]*Cómo funciona/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/sondas \(ronda 1\).*1 reproducida/);
  });

  it("tarea visible sin el agente revisor-ui: error claro antes de capturar", () => {
    montarRepo({ tocar: "`src/suma.js`, `css/app.css`, `tests/suma.test.js`", sinRevisorUi: true });
    const r = fabrica(["T9.1", "--url", "http://x/"], { FAKE_SPEC: SPEC(["src/suma.js", "css/app.css", "tests/suma.test.js"]), FAKE_CODIGO: "src/suma.js,css/app.css" });
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.salida).toMatch(/revisor-ui/);
  });

  it("cuota agotada en un revisor → al usuario con --solo-revision, sin gastar ronda", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_GEMINI_CUOTA: "seguridad" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/[Cc]uota/);
    expect(r.salida).toMatch(/--solo-revision/);
    expect(llamadas().map((l) => l.agente)).not.toContain("aprobador");
    rmSync(log);
    expect(fabrica(["T9.1", "--solo-revision"]).codigo).toBe(SALIDA.APROBADO);
    expect(llamadas().map((l) => l.agente)).not.toContain("constructor");
  });

  it("cuota agotada en la auditoría de spec → relanzar sin --solo-revision", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_GEMINI_CUOTA: "spec" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/[Cc]uota/);
    expect(r.salida).not.toMatch(/--solo-revision/);
  });

  it("L22: un revisor que no entrega un informe válido tras sus intentos → al usuario con cómo seguir, no error (spec)", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_GEMINI_INVALIDO: "spec" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/spec no entregó un informe válido/);
    expect(r.salida).toMatch(/AGY_MODEL_SPEC/);
    expect(r.salida).toMatch(/fabrica T9\.1`/);
    expect(r.salida).not.toMatch(/--solo-revision/);
    expect(llamadas().map((l) => l.agente)).not.toContain("constructor");
  });

  it("L22: lo mismo en un revisor de la ronda → relanzar con --solo-revision y sin gastar ronda", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_GEMINI_INVALIDO: "seguridad" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/seguridad no entregó un informe válido/);
    expect(r.salida).toMatch(/AGY_MODEL_SEGURIDAD/);
    expect(r.salida).toMatch(/--solo-revision/);
    expect(llamadas().map((l) => l.agente)).not.toContain("aprobador");
  });

  it("límite de Claude en el constructor → al usuario, no error", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_CLAUDE_CUOTA: "constructor" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/[Cc]uota|límite/);
  });

  it("CAMBIOS REQUERIDOS → el constructor corrige y una nueva ronda aprueba", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_VEREDICTO: "CAMBIOS REQUERIDOS,APROBADO" });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    const orden = llamadas().map((l) => l.agente);
    expect(orden.filter((a) => a === "aprobador")).toHaveLength(2);
    expect(orden.filter((a) => a === "gemini seguridad")).toHaveLength(2);
    const correccion = llamadas().filter((l) => l.agente === "constructor")[1];
    expect(correccion.prompt).toMatch(/ronda-1\/veredicto\.md/);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/ronda-1/veredicto.md"), "utf8")).toMatch(/CAMBIOS REQUERIDOS/);
    expect(existsSync(path.join(wt(), ".revision/T9.1/ronda-1/seguridad.md"))).toBe(true);
    expect(existsSync(path.join(wt(), ".revision/T9.1/ronda-1/correcciones.md"))).toBe(true);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/veredicto.md"), "utf8")).toMatch(/APROBADO/);
    expect(existsSync(path.join(wt(), ".revision/T9.1/spec.md"))).toBe(true);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/Rondas de revisión: 2/);
  });

  it(`a la ronda ${RONDAS_REVISION} sin aprobar sale con CAMBIOS REQUERIDOS e informe para el humano`, () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_VEREDICTO: "CAMBIOS REQUERIDOS" });
    expect(r.codigo).toBe(SALIDA["CAMBIOS REQUERIDOS"]);
    expect(r.salida).toMatch(new RegExp(`tras ${RONDAS_REVISION} rondas`));
    const orden = llamadas().map((l) => l.agente);
    expect(orden.filter((a) => a === "aprobador")).toHaveLength(RONDAS_REVISION);
    expect(orden.filter((a) => a === "constructor")).toHaveLength(RONDAS_REVISION);
    const informe = readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8");
    expect(informe).toMatch(/Necesita al usuario/);
    expect(informe).toMatch(/ronda-1\/veredicto\.md[\s\S]*ronda-2\/veredicto\.md/);
    expect(informe).toMatch(/## Último veredicto[\s\S]*# Veredicto: CAMBIOS REQUERIDOS/);
  });

  it("BLOQUEADO corta el bucle sin pedir correcciones", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_VEREDICTO: "CAMBIOS REQUERIDOS,BLOQUEADO" });
    expect(r.codigo).toBe(SALIDA.BLOQUEADO);
    expect(llamadas().filter((l) => l.agente === "aprobador")).toHaveLength(2);
    expect(llamadas().filter((l) => l.agente === "constructor")).toHaveLength(2);
  });

  it("--solo-revision continúa el presupuesto: la ronda de la corrida anterior cuenta", () => {
    montarRepo();
    fabrica(["T9.1"]);
    rmSync(log);
    const r = fabrica(["T9.1", "--solo-revision"], { FAKE_VEREDICTO: "CAMBIOS REQUERIDOS,APROBADO" });
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(readFileSync(path.join(wt(), ".revision/T9.1/ronda-1/veredicto.md"), "utf8")).toMatch(/APROBADO/);
    const constructor = llamadas().filter((l) => l.agente === "constructor");
    expect(constructor).toHaveLength(1);
    expect(constructor[0].prompt).toMatch(/ronda-2\/veredicto\.md/);
    expect(llamadas().find((l) => l.agente === "aprobador").prompt).toMatch(/ronda 2 de 3/);
    expect(llamadas().map((l) => l.agente)).not.toContain("planificador");
    expect(readFileSync(path.join(wt(), ".revision/T9.1/fabrica.md"), "utf8")).toMatch(/Rondas de revisión: 3 de 3/);
  });

  it("presupuesto gastado: relanzar sale con 3 sin llamar a ningún agente", () => {
    montarRepo();
    fabrica(["T9.1"], { FAKE_VEREDICTO: "CAMBIOS REQUERIDOS" });
    rmSync(log);
    for (const args of [["T9.1"], ["T9.1", "--solo-revision"]]) {
      const r = fabrica(args);
      expect(r.codigo).toBe(SALIDA.usuario);
      expect(r.salida).toMatch(/ya usó 3 rondas[\s\S]*--reiniciar-rondas/);
    }
    expect(llamadas()).toEqual([]);
    expect(existsSync(path.join(wt(), ".revision/T9.1/ronda-3/veredicto.md"))).toBe(true);
  });

  it("--reiniciar-rondas archiva el historial en intento-K/ y da 3 rondas nuevas", () => {
    montarRepo();
    fabrica(["T9.1"], { FAKE_VEREDICTO: "CAMBIOS REQUERIDOS" });
    rmSync(log);
    const r = fabrica(["T9.1", "--solo-revision", "--reiniciar-rondas"]);
    expect(r.codigo).toBe(SALIDA.APROBADO);
    const base = path.join(wt(), ".revision/T9.1");
    for (const n of [1, 2, 3]) expect(existsSync(path.join(base, `intento-1/ronda-${n}/veredicto.md`))).toBe(true);
    expect(existsSync(path.join(base, "ronda-1"))).toBe(false);
    expect(llamadas().find((l) => l.agente === "aprobador").prompt).toMatch(/ronda 1 de 3/);
    expect(readFileSync(path.join(base, "fabrica.md"), "utf8")).toMatch(/reinicio de rondas.*intento-1/);
  });

  it("falla con un mensaje claro si la fábrica no está commiteada", () => {
    montarRepo({ sinAgentes: true });
    const r = fabrica(["T9.1"]);
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.error).toMatch(/aprobador\.md.*Commitea la fábrica/);
    expect(llamadas()).toEqual([]);
  });

  it("un agente que no deja su entregable corta la ronda con error", () => {
    montarRepo();
    const r = fabrica(["T9.1"], { FAKE_SPEC: "-" });
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.salida).toMatch(/planificador terminó sin dejar specs\/T9\.1\.md/);
  });
});

// --- Modo grupo (T1.13) -----------------------------------------------------

describe("grupo.mjs: piezas puras", () => {
  const planner = `| ID | Tarea | Dep. | Ses. | Leer | Tocar | Criterio |
|---|---|---|---|---|---|---|
| ⬜ T1.1 | Suma | — | 1 | — | \`src/suma.js\` | x |
| ⬜ T1.2 | Resta | T1.1 | 1 | — | \`src/resta.js\` | x |

## Grupos
| Grupo | Tareas (en orden) |
|---|---|
| G1 | T1.1, T1.2 |
| G2 | T1.2, T1.1 |
`;

  it("parseGrupos lee la tabla «Grupos» en orden", () => {
    expect(parseGrupos(planner)).toEqual({ G1: ["T1.1", "T1.2"], G2: ["T1.2", "T1.1"] });
    expect(parseGrupos("# nada")).toEqual({});
  });

  it("problemasDeGrupo exige el backlog y respeta «Dep.»", () => {
    expect(problemasDeGrupo(planner, "G1", ["T1.1", "T1.2"])).toEqual([]);
    expect(problemasDeGrupo(planner, "G2", ["T1.2", "T1.1"])).toEqual([expect.stringMatching(/T1\.2 depende de T1\.1.*después/)]);
    expect(problemasDeGrupo(planner, "G3", ["T1.1", "T9.9", "T1.1"])).toEqual(expect.arrayContaining([expect.stringMatching(/T9\.9 no está/), expect.stringMatching(/T1\.1 aparece dos veces/)]));
    expect(problemasDeGrupo(planner, "G4", undefined)).toEqual([expect.stringMatching(/no está en planner/)]);
    expect(tituloDeTarea(planner, "T1.2")).toBe("Resta");
  });

  it("confirmacionesDe: una Dn que cita TX.Y/sN confirma ese supuesto", () => {
    const memoria = "## 3\n### D15 — otra\nsin referencias\n\n### D16 — Descuento mayor\nConfirma T1.2/s1 y T1.2/s2.\n\n### D17 — x\nT1.2/s1 otra vez\n";
    expect(confirmacionesDe(memoria)).toEqual({ "T1.2/s1": "D16", "T1.2/s2": "D16" });
    expect(confirmacionesDe("")).toEqual({});
  });

  it("supuestosPendientes: bloqueantes sin Dn ni `confirmado`", () => {
    const esc = { supuestos: [{ id: "s1", titulo: "a" }, { id: "s2", titulo: "b", bloqueante: false }, { id: "s3", titulo: "c", confirmado: "ok" }, { id: "s4", titulo: "d" }] };
    expect(supuestosPendientes(esc, { "T1.1/s4": "D16" }, "T1.1")).toEqual([{ id: "s1", titulo: "a" }]);
    expect(supuestosPendientes({}, {}, "T1.1")).toEqual([]);
  });

  it("rutasDeStatus lee -z y salta el origen de un renombrado", () => {
    expect(rutasDeStatus("?? src/a b.js\0 M x.js\0R  nuevo.js\0viejo.js\0")).toEqual(["src/a b.js", "x.js", "nuevo.js"]);
    expect(archivosNuevos(["a", "b", "c"], ["a"])).toEqual(["b", "c"]);
  });

  it("propuestaDeCommits: un commit por tarea y la evidencia en el último; nada se ejecuta", () => {
    const md = propuestaDeCommits({ wt: "/w", rama: "fabrica/T1.1", grupo: "G1", registro: "docs/evidencia/G1", tareas: [
      { tarea: "T1.1", titulo: "Suma", archivos: ["src/a.js"] },
      { tarea: "T1.2", titulo: "It's", archivos: ["src/b.js"] }
    ] });
    expect(md).toMatch(/git add -- 'src\/a\.js'\ngit commit -m 'feat: T1\.1 — Suma'/);
    expect(md).toMatch(/git add -- 'src\/b\.js' 'docs\/evidencia\/G1'\ngit commit -m 'feat: T1\.2 — It'\\''s'/);
    expect(md.indexOf("docs/evidencia")).toBeGreaterThan(md.indexOf("T1.2"));
  });

  it("parseArgsGrupo", () => {
    expect(parseArgsGrupo(["G1", "--url", "http://x/", "--desde", "T1.2"])).toEqual({ grupo: "G1", carril: "software", url: "http://x/", soloRevision: false, proponer: false, desde: "T1.2" });
    expect(() => parseArgsGrupo([])).toThrow(/grupo inválido/);
    expect(() => parseArgsGrupo(["G1", "--desde", "x"])).toThrow(/--desde inválido/);
    expect(() => parseArgsGrupo(["G1", "--proponer", "--desde", "T1.1"])).toThrow(/no se combina/);
    expect(() => parseArgsGrupo(["G1", "--rondas"])).toThrow(/desconocido/);
  });
});

const PLANNER_GRUPO = `# planner
## 4. Backlog
| ID | Tarea | Dep. | Ses. | Leer | Tocar | Criterio de salida |
|---|---|---|---|---|---|---|
| ⬜ T9.1 | Suma | — | 1 | — | \`src/suma.js\`, \`tests/suma.test.js\` | suma |
| ⬜ T9.2 | Resta | T9.1 | 1 | — | \`src/resta.js\`, \`tests/resta.test.js\` | resta |

## Grupos
| Grupo | Tareas (en orden) |
|---|---|
| G1 | T9.1, T9.2 |
`;
const SPEC_T92 = SPEC(["src/resta.js", "tests/resta.test.js"]).replaceAll("T9.1", "T9.2").replace("suma(2, 3) devuelve 5 → test `tests/suma.test.js`: suma básica", "resta(5, 3) devuelve 2 → test `tests/resta.test.js`: resta básica");
const SUPUESTO = JSON.stringify({
  tarea: "T9.1",
  escenarios: [{ id: "e01", criterio: 1, titulo: "suma", supuesto: "s1", pasos: [{ id: "r", modulo: "src/suma.js", funcion: "suma", args: [2, 3], espera: { valor: 5 } }] }],
  supuestos: [{ id: "s1", titulo: "¿Redondear?", origen: "La spec no lo dice.", criterios: [1], opciones: ["Redondear", "No redondear"] }]
});

describe("fabrica grupo GN", () => {
  const grupo = (args, env = {}) => fabrica(["grupo", ...args], { FABRICA_TESTS: "node tests/suma.test.js", ...env });
  const base = () => path.join(wt(), ".revision/G1");
  const ordenTareas = () => llamadas().filter((l) => /^(constructor|aprobador)$/.test(l.agente)).map((l) => `${l.agente}:${l.prompt.match(/T\d+\.\d+/)[0]}`);

  /** Repo con el grupo G1 (T9.1 → T9.2); las specs sin commitear se copian al worktree. */
  function montarGrupo() {
    montarRepo();
    writeFileSync(path.join(repo, "planner.md"), PLANNER_GRUPO);
    git("commit", "--quiet", "-am", "grupo");
    mkdirSync(path.join(repo, "specs"));
    writeFileSync(path.join(repo, "specs/T9.1.md"), SPEC(["src/suma.js", "tests/suma.test.js"]));
    writeFileSync(path.join(repo, "specs/T9.2.md"), SPEC_T92);
  }

  it("corre las dos tareas en orden, se detiene una vez al terminar y no propone commits", () => {
    montarGrupo();
    const r = grupo(["G1"]);
    expect(r.error).not.toMatch(/Error:/);
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/G1: terminado.*--proponer/);
    expect(ordenTareas()).toEqual(["constructor:T9.1", "aprobador:T9.1", "constructor:T9.2", "aprobador:T9.2"]);
    expect(llamadas().every((l) => l.cwd === wt())).toBe(true);
    const estado = JSON.parse(readFileSync(path.join(base(), "grupo.json"), "utf8"));
    expect(estado.tareas["T9.1"]).toMatchObject({ estado: "APROBADO", archivos: expect.arrayContaining(["src/suma.js", "tests/suma.test.js"]) });
    expect(estado.tareas["T9.2"].archivos.sort()).toEqual(["specs/T9.2.md", "src/resta.js", "tests/resta.test.js"]);
    expect(estado.tareas["T9.1"].archivos).not.toContain("src/resta.js");
    expect(readFileSync(path.join(base(), "evidencia.html"), "utf8")).toMatch(/T9\.1[\s\S]*T9\.2/);
    expect(readFileSync(path.join(base(), "fabrica.md"), "utf8")).toMatch(/Grupo G1: terminado[\s\S]*T9\.2 \| APROBADO/);
    expect(existsSync(path.join(base(), "commits.md"))).toBe(false);
    expect(existsSync(path.join(wt(), "docs/evidencia"))).toBe(false);
    expect(execFileSync("git", ["log", "--oneline"], { cwd: wt(), encoding: "utf8" }).trim().split("\n")).toHaveLength(2);
  });

  it("--proponer registra la evidencia (D15) y redacta un commit por tarea sin ejecutarlos", () => {
    montarGrupo();
    grupo(["G1"]);
    const antes = execFileSync("git", ["rev-parse", "HEAD"], { cwd: wt(), encoding: "utf8" });
    const r = grupo(["G1", "--proponer"]);
    expect(r.error).not.toMatch(/Error:/);
    expect(r.codigo).toBe(SALIDA.APROBADO);
    expect(existsSync(path.join(wt(), "docs/evidencia/G1/evidencia.html"))).toBe(true);
    expect(existsSync(path.join(wt(), "docs/evidencia/G1/T9.2/matriz.md"))).toBe(true);
    const md = readFileSync(path.join(base(), "commits.md"), "utf8");
    expect(md).toMatch(/git add -- [^\n]*'src\/suma\.js'[^\n]*\ngit commit -m 'feat: T9\.1 — Suma'/);
    expect(md).toMatch(/'src\/resta\.js'.*'docs\/evidencia\/G1'\ngit commit -m 'feat: T9\.2 — Resta'/);
    expect(r.salida).toMatch(/Commits propuestos para G1/);
    expect(execFileSync("git", ["rev-parse", "HEAD"], { cwd: wt(), encoding: "utf8" })).toBe(antes);
  });

  it("--proponer se niega si falta una tarea por aprobar", () => {
    montarGrupo();
    const r = grupo(["G1", "--proponer"]);
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.error).toMatch(/faltan por aprobar: T9\.1, T9\.2/);
  });

  it("supuesto bloqueante en T9.1: se detiene sin construir T9.2 y relanzar no repite T9.1", () => {
    montarGrupo();
    const env = { FAKE_ESCENARIOS_T9_1: SUPUESTO };
    const r = grupo(["G1"], env);
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/T9\.1 necesita tu OK.*T9\.1\/s1/);
    expect(ordenTareas()).toEqual(["constructor:T9.1", "aprobador:T9.1"]);
    expect(readFileSync(path.join(base(), "evidencia.html"), "utf8")).toMatch(/Necesita tu OK[\s\S]*¿Redondear\?/);
    expect(grupo(["G1", "--proponer"], env).error).toMatch(/faltan por aprobar: T9\.2/);
    rmSync(log);
    expect(grupo(["G1"], env).salida).toMatch(/T9\.1 necesita tu OK/);
    expect(llamadas()).toEqual([]);
    // El dueño lo confirma como Dn en memoria.md (que no está commiteado: se lee del repo principal).
    writeFileSync(path.join(repo, "memoria.md"), "## 3\n### D16 — Sin redondear\nConfirma T9.1/s1: no se redondea.\n");
    const r2 = grupo(["G1"], env);
    expect(r2.salida).toMatch(/G1: terminado/);
    expect(ordenTareas()).toEqual(["constructor:T9.2", "aprobador:T9.2"]);
    expect(readFileSync(path.join(base(), "evidencia.html"), "utf8")).toMatch(/s1 confirmado: registrado en D16/);
    expect(grupo(["G1", "--proponer"], env).codigo).toBe(SALIDA.APROBADO);
  });

  it("T9.2 sin aprobar detiene el grupo con su resultado; relanzar sigue en T9.2", () => {
    montarGrupo();
    const r = grupo(["G1"], { FAKE_GEMINI_CUOTA: "seguridad", FAKE_VEREDICTO: "APROBADO" });
    expect(r.codigo).toBe(SALIDA.usuario);
    expect(r.salida).toMatch(/G1: T9\.1: usuario[\s\S]*cuota[\s\S]*fabrica grupo G1 --solo-revision/);
    rmSync(log);
    const r2 = grupo(["G1", "--solo-revision"]);
    expect(r2.salida).toMatch(/G1: terminado/);
    expect(ordenTareas()).toEqual(["aprobador:T9.1", "constructor:T9.2", "aprobador:T9.2"]);
  });

  it("--desde reinicia esa tarea y las siguientes con rondas nuevas", () => {
    montarGrupo();
    grupo(["G1"]);
    rmSync(log);
    const r = grupo(["G1", "--desde", "T9.2"]);
    expect(r.salida).toMatch(/G1: terminado/);
    expect(ordenTareas()).toEqual(["constructor:T9.2", "aprobador:T9.2"]);
    expect(llamadas().find((l) => l.agente === "aprobador").prompt).toMatch(/ronda 1 de 3/);
    expect(JSON.parse(readFileSync(path.join(base(), "grupo.json"), "utf8")).tareas["T9.2"].archivos.sort()).toEqual(["specs/T9.2.md", "src/resta.js", "tests/resta.test.js"]);
  });

  it("grupo inexistente o con dependencias al revés: error claro antes de crear nada", () => {
    montarGrupo();
    expect(grupo(["G9"]).error).toMatch(/grupo G9/);
    writeFileSync(path.join(repo, "planner.md"), PLANNER_GRUPO.replace("| G1 | T9.1, T9.2 |", "| G1 | T9.2, T9.1 |"));
    git("commit", "--quiet", "-am", "al revés");
    const r = grupo(["G1"]);
    expect(r.codigo).toBe(SALIDA.error);
    expect(r.error).toMatch(/T9\.2 depende de T9\.1/);
    expect(llamadas()).toEqual([]);
  });
});

describe("FABRICA_SERVIDOR (T1.15)", () => {
  it("se lee del entorno o de .env.local", () => {
    expect(configFabrica({ FABRICA_SERVIDOR: "node app.js" }, "").servidor).toBe("node app.js");
    expect(configFabrica({}, "FABRICA_SERVIDOR=npm start").servidor).toBe("npm start");
  });
});
