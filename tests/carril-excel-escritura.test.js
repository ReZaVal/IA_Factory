import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ExcelJS from 'exceljs';
import { escribirEntradas, parseRango } from '../skills/ia-factory/carriles/excel/revision/scripts/excel/escribir.mjs';

// Libro sintético: Personas (entrada B:D), Registro (entrada E:G, con una fórmula
// dentro del rango declarado para probar la regla E4) y un resumen con fórmula.
const ENTRADAS = { Personas: ['B5:D16'], Registro: ['E5:G76'] };
const OPT = { actor: 'agente-test' };

async function crearLibro(ruta) {
  const wb = new ExcelJS.Workbook();
  const personas = wb.addWorksheet('Personas');
  personas.getCell('A4').value = 'ID';
  for (let i = 0; i < 12; i++) {
    personas.getCell(`A${5 + i}`).value = `P${String(i + 1).padStart(2, '0')}`;
  }
  const registro = wb.addWorksheet('Registro');
  registro.getCell('E5').value = { formula: '1+1', result: 2 };
  registro.getCell('E6').value = 'Pendiente';
  const resumen = wb.addWorksheet('Por persona');
  resumen.getCell('C5').value = { formula: 'SUM(Registro!E5:E6)' };
  await wb.xlsx.writeFile(ruta);
}

async function leer(ruta) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(ruta);
  return wb;
}

describe('parseRango', () => {
  it('convierte un rango A1 en filas y columnas inclusivas', () => {
    expect(parseRango('B5:D16')).toEqual({ r1: 5, c1: 2, r2: 16, c2: 4 });
  });

  it('acepta una sola celda', () => {
    expect(parseRango('E6')).toEqual({ r1: 6, c1: 5, r2: 6, c2: 5 });
  });

  it('rechaza una referencia que no es A1', () => {
    expect(() => parseRango('hola')).toThrow(/rango inválido/);
  });
});

describe('escribirEntradas (T8.2: lista blanca)', () => {
  let dir;
  let libro;
  let entradas;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'excel-escritura-'));
    libro = join(dir, 'libro.xlsx');
    entradas = join(dir, 'entradas.json');
    writeFileSync(entradas, JSON.stringify(ENTRADAS));
    await crearLibro(libro);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('escribe un valor en una celda de entrada declarada', async () => {
    const r = await escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E7', valor: 'Completada' }], OPT);
    expect(r.escritas).toBe(1);
    const wb = await leer(libro);
    expect(wb.getWorksheet('Registro').getCell('E7').value).toBe('Completada');
  });

  it('rechaza una celda fuera del rango declarado (ID de persona) y no escribe nada', async () => {
    const antes = readFileSync(libro);
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Personas', celda: 'A5', valor: 'XX' }], OPT),
    ).rejects.toThrow(/fuera de la lista blanca/);
    expect(readFileSync(libro).equals(antes)).toBe(true);
  });

  it('rechaza una hoja que no está declarada en entradas.json', async () => {
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Por persona', celda: 'C5', valor: 1 }], OPT),
    ).rejects.toThrow(/hoja no declarada/);
  });

  it('rechaza escribir sobre una celda que tiene fórmula, aunque esté en el rango (E4)', async () => {
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E5', valor: 'X' }], OPT),
    ).rejects.toThrow(/tiene una fórmula/);
    const wb = await leer(libro);
    expect(wb.getWorksheet('Registro').getCell('E5').formula).toBe('1+1');
  });

  it('rechaza un valor que empieza por "=" (no se escriben fórmulas, E4)', async () => {
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E7', valor: '=SUM(1,2)' }], OPT),
    ).rejects.toThrow(/empieza por "="/);
  });

  it('es todo o nada: un cambio inválido en el lote impide escribir los válidos', async () => {
    await expect(
      escribirEntradas(libro, entradas, [
        { hoja: 'Registro', celda: 'E7', valor: 'Completada' },
        { hoja: 'Personas', celda: 'A5', valor: 'XX' },
      ], OPT),
    ).rejects.toThrow(/fuera de la lista blanca/);
    const wb = await leer(libro);
    expect(wb.getWorksheet('Registro').getCell('E7').value).toBeNull();
  });

  it('exige que entradas.json declare las hojas y rangos como lista', async () => {
    writeFileSync(entradas, JSON.stringify({ Registro: 'E5:G76' }));
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E7', valor: 'x' }], OPT),
    ).rejects.toThrow(/entradas.json/);
  });
});

describe('bitácora (T8.4, regla E5)', () => {
  let dir;
  let libro;
  let entradas;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'excel-bitacora-'));
    libro = join(dir, 'libro.xlsx');
    entradas = join(dir, 'entradas.json');
    writeFileSync(entradas, JSON.stringify(ENTRADAS));
    await crearLibro(libro);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('exige un actor: sin actor no se escribe nada', async () => {
    const antes = readFileSync(libro);
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E7', valor: 'Completada' }], {}),
    ).rejects.toThrow(/actor/);
    expect(readFileSync(libro).equals(antes)).toBe(true);
  });

  it('crea la hoja Bitácora y registra quién, qué celda, valor anterior y nuevo', async () => {
    await escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E6', valor: 'Completada' }], OPT);
    const wb = await leer(libro);
    const bit = wb.getWorksheet('Bitácora');
    expect(bit).toBeDefined();
    expect(bit.getRow(1).values.slice(1)).toEqual(['Fecha', 'Actor', 'Hoja', 'Celda', 'Anterior', 'Nuevo']);
    const fila = bit.getRow(2).values.slice(1);
    expect(fila[1]).toBe('agente-test');
    expect(fila[2]).toBe('Registro');
    expect(fila[3]).toBe('E6');
    expect(fila[4]).toBe('Pendiente');
    expect(fila[5]).toBe('Completada');
  });

  it('agrega una fila por cada cambio, sin borrar las anteriores', async () => {
    await escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E6', valor: 'En curso' }], OPT);
    await escribirEntradas(libro, entradas, [
      { hoja: 'Registro', celda: 'E6', valor: 'Completada' },
      { hoja: 'Personas', celda: 'B5', valor: 'Nombre 01' },
    ], { actor: 'otro-agente' });
    const bit = (await leer(libro)).getWorksheet('Bitácora');
    expect(bit.rowCount).toBe(4);
    expect(bit.getRow(4).values.slice(1)[1]).toBe('otro-agente');
    expect(bit.getRow(3).values.slice(1)[5]).toBe('Completada');
  });

  it('un fallo de validación no deja filas en la bitácora', async () => {
    await expect(
      escribirEntradas(libro, entradas, [{ hoja: 'Personas', celda: 'A5', valor: 'XX' }], OPT),
    ).rejects.toThrow();
    const wb = await leer(libro);
    expect(wb.getWorksheet('Bitácora')).toBeUndefined();
  });
});
