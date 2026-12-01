// Resumen descriptivo por grupo desde datos/encuesta.csv (T1.1).
// Ejecutado como script regenera resultados/tabla.md.
// Rutas relativas a process.cwd(). Sin dependencias.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const RUTA_CSV = "datos/encuesta.csv";
const ENCABEZADO_CSV = "id,grupo,puntaje";
const GRUPOS = ["A", "B"];

function validarFila(fila, i) {
  if (fila === null || typeof fila !== "object") {
    throw new Error(`La fila ${i + 1} no es un objeto.`);
  }
  if (!GRUPOS.includes(fila.grupo)) {
    throw new Error(`La fila ${i + 1} tiene un grupo inválido: ${String(fila.grupo)} (se espera "A" o "B").`);
  }
  if (typeof fila.puntaje !== "number" || !Number.isFinite(fila.puntaje)) {
    throw new Error(`La fila ${i + 1} tiene un puntaje que no es un número finito.`);
  }
}

function estadisticos(valores) {
  const n = valores.length;
  const media = valores.reduce((s, v) => s + v, 0) / n;
  const sumaCuadrados = valores.reduce((s, v) => s + (v - media) ** 2, 0);
  return { n, media, sd: Math.sqrt(sumaCuadrados / (n - 1)) };
}

/**
 * Resume las filas por grupo: n, media y desviación estándar muestral (n − 1), sin redondear.
 * @param {{ id: string, grupo: "A" | "B", puntaje: number }[]} filas
 * @returns {{ A: { n: number, media: number, sd: number }, B: { n: number, media: number, sd: number }, diferencia: number }}
 */
export function resumir(filas) {
  if (!Array.isArray(filas) || filas.length === 0) {
    throw new Error("Las filas deben ser un array no vacío.");
  }
  filas.forEach(validarFila);
  const resumen = {};
  for (const grupo of GRUPOS) {
    const valores = filas.filter((f) => f.grupo === grupo).map((f) => f.puntaje);
    if (valores.length === 0) throw new Error(`Falta el grupo ${grupo}.`);
    if (valores.length < 2) throw new Error(`El grupo ${grupo} tiene menos de 2 filas.`);
    resumen[grupo] = estadisticos(valores);
  }
  return { A: resumen.A, B: resumen.B, diferencia: resumen.B.media - resumen.A.media };
}

function leerFilas(ruta) {
  const lineas = readFileSync(ruta, "utf8").split(/\r?\n/);
  while (lineas.length > 0 && lineas[lineas.length - 1] === "") lineas.pop();
  if (lineas[0] !== ENCABEZADO_CSV) {
    throw new Error(`El encabezado de ${ruta} debe ser exactamente "${ENCABEZADO_CSV}".`);
  }
  return lineas.slice(1).map((linea, i) => {
    const [id, grupo, puntaje] = linea.split(",");
    if (puntaje === undefined || puntaje.trim() === "") {
      throw new Error(`La línea ${i + 2} de ${ruta} tiene el puntaje vacío.`);
    }
    return { id, grupo, puntaje: Number(puntaje) };
  });
}

function formatearTabla({ A, B, diferencia }) {
  const fila = (grupo, { n, media, sd }) => `| ${grupo} | ${n} | ${media.toFixed(2)} | ${sd.toFixed(2)} |\n`;
  return (
    "| Grupo | n | Media | Desviación estándar |\n" +
    "|---|---:|---:|---:|\n" +
    fila("A", A) +
    fila("B", B) +
    `| Diferencia de medias (B - A) | — | ${diferencia.toFixed(2)} | — |\n`
  );
}

/**
 * Lee datos/encuesta.csv, calcula el resumen y escribe la tabla en `destino` (UTF-8).
 * @param {string} [destino]
 * @returns {string} el texto de la tabla
 */
export function generarTabla(destino = "resultados/tabla.md") {
  const tabla = formatearTabla(resumir(leerFilas(resolve(process.cwd(), RUTA_CSV))));
  const ruta = resolve(process.cwd(), destino);
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, tabla, "utf8");
  return tabla;
}

function esScriptPrincipal() {
  return process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
}

if (esScriptPrincipal()) {
  try {
    generarTabla();
  } catch (error) {
    process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
