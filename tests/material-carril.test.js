// Material propio del carril que reciben Seguridad y Lógica (learn.md L19): el script real contra un
// `agy` simulado que guarda lo que le llega.
import { describe, it, expect, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, mkdirSync, chmodSync, symlinkSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const ENV_GIT = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@example.com", GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@example.com" };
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
afterEach(() => rmSync(raiz, { recursive: true, force: true }));

function escribir(rel, texto) {
  mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
  writeFileSync(path.join(repo, rel), texto);
}

/** Proyecto instalado con `carril`; `base` se confirma y queda un cambio sin confirmar. */
function proyecto(carril, base = {}) {
  raiz = realpathSync(mkdtempSync(path.join(tmpdir(), "ia-factory-material-")));
  repo = path.join(raiz, "proyecto");
  log = path.join(raiz, "enviado.jsonl");
  mkdirSync(repo);
  const git = (...args) => execFileSync("git", args, { cwd: repo, env: { ...process.env, ...ENV_GIT } });
  git("init", "--quiet", "-b", "main");
  execFileSync(path.resolve(import.meta.dirname, "../instalar.sh"), [repo, "--carril", carril, ...(carril === "investigacion" ? ["--c14", "regla de prueba"] : [])], { encoding: "utf8" });
  rmSync(path.join(repo, "dominio-investigacion.md"), { force: true }); // la plantilla se instala; cada test decide si existe
  for (const [rel, texto] of Object.entries(base)) escribir(rel, texto);
  escribir("src/a.txt", "original\n");
  git("add", ".");
  git("commit", "--quiet", "-m", "base");
  escribir("src/a.txt", "cambiado\n");
  writeFileSync(path.join(raiz, "agy"), FAKE_AGY);
  chmodSync(path.join(raiz, "agy"), 0o755);
}

function revisar(rol, carril) {
  const r = spawnSync(process.execPath, ["scripts/revision/gemini.mjs", rol, "--tarea", "T9.1", "--carril", carril], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, AGY_BIN: path.join(raiz, "agy"), FAKE_LOG: log, GEMINI_API_KEY: "", GEMINI_MOTOR: "", AGY_REINTENTO_MS: "1", AGY_MODEL: "", AGY_MODEL_SEGURIDAD: "gemini-4-neon-medium" }
  });
  const enviado = existsSync(log) ? JSON.parse(readFileSync(log, "utf8").trim().split("\n")[0]).message.content : null;
  return { codigo: r.status, error: r.stderr, enviado };
}

const FUENTE = "---\nclave: perez-2020-x\nanio: 2020\n---\nMARCA-FUENTE-CORPUS\n";
const CORPUS = { "research/corpus/perez-2020-x.md": FUENTE, "dominio-investigacion.md": "MARCA-DOMINIO-INV\n" };

