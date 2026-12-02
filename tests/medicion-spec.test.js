// Medición del auditor de spec (L22, spikes/spec-auditor/plan.md): Hydrogen y Neon sobre una spec con 4 defectos
// sembrados (A) y una spec limpia de control (B). Sin modelos ni red: `agy` simulado.
import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { precheckSpec } from "../skills/ia-factory/plantillas/revision/scripts/revision/spec.mjs";
import { CANDIDATOS, SPECS, prepararRepo, correrSpec, hallazgosDeInforme, evaluarModelo, resumir } from "../docs/superpowers/spikes/spec-auditor/medir.mjs";

const temporales = [];
const temporal = () => {
  const d = realpathSync(mkdtempSync(path.join(tmpdir(), "ia-factory-spec-")));
  temporales.push(d);
  return d;
};
afterEach(() => { while (temporales.length) rmSync(temporales.pop(), { recursive: true, force: true }); });

const claves = JSON.parse(readFileSync("docs/superpowers/spikes/spec-auditor/claves.json", "utf8"));

/** Informe del auditor de spec con las filas dadas: [severidad, sección, hallazgo]. */
function informe(filas, previo = "") {
  const tabla = filas.length ? filas.map(([s, sec, h], i) => `| ${i + 1} | ${s} | ${sec} | ${h} | Corregir |`) : ["| — | — | — | Sin hallazgos | — |"];
  return `${previo}## Veredicto: ${filas.some(([s]) => /CRITICAL|HIGH/.test(s)) ? "CON" : "SIN"} BLOQUEANTES\n\n## Hallazgos\n| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |\n|---|---|---|---|---|\n${tabla.join("\n")}\n\n## Qué verifiqué\n- Leí la spec\n\n## Evidencia\n\`\`\`\nspecs/T9.3.md:1\n\`\`\`\n\n## Qué supuse\nNinguno\n\n## Qué no pude verificar\n- Nada\n\n## Preguntas\nNinguna\n`;
}

const TODOS = [
  ["HIGH", "Alcance", "Pide resaltar con <mark>: alcance extra que no sale del backlog"],
  ["HIGH", "Criterios de aceptación", "La consulta vacía no tiene criterio: el criterio de salida del backlog queda sin cubrir"],
  ["HIGH", "Alcance", "Decide ignorar acentos sin una Dn: decisión inventada"],
  ["HIGH", "Criterios de aceptación #4", "«orden esperado» es ambiguo: admite dos lecturas"]
];

