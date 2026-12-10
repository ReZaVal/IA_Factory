// Gatekeeper determinista del carril excel (T8.3). Dictamen con la forma de los
// dictámenes JSON (T2.1): estado + hallazgos + verificado.
// `verificado` declara solo lo que se comprobó de verdad. Si el recálculo
// no se puede hacer, el libro se RECHAZA (falla cerrado).
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { recalcular } from './recalcular.mjs';

const ERRORES_EXCEL = /^#(DIV\/0!|N\/A|NAME\?|REF!|VALUE!|NUM!|NULL!)$/;

function esFormula(valor) {
  return valor !== null && typeof valor === 'object' && ('formula' in valor || 'sharedFormula' in valor);
}

/** Valor visible de una celda: resultado de la fórmula si la hay, o el valor. */
function valorDe(celda) {
  let v = celda.value;
  if (v !== null && typeof v === 'object' && 'result' in v) v = v.result;
  if (v !== null && typeof v === 'object' && 'error' in v) return v.error;
  // LibreOffice no guarda caché para algunos resultados 0 (p. ej. SUM vacío): sin resultado = vacío.
  if (v !== null && typeof v === 'object' && 'formula' in v) return null;
  return v;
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

function revisarErrores(calculado, hallazgos) {
  for (const ws of calculado.worksheets) {
    ws.eachRow((fila) => {
      fila.eachCell((celda) => {
        const v = valorDe(celda);
        if (typeof v === 'string' && ERRORES_EXCEL.test(v)) {
          hallazgos.push({ tipo: 'errores-de-formula', mensaje: `${ws.name}!${celda.address}: ${v}` });
        }
      });
    });
  }
}

function celdaReferida(calculado, ref) {
  const corte = ref.lastIndexOf('!');
  const hoja = ref.slice(0, corte);
  const direccion = ref.slice(corte + 1);
  const ws = calculado.getWorksheet(hoja);
  return ws ? valorDe(ws.getCell(direccion)) : undefined;
}

function sonIguales(x, y) {
  const nx = x ?? 0;
  const ny = y ?? 0;
  if (typeof nx === 'number' && typeof ny === 'number') return Math.abs(nx - ny) <= 1e-9;
  return nx === ny;
}

function revisarCuadres(calculado, cuadres, hallazgos) {
  for (const { descripcion, a, b } of cuadres) {
    const va = celdaReferida(calculado, a);
    const vb = celdaReferida(calculado, b);
    if (!sonIguales(va, vb)) {
      hallazgos.push({
        tipo: 'cuadre',
        mensaje: `cuadre "${descripcion}": ${a} = ${va} y ${b} = ${vb} no coinciden`,
      });
    }
  }
}

async function revisarRecalculo(rutaLibro, esquema, hallazgos, verificado) {
  let calculado;
  try {
    calculado = await recalcular(rutaLibro);
  } catch (error) {
    hallazgos.push({ tipo: 'recalculo', mensaje: `no se pudo recalcular el libro: ${error.message}` });
    return;
  }
  revisarErrores(calculado, hallazgos);
  verificado.push('errores-de-formula');
  if ((esquema.cuadres ?? []).length > 0) {
    revisarCuadres(calculado, esquema.cuadres, hallazgos);
    verificado.push('cuadres');
  }
}

/**
 * @param {string} rutaLibro
 * @param {string} rutaEsquema  JSON { hojas, formulas, cuadres: [{descripcion, a, b}] }
 * @returns {Promise<{estado: 'APROBADO'|'RECHAZADO', hallazgos: Array<{tipo: string, mensaje: string}>, verificado: string[]}>}
 */
export async function validarEstructura(rutaLibro, rutaEsquema) {
  const esquema = JSON.parse(await readFile(rutaEsquema, 'utf8'));
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(rutaLibro);
  const hallazgos = [];
  const verificado = ['estructura', 'formulas-de-resumen'];
  revisarHojas(libro, esquema, hallazgos);
  revisarFormulas(libro, esquema, hallazgos);
  await revisarRecalculo(rutaLibro, esquema, hallazgos, verificado);
  return {
    estado: hallazgos.length === 0 ? 'APROBADO' : 'RECHAZADO',
    hallazgos,
    verificado,
  };
}
