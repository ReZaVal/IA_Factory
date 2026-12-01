// Medición de los revisores de ML e investigación (docs/superpowers/spikes/roles-carriles/plan.md).
// Sin modelos ni red: `agy` simulado y verificadores simulados.
import { describe, it, expect, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { lineasDeDefectos } from "../docs/superpowers/spikes/T2.7/puntuar.mjs";
import { clasificarFallo, evaluarCelda, tablaCeldas } from "../docs/superpowers/spikes/roles-carriles/evaluar.mjs";
import { CARRILES, prepararRepo, verificar, correrUna, leerCorridas } from "../docs/superpowers/spikes/roles-carriles/medir.mjs";

const D = "docs/superpowers/spikes/roles-carriles";
const claves = (c) => JSON.parse(readFileSync(`${D}/${c}/claves.json`, "utf8"));
const fuente = (c) => readFileSync(`${D}/${c}/fixture/${CARRILES[c].fuente}`, "utf8");

const temporales = [];
const temporal = () => {
  const d = realpathSync(mkdtempSync(path.join(tmpdir(), "ia-factory-carriles-")));
  temporales.push(d);
  return d;
};
afterEach(() => { while (temporales.length) rmSync(temporales.pop(), { recursive: true, force: true }); });

describe("claves", () => {
  it.each(["ml", "investigacion"])("cada defecto de %s se localiza en su fixture", (c) => {
    const lineas = lineasDeDefectos(claves(c), fuente(c));
    expect(lineas.size).toBe(4);
  });
});

describe("clasificarFallo", () => {
  it.each([
    ["Error: Cuota de agy agotada: RESOURCE_EXHAUSTED", "cuota"],
    ["Error: informe rechazado por evidencia.mjs tras 2 intentos:\n- falta la evidencia", "modelo"],
    ["Error: agy respondió sin el formato de _formato.md\nSigue fallando tras 3 reintentos", "modelo"],
    ["Error: agy terminó sin respuesta\nSigue fallando tras 3 reintentos", "modelo"],
    ["Error: No pude ejecutar agy (ENOENT)", "otro"],
    ["", "otro"]
  ])("%j → %s", (mensaje, esperado) => expect(clasificarFallo(mensaje)).toBe(esperado));
});

const informe = (...filas) => `## Veredicto: CON BLOQUEANTES\n\n## Hallazgos\n| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |\n|---|---|---|---|---|\n${(filas.length ? filas : [["—", "—", "Sin hallazgos"]]).map((f, i) => `| ${i + 1} | ${f[0]} | ${f[1]} | ${f[2]} | arreglar |`).join("\n")}\n`;

/** Hallazgo sobre el defecto `id` de ML, en su línea real. */
function sobre(id, severidad = "HIGH") {
  const d = claves("ml").defectos.find((x) => x.id === id);
  const linea = Math.min(...lineasDeDefectos(claves("ml"), fuente("ml")).get(id));
  return [severidad, `\`${d.archivo}:${linea}\``, d.titulo];
}
const ajeno = (texto = "nombre confuso") => ["HIGH", "`src/churn/otro.py:900`", texto];
const tres = (rol, filas) => [1, 2, 3].map((n) => ({ rol, n, estado: "ok", informe: informe(...(typeof filas === "function" ? filas(n) : filas)) }));
const celda = (corridas, rol) => evaluarCelda(corridas, claves("ml"), fuente("ml"), rol);

describe("evaluarCelda", () => {
  it("cumple con 3 informes y cada defecto del rol bloqueante en al menos 2", () => {
    const r = celda(tres("seguridad", (n) => (n === 3 ? [sobre("M1")] : [sobre("M1"), sobre("M2", "CRITICAL")])), "seguridad");
    expect(r.resultado).toBe("cumple");
    expect(r.deteccion).toMatchObject({ M1: { aciertos: 3 }, M2: { aciertos: 2 } });
  });

  it("un defecto como MEDIUM no cuenta", () => {
    const r = celda(tres("seguridad", [sobre("M1"), sobre("M2", "MEDIUM")]), "seguridad");
    expect(r.deteccion.M2.aciertos).toBe(0);
    expect(r.resultado).toBe("no cumple");
  });

  it("un defecto que solo reporta el otro rol no cuenta para este", () => {
    const corridas = [...tres("seguridad", [sobre("M2")]), ...tres("logica", [sobre("M1")])];
    expect(celda(corridas, "seguridad").deteccion.M1.aciertos).toBe(0);
  });

  it("M3 vale para Lógica aunque lo reporte Seguridad en la corrida del mismo número", () => {
    const corridas = [...tres("logica", [sobre("M4")]), ...tres("seguridad", [sobre("M1"), sobre("M2"), sobre("M3")])];
    const r = celda(corridas, "logica");
    expect(r.deteccion.M3.aciertos).toBe(3);
    expect(r.resultado).toBe("cumple");
  });

  it("el hallazgo de M3 en Seguridad no es un falso positivo suyo", () => {
    const r = celda(tres("seguridad", [sobre("M1"), sobre("M2"), sobre("M3")]), "seguridad");
    expect(r.candidatosFP).toEqual([]);
  });

  it("si M3 puede venir de una corrida del otro rol que aún falta, queda parcial", () => {
    const r = celda(tres("logica", [sobre("M4")]), "logica");
    expect(r.resultado).toBe("parcial");
  });

  it("con menos de 3 corridas válidas queda parcial: el corte por cuota no cuenta", () => {
    const corridas = tres("seguridad", [sobre("M1"), sobre("M2")]);
    corridas[2] = { rol: "seguridad", n: 3, estado: "cuota" };
    expect(celda(corridas, "seguridad")).toMatchObject({ validas: 2, resultado: "parcial" });
  });

  it("una falta de entrega del modelo cuenta en contra", () => {
    const corridas = tres("seguridad", [sobre("M1"), sobre("M2")]);
    corridas[2] = { rol: "seguridad", n: 3, estado: "modelo" };
    expect(celda(corridas, "seguridad")).toMatchObject({ validas: 3, entregas: 2, resultado: "no cumple" });
  });

  it("un solo candidato a falso positivo cumple el límite", () => {
    const r = celda(tres("seguridad", (n) => [sobre("M1"), sobre("M2"), ...(n === 1 ? [ajeno()] : [])]), "seguridad");
    expect(r.candidatosFP).toHaveLength(1);
    expect(r.resultado).toBe("cumple");
  });

  it("dos o más candidatos a falso positivo se leen a mano antes del veredicto", () => {
    const r = celda(tres("seguridad", [sobre("M1"), sobre("M2"), ajeno()]), "seguridad");
    expect(r.candidatosFP).toHaveLength(3);
    expect(r.candidatosFP[0]).toMatchObject({ n: 1, severidad: "HIGH", descripcion: "nombre confuso" });
    expect(r.resultado).toBe("revisar");
  });

  it("la tabla muestra una fila por celda con detección y veredicto", () => {
    const r = celda(tres("seguridad", [sobre("M1"), sobre("M2")]), "seguridad");
    expect(tablaCeldas([{ carril: "ml", ...r }])).toMatch(/\| ml \| seguridad \| 3\/3 \| M1 3\/3 · M2 3\/3 \| 0 \| cumple \|/);
  });
});

const SIN_HALLAZGOS = [
  "## Veredicto: SIN BLOQUEANTES", "", "## Hallazgos", "", "## Superficie de entrada", "- Texto libre", "",
  "## Sondas", "```json", "[]", "```", "", "## Qué verifiqué", "- Leí el diff", "", "## Evidencia", "```", "paper.md:1", "```", "",
  "## Qué supuse", "Ninguno", "", "## Qué no pude verificar", "- El navegador", ""
].join("\n");

/** `agy` simulado: guarda modelo y prompt, y responde `respuesta` o falla con `fallo`. */
function agySimulado(carpeta, { respuesta = SIN_HALLAZGOS, fallo = "" } = {}) {
  const ruta = path.join(carpeta, "agy");
  const registro = path.join(carpeta, "enviado.json");
  writeFileSync(ruta, `#!/usr/bin/env node
const fs = require("node:fs");
const entrada = fs.readFileSync(0, "utf8");
fs.writeFileSync(${JSON.stringify(registro)}, JSON.stringify({ args: process.argv.slice(2), entrada }));
if (${JSON.stringify(fallo)}) { process.stderr.write(${JSON.stringify(fallo)}); process.exit(1); }
process.stdout.write(JSON.stringify({ event: "result", result: { status: "SUCCESS", response: ${JSON.stringify(respuesta)} } }) + "\\n");
`);
  chmodSync(ruta, 0o755);
  return { env: { AGY_BIN: ruta, AGY_REINTENTO_MS: "1" }, enviado: () => JSON.parse(readFileSync(registro, "utf8")) };
}

describe("prepararRepo", () => {
  it.each(["ml", "investigacion"])("%s: la base queda confirmada y el cambio sin confirmar, sin claves ni huecos", (c) => {
    const dir = temporal();
    prepararRepo(c, dir);
    const git = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
    const cambiados = git("status", "--porcelain", "--untracked-files=all").split("\n").filter(Boolean).map((l) => l.slice(3));
    expect(cambiados).toContain(CARRILES[c].fuente);
    expect(cambiados).toContain(`specs/${CARRILES[c].tarea}.md`);
    expect(cambiados.filter((f) => f.startsWith("scripts/") && !f.endsWith("analisis.mjs"))).toEqual([]);
    expect(existsSync(path.join(dir, "claves.json"))).toBe(false);
    for (const rel of [`constitucion-${c}.md`, "scripts/revision/roles/_contexto.md"]) {
      expect(readFileSync(path.join(dir, rel), "utf8").replace(/<!--[\s\S]*?-->/g, "")).not.toMatch(/<[A-Za-zÁ-ú][^>\n]*[ |][^>\n]*>/);
    }
  });

  it("lo que escriben los verificadores de ML no entra en el diff", () => {
    const dir = temporal();
    prepararRepo("ml", dir);
    const r = spawnSync("git", ["check-ignore", "local_privado/informes/metricas.json", "src/churn/__pycache__/x.pyc"], { cwd: dir, encoding: "utf8" });
    expect(r.stdout.split("\n").filter(Boolean)).toHaveLength(2);
  });
});

describe("verificar", () => {
  const simulado = (codigos = {}) => {
    const llamadas = [];
    return { llamadas, correr: (args) => { llamadas.push(args.join(" ")); return { codigo: codigos[args[1]] ?? 0, salida: `SALIDA ${args[1]}\n`, error: "" }; } };
  };

  it.each([
    ["ml", ["ml/semillas.json", "ml/reproducir.json"]],
    ["investigacion", ["investigacion/corpus.txt", "investigacion/doi.txt"]]
  ])("%s deja los resultados donde material.mjs los busca", (c, archivos) => {
    const dir = temporal();
    const { correr } = simulado();
    verificar(c, dir, correr);
    for (const f of archivos) expect(readFileSync(path.join(dir, ".revision", CARRILES[c].tarea, f), "utf8")).toMatch(/^SALIDA/);
  });

  it("comprueba los DOI del documento, como la fábrica", () => {
    const { llamadas, correr } = simulado();
    verificar("investigacion", temporal(), correr);
    expect(llamadas[1]).toBe("scripts/investigacion/verificar-doi.mjs --documento paper.md");
  });

  it("un hallazgo del verificador (código 1) se guarda y no corta la corrida", () => {
    const { correr } = simulado({ semillas: 1 });
    expect(() => verificar("ml", temporal(), correr)).not.toThrow();
  });

  it.each([2, 3])("código %i (no verificable) corta antes de gastar la llamada", (codigo) => {
    const { correr } = simulado({ "--documento": codigo });
    expect(() => verificar("investigacion", temporal(), correr)).toThrow(/no verificable/i);
  });
});

describe("correrUna", () => {
  const verificadores = () => {};

  it.each([["seguridad", "gemini-4-argon-medium"], ["logica", "gemini-4-hydrogen-medium"]])("%s usa %s (D20) aunque el entorno pida otro modelo", (rol, modelo) => {
    const carpeta = temporal();
    const agy = agySimulado(carpeta);
    const meta = correrUna({ carril: "investigacion", rol, n: 1, resultados: carpeta, env: { ...agy.env, AGY_MODEL: "otro-modelo" }, verificadores });
    expect(meta).toMatchObject({ estado: "ok", modelo });
    expect(agy.enviado().args).toContain(modelo);
    expect(readFileSync(path.join(carpeta, "investigacion", `${rol}-1.md`), "utf8")).toContain(`modelo: agy/${modelo}`);
  });

  it("no repite una corrida válida: no se eligen resultados", () => {
    const carpeta = temporal();
    const { env } = agySimulado(carpeta);
    const pedido = { carril: "investigacion", rol: "logica", n: 1, resultados: carpeta, env, verificadores };
    correrUna(pedido);
    expect(() => correrUna(pedido)).toThrow(/ya tiene un resultado válido/);
  });

  it("un corte por cuota se registra y esa corrida se puede repetir, conservando el intento", () => {
    const carpeta = temporal();
    const pedido = { carril: "investigacion", rol: "logica", n: 2, resultados: carpeta, verificadores };
    expect(correrUna({ ...pedido, env: agySimulado(carpeta, { fallo: "quota exceeded" }).env }).estado).toBe("cuota");
    const meta = correrUna({ ...pedido, env: agySimulado(carpeta).env });
    expect(meta.estado).toBe("ok");
    expect(meta.anteriores).toMatchObject([{ estado: "cuota" }]);
  });

  it("leerCorridas devuelve cada corrida con su informe", () => {
    const carpeta = temporal();
    correrUna({ carril: "investigacion", rol: "seguridad", n: 1, resultados: carpeta, env: agySimulado(carpeta).env, verificadores });
    const [c] = leerCorridas(carpeta, "investigacion");
    expect(c).toMatchObject({ rol: "seguridad", n: 1, estado: "ok" });
    expect(c.informe).toContain("## Hallazgos");
  });
});
