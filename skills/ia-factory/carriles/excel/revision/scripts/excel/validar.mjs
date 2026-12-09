// Gatekeeper determinista del carril excel, parte estructural (T8.3).
// Dictamen con la forma de los dictámenes JSON (T2.1): estado + hallazgos.
// Declara en `verificado` lo que de verdad comprobó: no evalúa fórmulas ni
// cuadres (eso requiere un motor de cálculo; ver planner.md T8.3).
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';

const VERIFICADO = ['estructura', 'formulas-de-resumen'];

function esFormula(valor) {
  return valor !== null && typeof valor === 'object' && ('formula' in valor || 'sharedFormula' in valor);
}

function revisarHojas(libro, esquema, hallazgos) {
  for (const [hoja, spec] of Object.entries(esquema.hojas ?? {})) {
    const ws = libro.getWorksheet(hoja);
    if (!ws) {
      hallazgos.push({ tipo: 'estructura', mensaje: `falta la hoja "${hoja}"` });
      continue;
    }
    for (const [celda, esperado] of Object.entries(spec.encabezados ?? {})) {
      const real = ws.getCell(celda).value;
      if (String(real ?? '') !== esperado) {
        hallazgos.push({
          tipo: 'estructura',
          mensaje: `${hoja}!${celda} debía ser "${esperado}" y es "${real ?? ''}"`,
        });
      }
    }
  }
}

function revisarFormulas(libro, esquema, hallazgos) {
  for (const [hoja, celdas] of Object.entries(esquema.formulas ?? {})) {
    const ws = libro.getWorksheet(hoja);
    if (!ws) continue; // la falta de hoja ya se reportó en la estructura
    for (const celda of celdas) {
      if (!esFormula(ws.getCell(celda).value)) {
        hallazgos.push({ tipo: 'formula', mensaje: `${hoja}!${celda} debía ser una fórmula (E4)` });
      }
    }
  }
}

/**
 * @param {string} rutaLibro
 * @param {string} rutaEsquema  JSON { hojas: {H: {encabezados: {A1: "..."}}}, formulas: {H: ["C5"]} }
 * @returns {Promise<{estado: 'APROBADO'|'RECHAZADO', hallazgos: Array<{tipo: string, mensaje: string}>, verificado: string[]}>}
 */
export async function validarEstructura(rutaLibro, rutaEsquema) {
  const esquema = JSON.parse(await readFile(rutaEsquema, 'utf8'));
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(rutaLibro);
  const hallazgos = [];
  revisarHojas(libro, esquema, hallazgos);
  revisarFormulas(libro, esquema, hallazgos);
  return {
    estado: hallazgos.length === 0 ? 'APROBADO' : 'RECHAZADO',
    hallazgos,
    verificado: [...VERIFICADO],
  };
}
