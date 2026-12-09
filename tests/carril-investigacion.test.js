// T4.1 (memoria.md D8): el carril investigación trae su constitución.
import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
const INSTALAR = path.join(RAIZ, "instalar.sh");
const CONSTITUCION = path.join(RAIZ, "skills/ia-factory/carriles/investigacion/constitucion-investigacion.md");

describe("carril investigacion — constitución (T4.1)", () => {
  const texto = existsSync(CONSTITUCION) ? readFileSync(CONSTITUCION, "utf8") : "";

  it("existe y numera sus reglas duras C1…Cn sin repetir ids", () => {
    const ids = [...texto.matchAll(/^- \*\*(C\d+)\*\* —/gm)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(8);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    ["estilo de cita APA/IEEE", /APA/i, /IEEE/i],
    ["corpus como única fuente citable", /research\/corpus\//],
    ["DOI verificado", /DOI/],
    ["prohibido inventar referencias", /inventa|fabric/i],
    ["afirmación con fuente", /afirmaci[oó]n/i],
    ["metodología antes de resultados", /metodolog[ií]a/i],
    ["reproducibilidad del análisis", /semilla|reproduc/i],
    ["sin datos personales ni secretos", /participante|personal/i],
    ["limitaciones declaradas", /limitaci[oó]n|limitaciones/i]
  ])("cubre: %s", (_n, ...patrones) => {
    for (const p of patrones) expect(texto).toMatch(p);
  });
});

describe("instalar.sh --carril investigacion (T4.1, D26)", () => {
  const C14 = "La revista objetivo exige preregistro en OSF.";
  const instalar = (dir, ...extra) => execFileSync(INSTALAR, [dir, "--carril", "investigacion", ...extra], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

  it("copia constitucion-investigacion.md con C14 escrita", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "inv-"));
    instalar(dir, "--c14", C14);
    const texto = readFileSync(path.join(dir, "constitucion-investigacion.md"), "utf8");
    expect(texto).toContain(`- **C14** — ${C14}`);
    expect(texto).not.toMatch(/<regla del dominio/);
    rmSync(dir, { recursive: true, force: true });
  });

  it("sin --c14 y sin terminal falla antes de copiar nada", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "inv-"));
    let error;
    try { instalar(dir); } catch (e) { error = e; }
    expect(error?.status).toBe(1);
    expect(String(error?.stderr)).toMatch(/C14/);
    expect(existsSync(path.join(dir, "constitucion-investigacion.md"))).toBe(false);
    rmSync(dir, { recursive: true, force: true });
  });

  it("rechaza un --c14 vacío o que sigue siendo un hueco", () => {
    for (const valor of ["", "   ", "<regla del dominio>"]) {
      const dir = mkdtempSync(path.join(tmpdir(), "inv-"));
      expect(() => instalar(dir, "--c14", valor)).toThrow();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("los otros carriles no piden --c14", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "inv-"));
    execFileSync(INSTALAR, [dir, "--carril", "ml"], { encoding: "utf8" });
    rmSync(dir, { recursive: true, force: true });
  });
});