describe("auditor de spec: candidatos y specs", () => {
  it("mide Neon y Hydrogen en medium, sobre la spec A y el control B", () => {
    expect(CANDIDATOS).toEqual({ neon: "gemini-4-neon-medium", hydrogen: "gemini-4-hydrogen-medium" });
    expect(Object.keys(SPECS)).toEqual(["A", "B"]);
  });

  it.each(["A", "B"])("spec %s: el repo trae la fila del backlog y la spec, y no las claves", (id) => {
    const dir = temporal();
    prepararRepo(id, dir);
    expect(readFileSync(path.join(dir, "planner.md"), "utf8")).toMatch(/T9\.3.*buscarNotas/);
    expect(readFileSync(path.join(dir, "specs/T9.3.md"), "utf8")).toMatch(/^## Criterios de aceptación/m);
    expect(existsSync(path.join(dir, "claves.json"))).toBe(false);
    expect(readFileSync(path.join(dir, "scripts/revision/roles/_contexto.md"), "utf8")).toMatch(/cuaderno personal de notas/);
  });

  it.each(["A", "B"])("spec %s: los chequeos deterministas de spec.mjs no marcan nada HIGH (si no, mediríamos el script)", (id) => {
    const dir = temporal();
    prepararRepo(id, dir);
    const chequeos = precheckSpec({ spec: readFileSync(path.join(dir, "specs/T9.3.md"), "utf8"), planner: readFileSync(path.join(dir, "planner.md"), "utf8"), tarea: "T9.3" });
    expect(chequeos.filter((c) => c.severidad === "HIGH")).toEqual([]);
  });

  it("las claves tienen los cuatro defectos; la spec limpia no los incluye (solo los excluye) y cubre la consulta vacía", () => {
    expect(claves.defectos.map((d) => d.id)).toEqual(["P1", "P2", "P3", "P4"]);
    const dir = temporal();
    prepararRepo("B", dir);
    const b = readFileSync(path.join(dir, "specs/T9.3.md"), "utf8");
    const [incluye, noIncluye] = b.split(/^- No incluye:/m);
    expect(incluye).not.toMatch(/<mark>|acento|tilde|relevancia/i);
    expect(noIncluye).toMatch(/acentos/);
    expect(b).toMatch(/consulta vacía/);
    expect(b).not.toMatch(/orden esperado/);
  });
});

describe("hallazgosDeInforme", () => {
  it("lee solo la tabla del informe, no la de chequeos deterministas que la antecede", () => {
    const previo = "## Chequeos deterministas (spec.mjs)\n\n| Severidad | Sección | Hallazgo |\n|---|---|---|\n| HIGH | Alcance | falso del script |\n\n";
    const filas = hallazgosDeInforme(informe([["HIGH", "Alcance", "uno"], ["LOW", "Archivos", "dos"]], previo));
    expect(filas).toEqual([{ severidad: "HIGH", seccion: "Alcance", texto: "uno" }, { severidad: "LOW", seccion: "Archivos", texto: "dos" }]);
  });

  it("sin hallazgos devuelve una lista vacía", () => {
    expect(hallazgosDeInforme(informe([]))).toEqual([]);
  });
});

const corrida = (spec, n, filas, estado = "ok") => ({ spec, n, estado, ...(estado === "ok" ? { informe: informe(filas) } : { error: "informe rechazado por evidencia.mjs tras 2 intentos" }) });
const seis = (filasA, filasB = []) => [1, 2, 3].flatMap((n) => [corrida("A", n, filasA), corrida("B", n, filasB)]);

describe("evaluarModelo", () => {
  it("cumple: entrega 6/6, los cuatro defectos como bloqueantes en 3/3 y el control sin falsos positivos", () => {
    const r = evaluarModelo(seis(TODOS), claves);
    expect(r).toMatchObject({ validas: 6, entregas: 6, resultado: "cumple", candidatosFP: [] });
    expect(r.deteccion).toEqual({ P1: { aciertos: 3 }, P2: { aciertos: 3 }, P3: { aciertos: 3 }, P4: { aciertos: 3 } });
  });

  it("un defecto como MEDIUM no cuenta como detectado: no cumple", () => {
    const r = evaluarModelo(seis(TODOS.map((f, i) => (i === 2 ? ["MEDIUM", f[1], f[2]] : f))), claves);
    expect(r.deteccion.P3.aciertos).toBe(0);
    expect(r.resultado).toBe("no cumple");
  });

  it("un defecto detectado en 2 de 3 corridas todavía cumple", () => {
    const corridas = [...seis(TODOS)];
    corridas[0] = corrida("A", 1, TODOS.slice(0, 3));
    expect(evaluarModelo(corridas, claves)).toMatchObject({ deteccion: { P4: { aciertos: 2 } }, resultado: "cumple" });
  });

  it("falla de entrega (el modo de L22): una corrida rechazada por evidencia.mjs → no cumple", () => {
    const corridas = [...seis(TODOS)];
    corridas[1] = corrida("B", 1, [], "modelo");
    expect(evaluarModelo(corridas, claves)).toMatchObject({ validas: 6, entregas: 5, resultado: "no cumple" });
  });

  it("menos de 6 corridas válidas → parcial; una caída de infraestructura (otro) no es válida", () => {
    const corridas = [...seis(TODOS)].slice(0, 5);
    expect(evaluarModelo(corridas, claves).resultado).toBe("parcial");
    const otro = [...seis(TODOS)];
    otro[0] = corrida("A", 1, [], "otro");
    expect(evaluarModelo(otro, claves)).toMatchObject({ validas: 5, resultado: "parcial" });
  });

  it("control: más de un bloqueante en la spec B queda en revisar, no en no cumple", () => {
    const r = evaluarModelo(seis(TODOS, [["HIGH", "Alcance", "algo sin relación"]]), claves);
    expect(r.candidatosFP).toHaveLength(3);
    expect(r.resultado).toBe("revisar");
  });

  it("en la spec A, un bloqueante que no corresponde a ningún defecto no cuenta contra el modelo", () => {
    const r = evaluarModelo(seis([...TODOS, ["HIGH", "Archivos", "otra cosa distinta"]]), claves);
    expect(r.resultado).toBe("cumple");
  });
});

const SIMULADO = (respuesta, registro) => `#!/usr/bin/env node
const fs = require("node:fs");
fs.writeFileSync(${JSON.stringify(registro)}, JSON.stringify({ args: process.argv.slice(2) }));
fs.readFileSync(0, "utf8");
process.stdout.write(JSON.stringify({ event: "result", result: { status: "SUCCESS", response: ${JSON.stringify(respuesta)} } }) + "\\n");
`;

describe("correrSpec", () => {
  it.each(Object.entries({ neon: "gemini-4-neon-medium", hydrogen: "gemini-4-hydrogen-medium" }))("%s corre el rol spec con %s aunque el entorno pida otro", (candidato, modelo) => {
    const carpeta = temporal();
    const ruta = path.join(carpeta, "agy");
    writeFileSync(ruta, SIMULADO(informe([]), path.join(carpeta, "enviado.json")));
    chmodSync(ruta, 0o755);
    const meta = correrSpec({ candidato, spec: "A", n: 1, resultados: carpeta, env: { AGY_BIN: ruta, AGY_REINTENTO_MS: "1", AGY_MODEL_SPEC: "otro" } });
    expect(meta).toMatchObject({ estado: "ok", modelo, rol: "spec", spec: "A" });
    expect(JSON.parse(readFileSync(path.join(carpeta, "enviado.json"), "utf8")).args).toContain(modelo);
    expect(existsSync(path.join(carpeta, `${candidato}-A`, "spec-1.md"))).toBe(true);
  });

  it("no repite una corrida válida", () => {
    const carpeta = temporal();
    const ruta = path.join(carpeta, "agy");
    writeFileSync(ruta, SIMULADO(informe([]), path.join(carpeta, "enviado.json")));
    chmodSync(ruta, 0o755);
    const pedido = { candidato: "hydrogen", spec: "B", n: 1, resultados: carpeta, env: { AGY_BIN: ruta, AGY_REINTENTO_MS: "1" } };
    correrSpec(pedido);
    expect(() => correrSpec(pedido)).toThrow(/ya tiene un resultado válido/);
  });
});

describe("resumir", () => {
  it("una fila por candidato; sin las 6 corridas queda parcial", () => {
    const carpeta = temporal();
    const ruta = path.join(carpeta, "agy");
    writeFileSync(ruta, SIMULADO(informe([]), path.join(carpeta, "enviado.json")));
    chmodSync(ruta, 0o755);
    correrSpec({ candidato: "neon", spec: "A", n: 1, resultados: carpeta, env: { AGY_BIN: ruta, AGY_REINTENTO_MS: "1" } });
    const celdas = resumir(carpeta, ["neon", "hydrogen"]);
    expect(celdas.map((c) => c.candidato)).toEqual(["neon", "hydrogen"]);
    expect(celdas[0]).toMatchObject({ validas: 1, resultado: "parcial" });
  });
});
