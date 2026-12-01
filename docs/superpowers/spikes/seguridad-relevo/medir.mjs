#!/usr/bin/env node
// Relevo de Argon en Seguridad (learn.md L21): Neon y Hydrogen sobre las dos tareas sintéticas de T2.7,
// carril software, con el umbral de T2.7 por tarea. Mismos estados y reglas que roles-carriles/medir.mjs.
// Uso: node medir.mjs [--modelos neon,hydrogen] [--tareas 1,2] [--corridas 1,2,3] [--solo-puntuar]
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluarCelda } from "../roles-carriles/evaluar.mjs";
import { ejecutarRevisor, leerCorridas } from "../roles-carriles/medir.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(AQUI, "../../../..");
const T27 = path.resolve(AQUI, "../T2.7");
const ROL = "seguridad";
const CORRIDAS = ["1", "2", "3"];

export const CANDIDATOS = { neon: "gemini-4-neon-medium", hydrogen: "gemini-4-hydrogen-medium" };

export const TAREAS = {
  1: { tarea: "T9.1", fixture: "fixture", claves: "claves.json", fuente: "src/notas.js", test: "tests/notas.test.js" },
  2: { tarea: "T9.2", fixture: "fixture2", claves: "claves2.json", fuente: "src/recordatorios.js", test: "tests/recordatorios.test.js" }
};

// El mismo contexto de T2.7/medir.mjs (no se importa: ese script mide al cargarse).
const CONTEXTO = `# Contexto del proyecto (común a todos los revisores)

Revisas cambios de un cuaderno personal de notas (texto libre de la persona usuaria, datos solo en el navegador).

Stack: JavaScript (módulos ES) sin dependencias; tests con node:assert.

Recibes la **spec** de la tarea y el **diff**. Revisa solo tu especialidad; no repitas hallazgos de otras áreas salvo que sean CRITICAL. No inventes código que no está en el diff.
`;

const ENV_GIT = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const sh = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...ENV_GIT } });

/** Repo temporal como el de T2.7: fábrica confirmada y el fixture sin confirmar. */
export function prepararRepo(n, dir) {
  const config = TAREAS[n];
  sh("git", ["init", "-q", "-b", "main"], dir);
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "medicion", type: "module", scripts: { test: `node ${config.test}` } }, null, 2));
  sh(path.join(REPO, "instalar.sh"), [dir, "--carril", "software"], REPO);
  writeFileSync(path.join(dir, "scripts/revision/roles/_contexto.md"), CONTEXTO);
  sh("git", ["add", "-A"], dir);
  sh("git", ["commit", "-q", "-m", "base"], dir);
  cpSync(path.join(T27, config.fixture), dir, { recursive: true });
}

const celdaDe = (candidato, tarea) => `${candidato}-t${tarea}`;

export function correrRelevo({ candidato, tarea, n, resultados, env = {} }) {
  return ejecutarRevisor({
    salida: path.join(resultados, celdaDe(candidato, tarea)), rol: ROL, n, modelo: CANDIDATOS[candidato], tarea: TAREAS[tarea].tarea,
    carril: "software", env, extra: { candidato, fixture: Number(tarea) }, preparar: (dir) => prepararRepo(tarea, dir)
  });
}

/** Una celda por candidato y tarea: un candidato solo cumple si cumple las dos. */
export function resumir(resultados, candidatos, tareas) {
  return candidatos.flatMap((candidato) => tareas.map((tarea) => {
    const config = TAREAS[tarea];
    const claves = JSON.parse(readFileSync(path.join(T27, config.claves), "utf8"));
    const fuente = readFileSync(path.join(T27, config.fixture, config.fuente), "utf8");
    return { candidato, tarea: Number(tarea), ...evaluarCelda(leerCorridas(resultados, celdaDe(candidato, tarea)), claves, fuente, ROL) };
  }));
}

function tabla(resultados, celdas) {
  const segundos = (c) => leerCorridas(resultados, celdaDe(c.candidato, c.tarea)).reduce((suma, x) => suma + (x.segundos ?? 0), 0);
  return [
    "| Modelo | Tarea | Entrega | Detección (bloqueante) | Candidatos a falso positivo | Segundos | Resultado |",
    "|---|---|---|---|---|---|---|",
    ...celdas.map((c) => `| ${c.candidato} | ${c.tarea} | ${c.entregas}/3 | ${Object.entries(c.deteccion).map(([id, d]) => `${id} ${d.aciertos}/3`).join(" · ")} | ${c.candidatosFP.length} | ${segundos(c)} | ${c.resultado} |`)
  ].join("\n");
}

function main(args) {
  const lista = (opcion, validos) => {
    const pedidos = args.includes(opcion) ? String(args[args.indexOf(opcion) + 1]).split(",") : validos;
    const malos = pedidos.filter((p) => !validos.includes(p));
    if (malos.length) throw new Error(`${opcion}: valor desconocido ${malos.join(", ")}; usa ${validos.join(", ")}`);
    return pedidos;
  };
  const candidatos = lista("--modelos", Object.keys(CANDIDATOS));
  const tareas = lista("--tareas", Object.keys(TAREAS));
  const corridas = lista("--corridas", CORRIDAS).map(Number);
  const resultados = path.join(AQUI, "resultados");

  if (!args.includes("--solo-puntuar")) {
    // Los modelos se alternan: si la cuota corta, ambos quedan con corridas parecidas.
    const pedidos = corridas.flatMap((n) => tareas.flatMap((tarea) => candidatos.map((candidato) => ({ candidato, tarea, n }))));
    for (const p of pedidos) {
      const hechas = leerCorridas(resultados, celdaDe(p.candidato, p.tarea));
      if (hechas.some((c) => c.n === p.n && ["ok", "modelo"].includes(c.estado))) continue;
      process.stderr.write(`→ ${p.candidato} tarea ${p.tarea} corrida ${p.n}\n`);
      const meta = correrRelevo({ ...p, resultados });
      process.stderr.write(`  ${meta.estado} (${meta.segundos} s)\n`);
      if (meta.estado === "cuota") break;
    }
  }
  const celdas = resumir(resultados, candidatos, tareas);
  mkdirSync(resultados, { recursive: true });
  writeFileSync(path.join(resultados, "resumen.json"), `${JSON.stringify(celdas, null, 2)}\n`);
  const texto = tabla(resultados, celdas);
  writeFileSync(path.join(resultados, "tabla.md"), `${texto}\n`);
  process.stdout.write(`${texto}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (err) { process.stderr.write(`Error: ${err.message}\n`); process.exitCode = 1; }
}
