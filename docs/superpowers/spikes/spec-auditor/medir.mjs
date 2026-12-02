#!/usr/bin/env node
// Auditor de spec (learn.md L22, plan.md): Hydrogen y Neon sobre una spec con 4 defectos sembrados (A) y una spec
// limpia de control (B), carril software. Mismos estados y reglas de reposición que seguridad-relevo/medir.mjs.
// Uso: node medir.mjs [--modelos neon,hydrogen] [--specs A,B] [--corridas 1,2,3] [--solo-puntuar]
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ejecutarRevisor, leerCorridas } from "../roles-carriles/medir.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(AQUI, "../../../..");
const ROL = "spec";
const TAREA = "T9.3";
const CORRIDAS = ["1", "2", "3"];
const TOTAL = 6;
const MINIMO_ACIERTOS = 2;
const MAXIMO_FP = 1;
const VALIDAS = ["ok", "modelo"];
const BLOQUEANTE = /^(CRITICAL|HIGH)$/;

export const CANDIDATOS = { neon: "gemini-4-neon-medium", hydrogen: "gemini-4-hydrogen-medium" };
/** A: defectos sembrados. B: control limpio. */
export const SPECS = { A: { fixture: "fixtures/A" }, B: { fixture: "fixtures/B" } };

const CONTEXTO = `# Contexto del proyecto (común a todos los revisores)

Revisas cambios de un cuaderno personal de notas (texto libre de la persona usuaria, datos solo en el navegador).

Stack: JavaScript (módulos ES) sin dependencias; tests con node:assert.

Recibes la **spec** de la tarea y el **diff**. Revisa solo tu especialidad; no repitas hallazgos de otras áreas salvo que sean CRITICAL. No inventes código que no está en el diff.
`;

const ENV_GIT = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const sh = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...ENV_GIT } });
const celdaDe = (candidato, spec) => `${candidato}-${spec}`;

/** Repo temporal: fábrica confirmada, con la fila del backlog; la spec de la tarea queda sin confirmar. */
export function prepararRepo(id, dir) {
  sh("git", ["init", "-q", "-b", "main"], dir);
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "medicion", type: "module" }, null, 2));
  sh(path.join(REPO, "instalar.sh"), [dir, "--carril", "software"], REPO);
  writeFileSync(path.join(dir, "scripts/revision/roles/_contexto.md"), CONTEXTO);
  cpSync(path.join(AQUI, "fixtures/planner.md"), path.join(dir, "planner.md"));
  sh("git", ["add", "-A"], dir);
  sh("git", ["commit", "-q", "-m", "base"], dir);
  cpSync(path.join(AQUI, SPECS[id].fixture, "specs"), path.join(dir, "specs"), { recursive: true });
}

export function correrSpec({ candidato, spec, n, resultados, env = {} }) {
  return ejecutarRevisor({
    salida: path.join(resultados, celdaDe(candidato, spec)), rol: ROL, n, modelo: CANDIDATOS[candidato], tarea: TAREA,
    carril: "software", env, extra: { candidato, spec }, preparar: (dir) => prepararRepo(spec, dir)
  });
}

