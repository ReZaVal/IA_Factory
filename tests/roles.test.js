// T1.16 (D27, D28): ver y asignar el modelo de cada rol.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, chmodSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  agentesClaude, asignaciones, claveDe, validarModelo, conAsignacion
} from "../skills/ia-factory/plantillas/revision/scripts/revision/roles.mjs";
import { configFabrica, argsClaude } from "../skills/ia-factory/plantillas/revision/scripts/fabrica/fabrica.mjs";

const SCRIPT = path.resolve("skills/ia-factory/plantillas/revision/scripts/revision/roles.mjs");
let raiz;
const agente = (nombre, modelo) =>
  writeFileSync(path.join(raiz, ".claude/agents", `${nombre}.md`), `---\nname: ${nombre}\ndescription: x\n${modelo ? `model: ${modelo}\n` : ""}---\ncuerpo\n`);

beforeEach(() => {
  raiz = mkdtempSync(path.join(tmpdir(), "roles-"));
  mkdirSync(path.join(raiz, ".claude/agents"), { recursive: true });
});
afterEach(() => rmSync(raiz, { recursive: true, force: true }));

describe("claveDe", () => {
  it("revisores Gemini → AGY_MODEL_<ROL>; agentes de Claude → FABRICA_MODEL_<ROL>", () => {
    expect(claveDe("logica", "agy")).toBe("AGY_MODEL_LOGICA");
    expect(claveDe("revisor-ui", "claude")).toBe("FABRICA_MODEL_REVISOR_UI");
  });
});

describe("agentesClaude: roles según lo instalado", () => {
  it("lee name y model del frontmatter, solo de los .md instalados", () => {
    agente("constructor", "claude-sonnet-5-5");
    agente("planificador", "claude-opus-5-5");
    expect(agentesClaude(raiz)).toEqual([
      { rol: "constructor", modelo: "claude-sonnet-5-5" },
      { rol: "planificador", modelo: "claude-opus-5-5" }
    ]);
  });
  it("sin carpeta de agentes, lista vacía; sin model:, modelo vacío", () => {
    rmSync(path.join(raiz, ".claude"), { recursive: true });
    expect(agentesClaude(raiz)).toEqual([]);
    mkdirSync(path.join(raiz, ".claude/agents"), { recursive: true });
    agente("probador", "");
    expect(agentesClaude(raiz)).toEqual([{ rol: "probador", modelo: "" }]);
  });
});

describe("asignaciones: modelo actual y de dónde sale", () => {
  it("defecto, .env.local y entorno, con el orden de precedencia de cada motor", () => {
    agente("constructor", "claude-sonnet-5-5");
    agente("aprobador", "claude-opus-5-5");
    const filas = asignaciones({
      raiz,
      env: { AGY_MODEL_SPEC: "gemini-4-hydrogen-medium" },
      dotenv: "AGY_MODEL_LOGICA=otro\nFABRICA_MODEL_APROBADOR=haiku\n"
    });
    const por = Object.fromEntries(filas.map((f) => [f.rol, f]));
    expect(por.seguridad).toMatchObject({ motor: "agy", modelo: "gemini-4-neon-medium", origen: "defecto" });
    expect(por.logica).toMatchObject({ modelo: "otro", origen: ".env.local" });
    expect(por.spec).toMatchObject({ modelo: "gemini-4-hydrogen-medium", origen: "entorno" });
    expect(por.constructor).toMatchObject({ motor: "claude", modelo: "claude-sonnet-5-5", origen: "defecto" });
    expect(por.aprobador).toMatchObject({ modelo: "haiku", origen: ".env.local" });
  });
});

describe("validarModelo", () => {
  const lista = ["gemini-4-neon-medium", "gemini-4-hydrogen-medium"];
  it("Gemini: debe estar en la lista de agy", () => {
    expect(validarModelo("agy", "gemini-4-neon-medium", lista)).toBe(true);
    expect(validarModelo("agy", "inventado", lista)).toBe(false);
  });
  it("Claude: alias conocido o id claude-*; no hay lista que consultar", () => {
    for (const m of ["opus", "sonnet", "haiku", "claude-sonnet-5-5"]) expect(validarModelo("claude", m)).toBe(true);
    for (const m of ["gpt-5", "", "claude sonnet", "--model"]) expect(validarModelo("claude", m)).toBe(false);
  });
});

describe("conAsignacion: edita .env.local sin tocar lo demás", () => {
  it("agrega la clave si falta y la reemplaza si existe, sin duplicar", () => {
    const base = "# mío\nGEMINI_MOTOR=agy\n";
    const uno = conAsignacion(base, "AGY_MODEL_LOGICA", "a");
    expect(uno).toBe("# mío\nGEMINI_MOTOR=agy\nAGY_MODEL_LOGICA=a\n");
    const dos = conAsignacion(uno, "AGY_MODEL_LOGICA", "b");
    expect(dos).toBe("# mío\nGEMINI_MOTOR=agy\nAGY_MODEL_LOGICA=b\n");
    expect(base).toBe("# mío\nGEMINI_MOTOR=agy\n");
    expect(conAsignacion("", "X", "1")).toBe("X=1\n");
  });
});

