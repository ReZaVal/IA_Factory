// T8.5: instalación del carril excel y plantilla del libro sintético.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { crearLibroPlan } from '../skills/ia-factory/carriles/excel/revision/scripts/excel/plantilla.mjs';
import { escribirEntradas } from '../skills/ia-factory/carriles/excel/revision/scripts/excel/escribir.mjs';
import { validarEstructura } from '../skills/ia-factory/carriles/excel/revision/scripts/excel/validar.mjs';

const RAIZ = path.resolve(import.meta.dirname, '..');
const INSTALAR = path.join(RAIZ, 'instalar.sh');
const CARRIL = path.join(RAIZ, 'skills/ia-factory/carriles/excel');

describe('instalar.sh --carril excel (T8.5)', () => {
  let dir;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'excel-inst-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('copia constitución, herramientas, plantilla y archivos de proyecto', () => {
    execFileSync(INSTALAR, [dir, '--carril', 'excel'], { encoding: 'utf8' });
    for (const f of [
      'constitucion-excel.md',
      'scripts/excel/escribir.mjs',
      'scripts/excel/validar.mjs',
      'scripts/excel/recalcular.mjs',
      'scripts/excel/plantilla.mjs',
      'entradas.json',
      'esquema.json',
    ]) {
      expect(existsSync(path.join(dir, f)), f).toBe(true);
    }
  });

  it('no instala el módulo de revisión con agentes (el carril no usa Gemini)', () => {
    const salida = execFileSync(INSTALAR, [dir, '--carril', 'excel'], { encoding: 'utf8' });
    expect(existsSync(path.join(dir, 'scripts/revision'))).toBe(false);
    expect(existsSync(path.join(dir, 'revision.md'))).toBe(false);
    expect(salida).not.toMatch(/agy/);
  });

  it('indica cómo instalar la dependencia exceljs en el proyecto', () => {
    const salida = execFileSync(INSTALAR, [dir, '--carril', 'excel'], { encoding: 'utf8' });
    expect(salida).toMatch(/npm i -D exceljs/);
  });

  it('el esquema instalado describe la plantilla (mismas hojas y cuadres)', () => {
    execFileSync(INSTALAR, [dir, '--carril', 'excel'], { encoding: 'utf8' });
    const esquema = JSON.parse(readFileSync(path.join(dir, 'esquema.json'), 'utf8'));
    expect(Object.keys(esquema.hojas).sort()).toEqual(
      ['Capacitaciones', 'Personas', 'Por capacitación', 'Por persona', 'Registro'].sort(),
    );
    expect(esquema.cuadres.length).toBeGreaterThan(0);
  });
});

describe('plantilla del libro sintético (T8.5)', () => {
  let dir;
  let libro;

  beforeEach(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'excel-plan-'));
    libro = path.join(dir, 'plan.xlsx');
    await crearLibroPlan(libro);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('crea 12 personas, 6 capacitaciones y 72 registros con fórmulas en los resúmenes', async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(libro);
    expect(wb.getWorksheet('Personas').getCell('A16').value).toBe('P12');
    expect(wb.getWorksheet('Capacitaciones').getCell('A10').value).toBe('C06');
    expect(wb.getWorksheet('Registro').getCell('A76').value).toBe('P12');
    expect(wb.getWorksheet('Registro').getCell('C76').value).toBe('C06');
    expect(wb.getWorksheet('Por capacitación').getCell('C5').value.formula).toMatch(/SUMIFS/);
    expect(wb.getWorksheet('Por capacitación').getCell('C11').value.formula).toMatch(/SUM\(C5:C10\)/);
    expect(wb.getWorksheet('Por persona').getCell('C5').value.formula).toMatch(/SUMIFS/);
  });

  it('las celdas de entrada que declara entradas.json se pueden escribir con bitácora', async () => {
    const entradas = path.join(dir, 'entradas.json');
    writeFileSync(entradas, readFileSync(path.join(CARRIL, 'proyecto/entradas.json')));
    const r = await escribirEntradas(libro, entradas, [{ hoja: 'Registro', celda: 'E5', valor: 'Completada' }], {
      actor: 'test',
    });
    expect(r.escritas).toBe(1);
  });

  it.skipIf(!disponibleSoffice())('la plantilla recién creada pasa el gatekeeper con el esquema instalado', async () => {
    const esquema = path.join(dir, 'esquema.json');
    writeFileSync(esquema, readFileSync(path.join(CARRIL, 'proyecto/esquema.json')));
    const d = await validarEstructura(libro, esquema);
    expect(d.estado).toBe('APROBADO');
  });
});

function disponibleSoffice() {
  try {
    execFileSync('soffice', ['--version'], { stdio: 'ignore', timeout: 60000 });
    return true;
  } catch {
    return false;
  }
}
