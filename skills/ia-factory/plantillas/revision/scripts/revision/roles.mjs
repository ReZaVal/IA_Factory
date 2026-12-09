#!/usr/bin/env node
// Modelo de cada rol (IA Factory, memoria D27/D28, tarea T1.16): ver qué modelos hay y asignarlos.
// Roles: los agentes de Claude instalados en .claude/agents/ y los revisores Gemini de gemini.mjs.
// Las asignaciones van a .env.local (no versionado); sin ellas manda el modelo por defecto de cada rol.
// Uso: node scripts/revision/roles.mjs listar
//      node scripts/revision/roles.mjs asignar <rol> <modelo>
//      node scripts/revision/roles.mjs            (en una terminal: pregunta rol y modelo)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROLES, loadConfig, parseDotenv, listModels } from "./gemini.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ALIAS_CLAUDE = ["opus", "sonnet", "haiku", "fable"];
const ID_CLAUDE = /^claude-[a-z0-9][a-z0-9.-]*$/;

/** Variable de `.env.local` que manda en el rol. @param {string} rol @param {"agy" | "claude"} motor */
export const claveDe = (rol, motor) => `${motor === "claude" ? "FABRICA_MODEL" : "AGY_MODEL"}_${rol.toUpperCase().replace(/-/g, "_")}`;

/**
 * Agentes de Claude instalados: `name` y `model` del frontmatter de cada .md.
 * @param {string} raiz
 * @returns {{ rol: string, modelo: string }[]}
 */
export function agentesClaude(raiz) {
  const dir = path.join(raiz, ".claude/agents");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const cabecera = readFileSync(path.join(dir, f), "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
      const campo = (k) => cabecera.match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1].trim() ?? "";
      return { rol: campo("name") || f.replace(/\.md$/, ""), modelo: campo("model") };
    });
}

/**
 * Todos los roles con su modelo actual y de dónde sale (entorno > .env.local > defecto).
 * @param {{ raiz: string, env: Record<string, string | undefined>, dotenv: string }} p
 */
export function asignaciones({ raiz, env, dotenv }) {
  const archivo = parseDotenv(dotenv);
  const origenDe = (...claves) => {
    const clave = claves.find((k) => env[k] || archivo[k]);
    return !clave ? "defecto" : env[clave] ? "entorno" : ".env.local";
  };
  const motor = loadConfig(env, dotenv).motor;
  const gemini = ROLES.map((rol) => {
    const claves = motor === "agy" ? [claveDe(rol, "agy"), "AGY_MODEL"] : ["GEMINI_MODEL"];
    return { rol, motor: "agy", modelo: loadConfig(env, dotenv, rol).model, origen: origenDe(...claves) };
  });
  const claude = agentesClaude(raiz).map(({ rol, modelo }) => {
    const clave = claveDe(rol, "claude");
    return { rol, motor: "claude", modelo: env[clave] || archivo[clave] || modelo || "(el de la sesión)", origen: origenDe(clave) };
  });
  return [...claude, ...gemini];
}

/**
 * ¿Sirve este modelo para el motor? Gemini: debe estar en lo que ofrece `agy`.
 * Claude no tiene lista que consultar sin clave: alias o id `claude-*`.
 * @param {"agy" | "claude"} motor @param {string} modelo @param {string[]} [ofrecidos]
 */
export function validarModelo(motor, modelo, ofrecidos = []) {
  if (motor === "agy") return ofrecidos.includes(modelo);
  return ALIAS_CLAUDE.includes(modelo) || ID_CLAUDE.test(modelo);
}

/** Texto de .env.local con la clave puesta; no toca el resto ni muta la entrada. */
export function conAsignacion(dotenv, clave, valor) {
  const linea = `${clave}=${valor}`;
  const lineas = dotenv === "" ? [] : dotenv.replace(/\n$/, "").split("\n");
  const i = lineas.findIndex((l) => l.startsWith(`${clave}=`));
  return `${(i < 0 ? [...lineas, linea] : lineas.map((l, n) => (n === i ? linea : l))).join("\n")}\n`;
}