describe("la fábrica pasa --model al agente asignado", () => {
  it("configFabrica lee FABRICA_MODEL_<ROL> del entorno o de .env.local", () => {
    const cfg = configFabrica({ FABRICA_MODEL_CONSTRUCTOR: "opus" }, "FABRICA_MODEL_REVISOR_UI=haiku\n");
    expect(cfg.modelos).toEqual({ constructor: "opus", "revisor-ui": "haiku" });
    expect(configFabrica({}, "").modelos).toEqual({});
  });
  it("argsClaude agrega --model solo si el rol tiene asignación", () => {
    const base = { tests: "npm test", permitidos: [] };
    expect(argsClaude("constructor", base)).not.toContain("--model");
    const a = argsClaude("constructor", { ...base, modelos: { constructor: "opus" } });
    expect(a.slice(a.indexOf("--model"), a.indexOf("--model") + 2)).toEqual(["--model", "opus"]);
    expect(argsClaude("probador", { ...base, modelos: { constructor: "opus" } })).not.toContain("--model");
  });
});

describe("CLI", () => {
  const agy = () => {
    const ruta = path.join(raiz, "agy-falso");
    writeFileSync(ruta, '#!/bin/sh\nprintf "gemini-4-neon-medium\\tNeon\\ngemini-4-hydrogen-medium\\tHydrogen\\n"\n');
    chmodSync(ruta, 0o755);
    return ruta;
  };
  const correr = (args, env = {}) => {
    try {
      return { codigo: 0, salida: execFileSync("node", [SCRIPT, ...args], { cwd: raiz, env: { PATH: process.env.PATH, AGY_BIN: agy(), ...env }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
    } catch (e) { return { codigo: e.status, salida: String(e.stdout), error: String(e.stderr) }; }
  };
  // roles.mjs resuelve la raíz como ../.. del script: se instala una copia en el proyecto temporal.
  beforeEach(() => {
    const dir = path.join(raiz, "scripts/revision");
    mkdirSync(dir, { recursive: true });
    const origen = path.dirname(SCRIPT);
    execFileSync("cp", ["-r", `${origen}/.`, dir]);
    mkdirSync(path.join(raiz, "scripts/fabrica"), { recursive: true });
    execFileSync("cp", ["-r", `${path.resolve("skills/ia-factory/plantillas/revision/scripts/fabrica")}/.`, path.join(raiz, "scripts/fabrica")]);
    agente("constructor", "claude-sonnet-5-5");
  });
  const cli = (args, env) => {
    try {
      return { codigo: 0, salida: execFileSync("node", [path.join(raiz, "scripts/revision/roles.mjs"), ...args], { cwd: raiz, env: { PATH: process.env.PATH, AGY_BIN: agy(), ...env }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
    } catch (e) { return { codigo: e.status, salida: String(e.stdout), error: String(e.stderr) }; }
  };

  it("listar muestra roles, modelo, motor y origen, y los modelos de agy", () => {
    const r = cli(["listar"]);
    expect(r.codigo).toBe(0);
    expect(r.salida).toMatch(/seguridad\s+agy\s+gemini-4-neon-medium\s+defecto/);
    expect(r.salida).toMatch(/constructor\s+claude\s+claude-sonnet-5-5\s+defecto/);
    expect(r.salida).toMatch(/gemini-4-hydrogen-medium/);
  });
  it("asignar valida y escribe .env.local", () => {
    const r = cli(["asignar", "logica", "gemini-4-neon-medium"]);
    expect(r.codigo).toBe(0);
    expect(readFileSync(path.join(raiz, ".env.local"), "utf8")).toBe("AGY_MODEL_LOGICA=gemini-4-neon-medium\n");
    const c = cli(["asignar", "constructor", "opus"]);
    expect(c.codigo).toBe(0);
    expect(readFileSync(path.join(raiz, ".env.local"), "utf8")).toContain("FABRICA_MODEL_CONSTRUCTOR=opus\n");
  });
  it("rechaza modelo que agy no ofrece, rol que no existe y no escribe nada", () => {
    const m = cli(["asignar", "logica", "inventado"]);
    expect(m.codigo).not.toBe(0);
    expect(m.error).toMatch(/no ofrece|disponibles/i);
    const r = cli(["asignar", "fantasma", "opus"]);
    expect(r.codigo).not.toBe(0);
    expect(r.error).toMatch(/rol/i);
    expect(() => readFileSync(path.join(raiz, ".env.local"), "utf8")).toThrow();
  });
});
