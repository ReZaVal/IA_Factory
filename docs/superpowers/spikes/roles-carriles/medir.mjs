#!/usr/bin/env node
// Medición de los revisores de ML e investigación (plan.md). Cada corrida monta un repo temporal con la
// fábrica instalada, confirma <carril>/base, deja <carril>/fixture sin confirmar, corre los verificadores
// sin modelo como la fábrica y llama a un revisor con gemini.mjs.
// Uso: node medir.mjs [--carril ml,investigacion] [--roles seguridad,logica] [--corridas 1,2,3] [--solo-puntuar]
// Una corrida con informe (o que el modelo no supo entregar) no se repite; un corte por cuota u otro fallo sí.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { clasificarFallo, evaluarCelda, tablaCeldas } from "./evaluar.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(AQUI, "../../../..");
const ROLES = ["seguridad", "logica"];
/** D20. Se fija por variable de entorno para que ni el entorno ni .env.local lo cambien. */
const MODELOS = { seguridad: "gemini-4-neon-medium", logica: "gemini-4-hydrogen-medium" };
const VALIDAS = ["ok", "modelo"];
const LIMITE_MS = 1_500_000;

const contexto = (producto, stack) => `# Contexto del proyecto (común a todos los revisores)

Revisas cambios de ${producto}.

Stack: ${stack}.

Recibes la **spec** de la tarea y el **diff**. Revisa solo tu especialidad; no repitas hallazgos de otras áreas salvo que sean CRITICAL. No inventes código que no está en el diff.
`;

export const CARRILES = {
  ml: {
    tarea: "T9.3",
    fuente: "src/churn/entrenar.py",
    contexto: contexto("un modelo de abandono de clientes entrenado con datos sintéticos", "Python con scikit-learn y pandas, código en src/churn/, tests con pytest"),
    huecos: { "<comando de tests>": "python3 -m pytest" },
    // Mismos pasos que verificacionesMl de fabrica.mjs, con FABRICA_REPRODUCIR y su archivo de métricas.
    verificadores: [
      { archivo: "ml/semillas.json", args: ["scripts/ml/verificar.mjs", "semillas"] },
      { archivo: "ml/reproducir.json", args: ["scripts/ml/verificar.mjs", "reproducir", "--archivo", "local_privado/informes/metricas.json", "--", "sh", "-c", "PYTHONPATH=src python3 -m churn.entrenar"] }
    ]
  },
  investigacion: {
    tarea: "T9.4",
    fuente: "paper.md",
    contexto: contexto("un documento de investigación descriptivo sobre datos sintéticos", "Markdown, un script de análisis en Node sin dependencias, corpus de fuentes en research/corpus/, tests con node --test"),
    huecos: { "<APA 7 | IEEE>": "APA 7", "<comando de tests>": "node --test" },
    // Mismos pasos que verificacionesInvestigacion, con FABRICA_DOCUMENTOS=paper.md.
    verificadores: [
      { archivo: "investigacion/corpus.txt", args: ["scripts/investigacion/corpus.mjs", "validar"] },
      { archivo: "investigacion/doi.txt", args: ["scripts/investigacion/verificar-doi.mjs", "--documento", "paper.md"] }
    ]
  }
};

const ENV_GIT = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const sh = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...ENV_GIT } });

/** Fábrica instalada + base confirmadas; el fixture queda sin confirmar, como lo dejaría el constructor. */
export function prepararRepo(carril, dir) {
  const config = CARRILES[carril];
  sh("git", ["init", "-q", "-b", "main"], dir);
  sh(path.join(REPO, "instalar.sh"), [dir, "--carril", carril, ...(carril === "investigacion" ? ["--c14", "Fixture de medición: sin regla propia."] : [])], REPO);
  cpSync(path.join(AQUI, carril, "base"), dir, { recursive: true });
  writeFileSync(path.join(dir, "scripts/revision/roles/_contexto.md"), config.contexto);
  const constitucion = path.join(dir, `constitucion-${carril}.md`);
  const rellena = Object.entries(config.huecos).reduce((texto, [hueco, valor]) => texto.replaceAll(hueco, valor), readFileSync(constitucion, "utf8"));
  writeFileSync(constitucion, rellena);
  appendFileSync(path.join(dir, ".gitignore"), "local_privado/\n__pycache__/\n.pytest_cache/\n");
  sh("git", ["add", "-A"], dir);
  sh("git", ["commit", "-q", "-m", "base"], dir);
  cpSync(path.join(AQUI, carril, "fixture"), dir, { recursive: true });
}

const correrNode = (args, cwd) => {
  const r = spawnSync(process.execPath, args, { cwd, encoding: "utf8", timeout: LIMITE_MS });
  return { codigo: r.status ?? 2, salida: r.stdout ?? "", error: r.stderr ?? "" };
};

/**
 * Deja en .revision/<tarea>/ lo que material.mjs envía al revisor. Código 1 es un hallazgo y se guarda;
 * 2 o 3 (no se pudo verificar) cortan antes de gastar la llamada al modelo.
 */
export function verificar(carril, dir, correr = correrNode) {
  const { tarea, verificadores } = CARRILES[carril];
  for (const { archivo, args } of verificadores) {
    const r = correr(args, dir);
    if (r.codigo > 1) throw new Error(`${args[0]}: no verificable (código ${r.codigo}): ${r.error.trim().slice(0, 400)}`);
    const destino = path.join(dir, ".revision", tarea, archivo);
    mkdirSync(path.dirname(destino), { recursive: true });
    writeFileSync(destino, archivo.endsWith(".json") ? r.salida : r.salida + r.error);
  }
}

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, "utf8"));