const leerDotenv = () => (existsSync(path.join(ROOT, ".env.local")) ? readFileSync(path.join(ROOT, ".env.local"), "utf8") : "");

const tabla = (filas) => {
  const ancho = (k) => Math.max(k.length, ...filas.map((f) => f[k].length));
  const w = { rol: ancho("rol"), motor: ancho("motor"), modelo: ancho("modelo") };
  return [
    `${"ROL".padEnd(w.rol)}  ${"MOTOR".padEnd(w.motor)}  ${"MODELO".padEnd(w.modelo)}  ORIGEN`,
    ...filas.map((f) => `${f.rol.padEnd(w.rol)}  ${f.motor.padEnd(w.motor)}  ${f.modelo.padEnd(w.modelo)}  ${f.origen}`)
  ].join("\n");
};

/** Modelos que ofrece agy (primera columna); vacío con aviso si agy no responde. */
async function ofrecidosPorAgy(cfg) {
  const lineas = await listModels(cfg);
  return lineas.map((l) => l.split("\t")[0].trim()).filter(Boolean);
}

async function listar() {
  const dotenv = leerDotenv();
  const filas = asignaciones({ raiz: ROOT, env: process.env, dotenv });
  const cfg = loadConfig(process.env, dotenv);
  process.stdout.write(`${tabla(filas)}\n\n`);
  try {
    process.stdout.write(`Modelos de agy (revisores Gemini):\n${(await ofrecidosPorAgy(cfg)).map((m) => `  ${m}`).join("\n")}\n`);
  } catch (e) {
    process.stdout.write(`Modelos de agy: no se pudo consultar (${e.message}).\n`);
  }
  process.stdout.write(`Modelos de Claude (agentes): ${ALIAS_CLAUDE.join(", ")} o un id claude-* completo.\n`);
}

async function asignar(rol, modelo) {
  const dotenv = leerDotenv();
  const fila = asignaciones({ raiz: ROOT, env: process.env, dotenv }).find((f) => f.rol === rol);
  if (!fila) throw new Error(`rol "${rol}" no existe aquí; roles: ${asignaciones({ raiz: ROOT, env: process.env, dotenv }).map((f) => f.rol).join(", ")}`);
  if (!modelo) throw new Error("falta el modelo: asignar <rol> <modelo>");
  const cfg = loadConfig(process.env, dotenv);
  if (fila.motor === "agy" && cfg.motor !== "agy") throw new Error("con GEMINI_MOTOR=api el modelo de los revisores Gemini es GEMINI_MODEL (revision.md ## 6)");
  const ofrecidos = fila.motor === "agy" ? await ofrecidosPorAgy(cfg) : [];
  if (!validarModelo(fila.motor, modelo, ofrecidos)) {
    throw new Error(fila.motor === "agy"
      ? `agy no ofrece "${modelo}"; disponibles: ${ofrecidos.join(", ")}`
      : `"${modelo}" no parece un modelo de Claude; usa ${ALIAS_CLAUDE.join(", ")} o un id claude-* completo`);
  }
  const clave = claveDe(rol, fila.motor);
  writeFileSync(path.join(ROOT, ".env.local"), conAsignacion(dotenv, clave, modelo));
  process.stdout.write(`${clave}=${modelo} guardado en .env.local\n`);
}

async function interactivo() {
  await listar();
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const resp = (await rl.question("\nrol modelo (Enter para salir): ")).trim();
      if (!resp) return;
      const [rol, modelo] = resp.split(/\s+/);
      await asignar(rol, modelo).catch((e) => process.stdout.write(`Error: ${e.message}\n`));
    }
  } finally {
    rl.close();
  }
}

async function main() {
  const [accion, rol, modelo] = process.argv.slice(2);
  if (accion === "listar") return listar();
  if (accion === "asignar") return asignar(rol, modelo);
  if (!accion && process.stdin.isTTY) return interactivo();
  throw new Error("uso: roles.mjs listar | asignar <rol> <modelo>");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  });
}