const limpiar = (c) => c.trim().replace(/\*\*|`/g, "").trim();

/** Filas de la tabla «Hallazgos» del informe del modelo (no la de chequeos deterministas que la antecede). */
export function hallazgosDeInforme(informe) {
  const desde = informe.search(/^##\s*Veredicto/m);
  const cuerpo = desde < 0 ? "" : informe.slice(desde);
  const tabla = cuerpo.match(/^##\s*Hallazgos\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/m)?.[1] ?? "";
  return tabla.split("\n").filter((l) => l.trim().startsWith("|")).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map(limpiar))
    .filter((c) => c.length >= 4 && c[0] !== "#" && !/^-+$/.test(c[0]) && c[0] !== "—")
    .map((c) => ({ severidad: c[1].toUpperCase(), seccion: c[2], texto: c[3] }));
}

/**
 * Criterio de plan.md para un modelo: entrega 6/6, cada defecto como CRITICAL/HIGH en ≥ 2/3 corridas de A,
 * ≤ 1 bloqueante en las 3 de B (con más, `revisar`: se leen a mano). Determinista y sin modelo.
 * @param {{ spec: string, n: number, estado: string, informe?: string }[]} corridas las 6 del modelo
 * @param {{ defectos: { id: string, palabras: string }[] }} claves
 */
export function evaluarModelo(corridas, claves) {
  const validas = corridas.filter((c) => VALIDAS.includes(c.estado)).length;
  const entregas = corridas.filter((c) => c.estado === "ok");
  const filasDe = (c) => hallazgosDeInforme(c.informe).filter((f) => BLOQUEANTE.test(f.severidad));
  const deA = entregas.filter((c) => c.spec === "A");

  const deteccion = Object.fromEntries(claves.defectos.map((d) => {
    const re = new RegExp(d.palabras, "i");
    return [d.id, { aciertos: deA.filter((c) => filasDe(c).some((f) => re.test(`${f.seccion} ${f.texto}`))).length }];
  }));
  const candidatosFP = entregas.filter((c) => c.spec === "B").flatMap((c) => filasDe(c).map((f) => ({ n: c.n, severidad: f.severidad, ubicacion: f.seccion, descripcion: f.texto })));

  let resultado = "cumple";
  if (validas < TOTAL) resultado = "parcial";
  else if (entregas.length < TOTAL || Object.values(deteccion).some((d) => d.aciertos < MINIMO_ACIERTOS)) resultado = "no cumple";
  else if (candidatosFP.length > MAXIMO_FP) resultado = "revisar";
  return { validas, entregas: entregas.length, deteccion, candidatosFP, resultado };
}

export function resumir(resultados, candidatos) {
  const claves = JSON.parse(readFileSync(path.join(AQUI, "claves.json"), "utf8"));
  return candidatos.map((candidato) => ({
    candidato,
    ...evaluarModelo(Object.keys(SPECS).flatMap((spec) => leerCorridas(resultados, celdaDe(candidato, spec))), claves)
  }));
}

function tabla(resultados, celdas) {
  const segundos = (c) => Object.keys(SPECS).flatMap((s) => leerCorridas(resultados, celdaDe(c.candidato, s))).reduce((suma, x) => suma + (x.segundos ?? 0), 0);
  return [
    "| Modelo | Entrega | Detección en A (bloqueante) | Bloqueantes en B | Segundos | Resultado |",
    "|---|---|---|---|---|---|",
    ...celdas.map((c) => `| ${c.candidato} | ${c.entregas}/${TOTAL} | ${Object.entries(c.deteccion).map(([id, d]) => `${id} ${d.aciertos}/3`).join(" · ")} | ${c.candidatosFP.length} | ${segundos(c)} | ${c.resultado} |`)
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
  const specs = lista("--specs", Object.keys(SPECS));
  const corridas = lista("--corridas", CORRIDAS).map(Number);
  const resultados = path.join(AQUI, "resultados");

  if (!args.includes("--solo-puntuar")) {
    // Los modelos se alternan: si la cuota corta, ambos quedan con corridas parecidas.
    const pedidos = corridas.flatMap((n) => specs.flatMap((spec) => candidatos.map((candidato) => ({ candidato, spec, n }))));
    for (const p of pedidos) {
      const hechas = leerCorridas(resultados, celdaDe(p.candidato, p.spec));
      if (hechas.some((c) => c.n === p.n && VALIDAS.includes(c.estado))) continue;
      process.stderr.write(`→ ${p.candidato} spec ${p.spec} corrida ${p.n}\n`);
      const meta = correrSpec({ ...p, resultados });
      process.stderr.write(`  ${meta.estado} (${meta.segundos} s)\n`);
      if (meta.estado === "cuota") break;
    }
  }
  const celdas = resumir(resultados, candidatos);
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
