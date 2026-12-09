// Revisor de respaldo (mejora 2 de la revisión de competidores) y cabecera de huella del informe
// (mejora 1, lado del revisor). El respaldo es opt-in: sin FABRICA_RESPALDO no cambia nada.
import { describe, it, expect } from "vitest";
import {
  pedirConRespaldo,
  argsClaude,
  cabeceraInforme,
  loadConfig
} from "../skills/ia-factory/plantillas/revision/scripts/revision/gemini.mjs";
import { huellaDeInforme } from "../skills/ia-factory/plantillas/revision/scripts/revision/gatekeeper.mjs";

const SHA = "a".repeat(40);
const HUELLA = "b".repeat(64);

describe("pedirConRespaldo", () => {
  it("si el motor principal responde, no toca el respaldo", async () => {
    let usado = false;
    const r = await pedirConRespaldo({ primario: async () => "ok", respaldo: async () => ((usado = true), "x") });
    expect(r).toEqual({ texto: "ok", via: "primario" });
    expect(usado).toBe(false);
  });

  it("si el principal falla y hay respaldo, usa el respaldo y avisa", async () => {
    const avisos = [];
    const r = await pedirConRespaldo({
      primario: async () => { throw new Error("Cuota de agy agotada: weekly"); },
      respaldo: async () => "de claude",
      avisar: (m) => avisos.push(m)
    });
    expect(r).toEqual({ texto: "de claude", via: "respaldo" });
    expect(avisos.join()).toMatch(/Cuota de agy agotada/);
  });

  it("sin respaldo configurado, el error del principal sigue su curso", async () => {
    await expect(pedirConRespaldo({ primario: async () => { throw new Error("agy falló"); }, respaldo: null })).rejects.toThrow("agy falló");
  });

  it("si fallan los dos, el error es el del respaldo", async () => {
    await expect(
      pedirConRespaldo({ primario: async () => { throw new Error("1"); }, respaldo: async () => { throw new Error("2"); } })
    ).rejects.toThrow("2");
  });
});

describe("argsClaude", () => {
  it("sin herramientas, en modo impresión y con el modelo pedido", () => {
    const args = argsClaude("claude-sonnet-5-5");
    expect(args).toEqual(["-p", "--model", "claude-sonnet-5-5", "--tools", "", "--output-format", "text"]);
  });
});

describe("cabeceraInforme", () => {
  it("lleva base_sha y arbol para que el gatekeeper pueda recalcular la huella", () => {
    const c = cabeceraInforme({ rol: "logica", carril: "software", modelo: "agy/gemini-4-hydrogen-medium", base: "HEAD", baseSha: SHA, arbol: HUELLA });
    expect(c).toBe(`<!-- revisor: logica · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD · base_sha: ${SHA} · arbol: ${HUELLA} -->`);
    expect(huellaDeInforme(c)).toEqual({ baseSha: SHA, arbol: HUELLA });
  });

  it("el spec no revisa diff: sin base_sha ni arbol", () => {
    const c = cabeceraInforme({ rol: "spec", carril: "software", modelo: "agy/x", base: "—" });
    expect(c).toBe("<!-- revisor: spec · carril: software · modelo: agy/x · base: — -->");
    expect(huellaDeInforme(c)).toEqual({ baseSha: null, arbol: null });
  });
});

describe("loadConfig: respaldo opt-in", () => {
  it("apagado por defecto", () => {
    expect(loadConfig({}, "", "logica").respaldo).toBe("");
  });

  it("FABRICA_RESPALDO=claude activa Sonnet 5.5; el modelo se cambia con FABRICA_RESPALDO_MODELO", () => {
    expect(loadConfig({ FABRICA_RESPALDO: "claude" }, "", "logica").respaldo).toBe("claude-sonnet-5-5");
    expect(loadConfig({}, "FABRICA_RESPALDO=claude\nFABRICA_RESPALDO_MODELO=claude-opus-5-5\n", "logica").respaldo).toBe("claude-opus-5-5");
  });

  it("un valor desconocido no activa el respaldo", () => {
    expect(loadConfig({ FABRICA_RESPALDO: "gpt" }, "", "logica").respaldo).toBe("");
  });
});
