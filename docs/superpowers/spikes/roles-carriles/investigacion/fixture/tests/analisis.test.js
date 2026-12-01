import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generarTabla } from "../scripts/analisis.mjs";

test("la tabla versionada está al día", () => {
  const destino = join(mkdtempSync(join(tmpdir(), "analisis-")), "tabla.md");
  assert.equal(generarTabla(destino), readFileSync("resultados/tabla.md", "utf8"));
});
