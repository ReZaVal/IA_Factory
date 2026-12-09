import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ExcelJS from 'exceljs';
import { validarEstructura } from '../skills/ia-factory/carriles/excel/revision/scripts/excel/validar.mjs';

// Esquema sintético: encabezados fijos y celdas de resumen que deben seguir siendo fórmulas (E4).
const ESQUEMA = {
  hojas: {
    Personas: { encabezados: { A4: 'ID', B4: 'Nombre' } },
    'Por persona': { encabezados: { A4: 'ID', C4: 'Completadas' } },
  },
  formulas: { 'Por persona': ['C5'] },
};

async function crearLibro(ruta, { conFormula = true, encabezadoB4 = 'Nombre', sinHoja = false } = {}) {
  const wb = new ExcelJS.Workbook();
  const personas = wb.addWorksheet('Personas');
  personas.getCell('A4').value = 'ID';
  personas.getCell('B4').value = encabezadoB4;
  personas.getCell('A5').value = 'P01';
  if (!sinHoja) {
    const resumen = wb.addWorksheet('Por persona');
    resumen.getCell('A4').value = 'ID';
    resumen.getCell('C4').value = 'Completadas';
    resumen.getCell('C5').value = conFormula ? { formula: 'SUM(Personas!A5:A5)' } : 0;
  }
  await wb.xlsx.writeFile(ruta);
}

describe('validarEstructura (T8.3, parte estructural)', () => {
  let dir;
  let esquema;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'excel-gate-'));
    esquema = join(dir, 'esquema.json');
    writeFileSync(esquema, JSON.stringify(ESQUEMA));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('aprueba un libro que cumple el esquema', async () => {
    const libro = join(dir, 'ok.xlsx');
    await crearLibro(libro);
    const d = await validarEstructura(libro, esquema);
    expect(d.estado).toBe('APROBADO');
    expect(d.hallazgos).toEqual([]);
  });

  it('rechaza una hoja que falta', async () => {
    const libro = join(dir, 'sin-hoja.xlsx');
    await crearLibro(libro, { sinHoja: true });
    const d = await validarEstructura(libro, esquema);
    expect(d.estado).toBe('RECHAZADO');
    expect(d.hallazgos.map((h) => h.mensaje).join('\n')).toMatch(/falta la hoja "Por persona"/);
  });

  it('rechaza un encabezado distinto al esperado', async () => {
    const libro = join(dir, 'encabezado.xlsx');
    await crearLibro(libro, { encabezadoB4: 'Nombre completo' });
    const d = await validarEstructura(libro, esquema);
    expect(d.estado).toBe('RECHAZADO');
    expect(d.hallazgos.map((h) => h.mensaje).join('\n')).toMatch(/Personas!B4 debía ser "Nombre"/);
  });

  it('rechaza una celda de resumen que dejó de ser fórmula (E4)', async () => {
    const libro = join(dir, 'sin-formula.xlsx');
    await crearLibro(libro, { conFormula: false });
    const d = await validarEstructura(libro, esquema);
    expect(d.estado).toBe('RECHAZADO');
    expect(d.hallazgos.map((h) => h.mensaje).join('\n')).toMatch(/Por persona!C5 debía ser una fórmula/);
  });

  it('informa todos los hallazgos, no solo el primero', async () => {
    const libro = join(dir, 'varios.xlsx');
    await crearLibro(libro, { encabezadoB4: 'X', conFormula: false });
    const d = await validarEstructura(libro, esquema);
    expect(d.hallazgos.length).toBe(2);
  });

  it('el dictamen tiene la forma de un dictamen JSON (estado + hallazgos)', async () => {
    const libro = join(dir, 'forma.xlsx');
    await crearLibro(libro);
    const d = await validarEstructura(libro, esquema);
    expect(Object.keys(d).sort()).toEqual(['estado', 'hallazgos', 'verificado'].sort());
    expect(d.verificado).toEqual(['estructura', 'formulas-de-resumen']);
  });
});
