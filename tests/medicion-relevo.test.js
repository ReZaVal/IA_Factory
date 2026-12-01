// Relevo de Argon en Seguridad (L21, spikes/seguridad-relevo/TK-002.md): Neon y Hydrogen sobre las dos
// tareas de T2.7. Sin modelos ni red: `agy` simulado.
import { describe, it, expect, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { CANDIDATOS, TAREAS, prepararRepo, correrRelevo, resumir } from "../docs/superpowers/spikes/seguridad-relevo/medir.mjs";

const temporales = [];
const temporal = () => {
  const d = realpathSync(mkdtempSync(path.join(tmpdir(), "ia-factory-relevo-")));
  temporales.push(d);
  return d;
};
afterEach(() => { while (temporales.length) rmSync(temporales.pop(), { recursive: true, force: true }); });

const SIN_HALLAZGOS = [
  "## Veredicto: SIN BLOQUEANTES", "", "## Hallazgos", "", "## Superficie de entrada", "- Texto libre", "",
  "## Sondas", "```json", "[]", "```", "", "## Qué verifiqué", "- Leí el diff", "", "## Evidencia", "```", "src/notas.js:1", "```", "",
  "## Qué supuse", "Ninguno", "", "## Qué no pude verificar", "- El navegador", ""
].join("\n");

function agySimulado(carpeta) {
  const ruta = path.join(carpeta, "agy");
  const registro = path.join(carpeta, "enviado.json");
  writeFileSync(ruta, `#!/usr/bin/env node
const fs = require("node:fs");
fs.writeFileSync(${JSON.stringify(registro)}, JSON.stringify({ args: process.argv.slice(2), entrada: fs.readFileSync(0, "utf8") }));
process.stdout.write(JSON.stringify({ event: "result", result: { status: "SUCCESS", response: ${JSON.stringify(SIN_HALLAZGOS)} } }) + "\\n");
`);
  chmodSync(ruta, 0o755);
  return { env: { AGY_BIN: ruta, AGY_REINTENTO_MS: "1" }, enviado: () => JSON.parse(readFileSync(registro, "utf8")) };
}

describe("relevo de Seguridad", () => {
  it("mide Neon y Hydrogen en medium sobre las dos tareas", () => {
    expect(CANDIDATOS).toEqual({ neon: "gemini-4-neon-medium", hydrogen: "gemini-4-hydrogen-medium" });
    expect(Object.keys(TAREAS)).toEqual(["1", "2"]);
  });

  it.each([["1", "T9.1", "src/notas.js"], ["2", "T9.2", "src/recordatorios.js"]])("tarea %s: deja el fixture de T2.7 sin confirmar y sin claves", (n, tarea, fuente) => {
    const dir = temporal();
    prepararRepo(n, dir);
    const cambiados = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: dir, encoding: "utf8" });
    expect(cambiados).toContain(fuente);
    expect(cambiados).toContain(`specs/${tarea}.md`);
    expect(cambiados).not.toContain("claves");
    expect(existsSync(path.join(dir, "claves.json"))).toBe(false);
    expect(readFileSync(path.join(dir, "scripts/revision/roles/_contexto.md"), "utf8")).toMatch(/cuaderno personal de notas/);
  });

  it.each(Object.entries({ neon: "gemini-4-neon-medium", hydrogen: "gemini-4-hydrogen-medium" }))("%s revisa Seguridad con %s aunque el entorno pida otro", (candidato, modelo) => {
    const carpeta = temporal();
    const agy = agySimulado(carpeta);
    const meta = correrRelevo({ candidato, tarea: "1", n: 1, resultados: carpeta, env: { ...agy.env, AGY_MODEL_SEGURIDAD: "otro" } });
    expect(meta).toMatchObject({ estado: "ok", modelo, rol: "seguridad" });
    expect(agy.enviado().args).toContain(modelo);
    expect(existsSync(path.join(carpeta, `${candidato}-t1`, "seguridad-1.md"))).toBe(true);
  });

  it("no repite una corrida válida", () => {
    const carpeta = temporal();
    const pedido = { candidato: "neon", tarea: "2", n: 1, resultados: carpeta, env: agySimulado(carpeta).env };
    correrRelevo(pedido);
    expect(() => correrRelevo(pedido)).toThrow(/ya tiene un resultado válido/);
  });

  it("resume una celda por candidato y tarea; sin 3 corridas queda parcial", () => {
    const carpeta = temporal();
    correrRelevo({ candidato: "neon", tarea: "1", n: 1, resultados: carpeta, env: agySimulado(carpeta).env });
    const celdas = resumir(carpeta, ["neon", "hydrogen"], ["1", "2"]);
    expect(celdas.map((c) => `${c.candidato}-t${c.tarea}`)).toEqual(["neon-t1", "neon-t2", "hydrogen-t1", "hydrogen-t2"]);
    expect(celdas[0]).toMatchObject({ validas: 1, resultado: "parcial" });
    expect(Object.keys(celdas[1].deteccion)).toEqual(["S1", "S2", "S3"]);
  });
});
