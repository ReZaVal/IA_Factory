// Escritura en lista blanca sobre un libro de Excel (carril excel, T8.2).
// Reglas: constitucion-excel.md E3 (solo celdas de entrada declaradas),
// E4 (nunca fórmulas ni valores que empiecen por "="). Todo o nada: si un cambio
// del lote es inválido, no se escribe ninguno.
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';

const RANGO = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/;

function columnaANumero(letras) {
  let n = 0;
  for (const ch of letras) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

/** Convierte "B5:D16" o "E6" en { r1, c1, r2, c2 } (inclusivo, 1-based). */
export function parseRango(texto) {
  const m = RANGO.exec(typeof texto === 'string' ? texto : '');
  if (!m) throw new Error(`rango inválido: "${texto}"`);
  const c1 = columnaANumero(m[1]);
  const r1 = Number(m[2]);
  const c2 = m[3] ? columnaANumero(m[3]) : c1;
  const r2 = m[4] ? Number(m[4]) : r1;
  return {
    r1: Math.min(r1, r2),
    c1: Math.min(c1, c2),
    r2: Math.max(r1, r2),
    c2: Math.max(c1, c2),
  };
}

function dentroDe(rango, fila, col) {
  return fila >= rango.r1 && fila <= rango.r2 && col >= rango.c1 && col <= rango.c2;
}

async function cargarEntradas(ruta) {
  const datos = JSON.parse(await readFile(ruta, 'utf8'));
  const mapa = {};
  for (const [hoja, rangos] of Object.entries(datos)) {
    if (!Array.isArray(rangos)) {
      throw new Error(`entradas.json: la hoja "${hoja}" debe ser una lista de rangos`);
    }
    mapa[hoja] = rangos.map(parseRango);
  }
  return mapa;
}

function esFormula(valor) {
  return valor !== null && typeof valor === 'object' && ('formula' in valor || 'sharedFormula' in valor);
}

function validarCambio(libro, entradas, cambio) {
  const { hoja, celda, valor } = cambio;
  const rangos = entradas[hoja];
  if (!rangos) return `hoja no declarada en entradas.json: "${hoja}"`;
  const pos = parseRango(celda);
  if (!rangos.some((r) => dentroDe(r, pos.r1, pos.c1))) {
    return `celda ${hoja}!${celda} fuera de la lista blanca`;
  }
  if (typeof valor === 'string' && valor.startsWith('=')) {
    return `${hoja}!${celda}: el valor empieza por "=" (no se escriben fórmulas)`;
  }
  const ws = libro.getWorksheet(hoja);
  if (!ws) return `la hoja "${hoja}" no existe en el libro`;
  if (esFormula(ws.getCell(celda).value)) {
    return `${hoja}!${celda} tiene una fórmula y no se sobrescribe`;
  }
  return null;
}

/**
 * Escribe un lote de cambios en el libro, solo si todos pasan la lista blanca.
 * @param {string} rutaLibro
 * @param {string} rutaEntradas  JSON { hoja: ["B5:D16", ...] }
 * @param {Array<{hoja: string, celda: string, valor: string|number|boolean|Date|null}>} cambios
 * @returns {Promise<{escritas: number}>}
 */
export async function escribirEntradas(rutaLibro, rutaEntradas, cambios) {
  const entradas = await cargarEntradas(rutaEntradas);
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(rutaLibro);

  const errores = cambios
    .map((c) => validarCambio(libro, entradas, c))
    .filter((e) => e !== null);
  if (errores.length > 0) {
    throw new Error(`escritura rechazada (ningún cambio aplicado):\n- ${errores.join('\n- ')}`);
  }

  for (const { hoja, celda, valor } of cambios) {
    libro.getWorksheet(hoja).getCell(celda).value = valor;
  }
  await libro.xlsx.writeFile(rutaLibro);
  return { escritas: cambios.length };
}