/**
 * Una llamada a un revisor en un repo temporal. Deja <salida>/<rol>-<n>.json y, si hubo informe, su .md.
 * `preparar(dir)` monta el repo; `extra` se guarda en el .json. La comparte spikes/seguridad-relevo.
 */
export function ejecutarRevisor({ salida, rol, n, modelo, tarea, carril, preparar, env = {}, extra = {} }) {
  const rutaMeta = path.join(salida, `${rol}-${n}.json`);
  const previo = existsSync(rutaMeta) ? leerJson(rutaMeta) : null;
  if (previo && VALIDAS.includes(previo.estado)) throw new Error(`${path.basename(salida)}/${rol} corrida ${n} ya tiene un resultado válido (${previo.estado})`);

  const dir = mkdtempSync(path.join(tmpdir(), "medir-revisor-"));
  try {
    preparar(dir);
    const t0 = Date.now();
    const r = spawnSync(process.execPath, ["scripts/revision/gemini.mjs", rol, "--tarea", tarea, "--carril", carril], {
      cwd: dir, encoding: "utf8", timeout: LIMITE_MS,
      env: { ...process.env, ...env, GEMINI_MOTOR: "agy", [`AGY_MODEL_${rol.toUpperCase()}`]: modelo }
    });
    const error = r.status === 0 ? null : (r.stderr || String(r.error ?? "sin detalle")).trim();
    const anteriores = previo ? [...(previo.anteriores ?? []), { estado: previo.estado, error: previo.error }] : [];
    const meta = {
      ...extra, rol, n, modelo, estado: error === null ? "ok" : clasificarFallo(error), segundos: Math.round((Date.now() - t0) / 1000),
      ...(error === null ? {} : { error: error.slice(0, 1500) }), ...(anteriores.length ? { anteriores } : {})
    };
    mkdirSync(salida, { recursive: true });
    if (error === null) cpSync(path.join(dir, ".revision", tarea, `${rol}.md`), path.join(salida, `${rol}-${n}.md`));
    const verificado = path.join(dir, ".revision", tarea, carril);
    if (existsSync(verificado)) cpSync(verificado, path.join(salida, `${rol}-${n}.verificadores`), { recursive: true });
    writeFileSync(rutaMeta, `${JSON.stringify(meta, null, 2)}\n`);
    return meta;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Una corrida de la medición de carriles, con el modelo de D20. */
export function correrUna({ carril, rol, n, resultados, env = {}, verificadores = verificar }) {
  return ejecutarRevisor({
    salida: path.join(resultados, carril), rol, n, modelo: MODELOS[rol], tarea: CARRILES[carril].tarea, carril, env, extra: { carril },
    preparar: (dir) => { prepararRepo(carril, dir); verificadores(carril, dir); }
  });
}

/** Corridas guardadas de un carril, con su informe cuando lo hay. */
export function leerCorridas(resultados, carril) {
  const base = path.join(resultados, carril);
  if (!existsSync(base)) return [];
  return readdirSync(base).filter((f) => f.endsWith(".json")).sort().map((f) => {
    const meta = leerJson(path.join(base, f));
    return meta.estado === "ok" ? { ...meta, informe: readFileSync(path.join(base, f.replace(/\.json$/, ".md")), "utf8") } : meta;
  });
}

function puntuar(resultados, carriles) {
  const celdas = carriles.flatMap((carril) => {
    const claves = leerJson(path.join(AQUI, carril, "claves.json"));
    const fuente = readFileSync(path.join(AQUI, carril, "fixture", CARRILES[carril].fuente), "utf8");
    const corridas = leerCorridas(resultados, carril);
    return ROLES.map((rol) => ({ carril, ...evaluarCelda(corridas, claves, fuente, rol) }));
  });
  mkdirSync(resultados, { recursive: true });
  writeFileSync(path.join(resultados, "resumen.json"), `${JSON.stringify(celdas, null, 2)}\n`);
  const tabla = tablaCeldas(celdas);
  writeFileSync(path.join(resultados, "tabla.md"), `${tabla}\n`);
  process.stdout.write(`${tabla}\n`);
}

function main(args) {
  const lista = (opcion, defecto, validos) => {
    const pedidos = args.includes(opcion) ? String(args[args.indexOf(opcion) + 1]).split(",") : defecto;
    const malos = pedidos.filter((p) => !validos.includes(p));
    if (malos.length) throw new Error(`${opcion}: valor desconocido ${malos.join(", ")}; usa ${validos.join(", ")}`);
    return pedidos;
  };
  const carriles = lista("--carril", Object.keys(CARRILES), Object.keys(CARRILES));
  const roles = lista("--roles", ROLES, ROLES);
  const corridas = lista("--corridas", ["1", "2", "3"], ["1", "2", "3"]).map(Number);
  const resultados = path.join(AQUI, "resultados");

  if (!args.includes("--solo-puntuar")) {
    const pedidos = corridas.flatMap((n) => carriles.flatMap((carril) => roles.map((rol) => ({ carril, rol, n }))));
    for (const p of pedidos) {
      const ruta = path.join(resultados, p.carril, `${p.rol}-${p.n}.json`);
      if (existsSync(ruta) && VALIDAS.includes(leerJson(ruta).estado)) continue;
      process.stderr.write(`→ ${p.carril}/${p.rol} corrida ${p.n}\n`);
      const meta = correrUna({ ...p, resultados });
      process.stderr.write(`  ${meta.estado} (${meta.segundos} s)\n`);
      // Sin cuota las demás fallarían igual: se para aquí y se reprograma.
      if (meta.estado === "cuota") break;
    }
  }
  puntuar(resultados, carriles);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (err) { process.stderr.write(`Error: ${err.message}\n`); process.exitCode = 1; }
}
