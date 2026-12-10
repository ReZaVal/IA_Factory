// Recalcula un libro con LibreOffice (soffice) sobre una COPIA en un directorio
// temporal. El libro original nunca se modifica. Devuelve el libro recalculado
// (valores en caché) leído con exceljs. Si soffice falla, lanza error: el
// gatekeeper debe fallar cerrado.
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import ExcelJS from 'exceljs';

const ejecutar = promisify(execFile);
const TIMEOUT_MS = 180000;

/**
 * @param {string} rutaLibro
 * @returns {Promise<ExcelJS.Workbook>} libro con valores recalculados
 */
export async function recalcular(rutaLibro) {
  const binario = process.env.FABRICA_SOFFICE || 'soffice';
  const trabajo = await mkdtemp(join(tmpdir(), 'excel-recalc-'));
  try {
    const entrada = join(trabajo, 'entrada.xlsx');
    const salida = join(trabajo, 'salida');
    await copyFile(rutaLibro, entrada);
    await mkdir(salida);
    try {
      await ejecutar(binario, ['--headless', '--calc', '--convert-to', 'xlsx', '--outdir', salida, entrada], {
        timeout: TIMEOUT_MS,
      });
    } catch (error) {
      throw new Error(`LibreOffice (${binario}) falló: ${error.message.split('\n')[0]}`);
    }
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.readFile(join(salida, 'entrada.xlsx'));
    return libro;
  } finally {
    await rm(trabajo, { recursive: true, force: true });
  }
}