describe("carril investigación", () => {
  it.each(["seguridad", "logica"])("%s recibe el dominio, el corpus y el resultado de los verificadores", (rol) => {
    proyecto("investigacion", CORPUS);
    escribir(".revision/T9.1/investigacion/corpus.txt", "MARCA-RESULTADO-CORPUS\n");
    escribir(".revision/T9.1/investigacion/doi.txt", "MARCA-RESULTADO-DOI\n");
    const r = revisar(rol, "investigacion");
    expect(r.codigo, r.error).toBe(0);
    for (const marca of ["MARCA-DOMINIO-INV", "research/corpus/perez-2020-x.md", "MARCA-FUENTE-CORPUS", "MARCA-RESULTADO-CORPUS", "MARCA-RESULTADO-DOI"])
      expect(r.enviado).toContain(marca);
  });

  it("no envía el README ni la plantilla del corpus como si fueran fuentes", () => {
    proyecto("investigacion", CORPUS);
    const r = revisar("seguridad", "investigacion");
    expect(r.enviado).toContain("MARCA-FUENTE-CORPUS");
    expect(r.enviado).not.toContain("research/corpus/_plantilla.md");
    expect(r.enviado).not.toContain("### `research/corpus/README.md`");
  });

  it("dice qué falta en vez de callarlo, para que el revisor no lo suponga", () => {
    proyecto("investigacion");
    const r = revisar("seguridad", "investigacion");
    expect(r.codigo, r.error).toBe(0);
    expect(r.enviado).toMatch(/dominio-investigacion\.md[^\n]*\n+\(no disponible/);
    expect(r.enviado).toMatch(/investigacion\/doi\.txt[^\n]*\n+\(no disponible/);
    expect(r.enviado).toMatch(/Corpus[^\n]*\n+\(no disponible/);
  });
});

describe("carril ML", () => {
  it("recibe dominio-datos.md y el resultado de semillas y reproducir", () => {
    proyecto("ml", { "dominio-datos.md": "MARCA-DOMINIO-ML\n" });
    escribir("dominio-datos.md", "MARCA-DOMINIO-ML\n");
    escribir(".revision/T9.1/ml/semillas.json", '{"nota":"MARCA-SEMILLAS"}\n');
    escribir(".revision/T9.1/ml/reproducir.json", '{"nota":"MARCA-REPRODUCIR"}\n');
    const r = revisar("seguridad", "ml");
    expect(r.codigo, r.error).toBe(0);
    for (const marca of ["MARCA-DOMINIO-ML", "MARCA-SEMILLAS", "MARCA-REPRODUCIR"]) expect(r.enviado).toContain(marca);
  });
});

describe("carril software", () => {
  it("no cambia lo que recibe (la medición de D20 sigue valiendo)", () => {
    proyecto("software", { "dominio-datos.md": "MARCA-DOMINIO-ML\n" });
    const r = revisar("seguridad", "software");
    expect(r.codigo, r.error).toBe(0);
    expect(r.enviado).not.toContain("## Material del carril");
    expect(r.enviado).not.toContain("MARCA-DOMINIO-ML");
  });
});

describe("lo que nunca sale", () => {
  const SECRETO = "MARCA-SECRETA";

  it.each([
    ["una fuente del corpus", "research/corpus/colada-2020-x.md", "../../.env.local"],
    ["el doc de dominio", "dominio-investigacion.md", ".env.local"],
    ["un resultado de verificador", ".revision/T9.1/investigacion/doi.txt", "../../../.env.local"]
  ])("aborta sin llamar al modelo si %s es un enlace simbólico", (_caso, enlace, destino) => {
    proyecto("investigacion");
    escribir(".env.local", `# ${SECRETO}\n`);
    mkdirSync(path.dirname(path.join(repo, enlace)), { recursive: true });
    symlinkSync(destino, path.join(repo, enlace));
    const r = revisar("seguridad", "investigacion");
    expect(r.codigo).toBe(1);
    expect(r.error).toMatch(/enlace simbólico/);
    expect(r.enviado).toBeNull();
  });

  it("aborta si la carpeta del corpus es un enlace a local_privado/", () => {
    proyecto("investigacion");
    escribir(".gitignore", "local_privado/\n.env*\n.revision/\n");
    escribir("local_privado/fuentes/privada.md", `${SECRETO}\n`);
    rmSync(path.join(repo, "research/corpus"), { recursive: true });
    symlinkSync("../local_privado/fuentes", path.join(repo, "research/corpus"));
    const r = revisar("seguridad", "investigacion");
    expect(r.codigo).toBe(1);
    expect(r.error).toMatch(/enlace simbólico/);
    expect(r.enviado).toBeNull();
  });

  it("falla en vez de recortar si el material del carril es demasiado grande", () => {
    proyecto("investigacion", { "research/corpus/grande-2020-x.md": "x".repeat(200_001) });
    const r = revisar("seguridad", "investigacion");
    expect(r.codigo).toBe(1);
    expect(r.error).toMatch(/demasiado grande/);
    expect(r.enviado).toBeNull();
  });
});
