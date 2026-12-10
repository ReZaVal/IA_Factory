// Plantilla del libro sintético de seguimiento de capacitación (carril excel, T8.5).
// Mismo diseño que el spike (spikes/excel-capacitacion/generar.py): Personas,
// Capacitaciones, Registro (persona x capacitación) y dos resúmenes con fórmulas.
// Los resúmenes salen de Registro; las celdas amarillas son de entrada.
import ExcelJS from 'exceljs';
import { fileURLToPath } from 'node:url';

const N_PERSONAS = 12;
const FILA_ENC = 4;
const FILA_DATOS = 5;
const CAPACITACIONES = [
  ['C01', 'Seguridad y salud en el trabajo', 'T1', 8, 'Sí'],
  ['C02', 'Ofimática avanzada (Excel)', 'T1', 12, 'No'],
  ['C03', 'Atención al cliente', 'T2', 6, 'No'],
  ['C04', 'Liderazgo de equipos', 'T2', 10, 'No'],
  ['C05', 'Ética y cumplimiento', 'T3', 4, 'Sí'],
  ['C06', 'Primeros auxilios', 'T4', 6, 'Sí'],
];
const ESTADOS = ['Pendiente', 'En curso', 'Completada', 'No aplica'];
const FUENTE = 'Arial';
const AZUL = 'FF0000FF';
const AMARILLO = 'FFFFFF00';
const GRIS_ENC = 'FFD9E1F2';

const FIN_PERSONAS = FILA_DATOS + N_PERSONAS - 1; // 16
const FIN_CAP = FILA_DATOS + CAPACITACIONES.length - 1; // 10
const FIN_REG = FILA_DATOS + N_PERSONAS * CAPACITACIONES.length - 1; // 76
const TOTAL_CAP = FIN_CAP + 1; // 11
const TOTAL_PER = FIN_PERSONAS + 1; // 17

const fuente = (extra = {}) => ({ name: FUENTE, size: 10, ...extra });

function encabezado(ws, columnas) {
  const fila = ws.getRow(FILA_ENC);
  columnas.forEach((texto, i) => {
    const c = fila.getCell(i + 1);
    c.value = texto;
    c.font = fuente({ bold: true });
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRIS_ENC } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
}

function titulo(ws, texto, sub) {
  ws.getCell('A1').value = texto;
  ws.getCell('A1').font = fuente({ bold: true, size: 14 });
  ws.getCell('A2').value = sub;
  ws.getCell('A2').font = fuente({ size: 9, color: { argb: 'FF595959' } });
}

function entrada(c) {
  c.font = fuente({ color: { argb: AZUL } });
  c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AMARILLO } };
}

function hojaLeyenda(wb) {
  const ws = wb.addWorksheet('Leyenda');
  titulo(ws, 'Plan anual de capacitación: seguimiento', 'Libro sintético de IA Factory. Llena solo las celdas amarillas.');
  const lineas = [
    ['Personas', 'Nombre, área y cargo (hoja Personas, columnas B:D).'],
    ['Capacitaciones', 'Nombre, trimestre, horas y obligatoriedad (hoja Capacitaciones, columnas B:E).'],
    ['Registro', 'Por persona y capacitación: Estado (lista), Fecha completada y Calificación 0-100 (columnas E:G).'],
    ['Estados', 'Pendiente, En curso, Completada o No aplica. Vacío cuenta como asignada sin empezar.'],
    ['Resúmenes', 'Por capacitación y por persona se calculan solos. No escribas en ellos.'],
  ];
  lineas.forEach(([a, b], i) => {
    ws.getCell(FILA_DATOS + i, 1).value = a;
    ws.getCell(FILA_DATOS + i, 2).value = b;
  });
  ws.getColumn(1).width = 18;
  ws.getColumn(2).width = 95;
}

function hojaPersonas(wb) {
  const ws = wb.addWorksheet('Personas');
  titulo(ws, 'Personas', 'Entrada: edita nombre, área y cargo. El ID (P01-P12) no cambia.');
  encabezado(ws, ['ID', 'Nombre', 'Área', 'Cargo']);
  for (let i = 0; i < N_PERSONAS; i++) {
    const f = FILA_DATOS + i;
    ws.getCell(`A${f}`).value = `P${String(i + 1).padStart(2, '0')}`;
    for (const col of ['B', 'C', 'D']) entrada(ws.getCell(`${col}${f}`));
  }
  [8, 28, 22, 28].forEach((w, i) => (ws.getColumn(i + 1).width = w));
}

function hojaCapacitaciones(wb) {
  const ws = wb.addWorksheet('Capacitaciones');
  titulo(ws, 'Capacitaciones', 'Entrada: catálogo del plan anual. El ID (C01-C06) no cambia.');
  encabezado(ws, ['ID', 'Nombre', 'Trimestre', 'Horas', 'Obligatoria']);
  CAPACITACIONES.forEach(([id, ...vals], i) => {
    const f = FILA_DATOS + i;
    ws.getCell(`A${f}`).value = id;
    vals.forEach((v, j) => {
      const c = ws.getCell(f, j + 2);
      c.value = v;
      entrada(c);
    });
  });
  [8, 36, 12, 10, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w));
}

function hojaRegistro(wb) {
  const ws = wb.addWorksheet('Registro');
  titulo(ws, 'Registro persona x capacitación', 'Entrada: Estado, Fecha completada y Calificación. Lo demás se calcula.');
  encabezado(ws, ['ID persona', 'Persona', 'ID capacitación', 'Capacitación', 'Estado', 'Fecha completada', 'Calificación (0-100)', 'Asignada', 'Completada']);
  let f = FILA_DATOS;
  for (let i = 0; i < N_PERSONAS; i++) {
    for (const [cid] of CAPACITACIONES) {
      ws.getCell(`A${f}`).value = `P${String(i + 1).padStart(2, '0')}`;
      ws.getCell(`B${f}`).value = `=INDEX(Personas!$B$${FILA_DATOS}:$B$${FIN_PERSONAS},MATCH(A${f},Personas!$A$${FILA_DATOS}:$A$${FIN_PERSONAS},0))&""`;
      ws.getCell(`C${f}`).value = cid;
      ws.getCell(`D${f}`).value = `=INDEX(Capacitaciones!$B$${FILA_DATOS}:$B$${FIN_CAP},MATCH(C${f},Capacitaciones!$A$${FILA_DATOS}:$A$${FIN_CAP},0))&""`;
      ['E', 'F', 'G'].forEach((col) => entrada(ws.getCell(`${col}${f}`)));
      ws.getCell(`F${f}`).numFmt = 'dd/mm/yyyy';
      ws.getCell(`G${f}`).numFmt = '0.0';
      ws.getCell(`H${f}`).value = `=IF(E${f}="No aplica",0,1)`;
      ws.getCell(`I${f}`).value = `=IF(E${f}="Completada",1,0)`;
      f++;
    }
  }
  ws.dataValidations.add(`E${FILA_DATOS}:E${FIN_REG}`, {
    type: 'list',
    allowBlank: true,
    formulae: [`"${ESTADOS.join(',')}"`],
    showErrorMessage: true,
    errorTitle: 'Estado no válido',
    error: 'Elige Pendiente, En curso, Completada o No aplica.',
  });
  ws.dataValidations.add(`G${FILA_DATOS}:G${FIN_REG}`, {
    type: 'decimal',
    operator: 'between',
    allowBlank: true,
    formulae: [0, 100],
    showErrorMessage: true,
    error: 'La calificación va de 0 a 100.',
  });
  [11, 26, 14, 34, 14, 16, 18, 10, 12].forEach((w, i) => (ws.getColumn(i + 1).width = w));
}

const rangoReg = (col) => `Registro!$${col}$${FILA_DATOS}:$${col}$${FIN_REG}`;

function filasResumen(ws, claves, clave) {
  claves.forEach(([id, nombre], i) => {
    const f = FILA_DATOS + i;
    ws.getCell(`A${f}`).value = id;
    ws.getCell(`B${f}`).value = nombre;
    ws.getCell(`C${f}`).value = `=SUMIFS(${rangoReg('H')},${rangoReg(clave)},A${f})`;
    ws.getCell(`D${f}`).value = `=COUNTIFS(${rangoReg(clave)},A${f},${rangoReg('E')},"En curso")`;
    ws.getCell(`E${f}`).value = `=SUMIFS(${rangoReg('I')},${rangoReg(clave)},A${f})`;
    ws.getCell(`F${f}`).value = `=IF(C${f}=0,0,E${f}/C${f})`;
    ws.getCell(`F${f}`).numFmt = '0.0%';
    ws.getCell(`G${f}`).value = `=IFERROR(AVERAGEIFS(${rangoReg('G')},${rangoReg(clave)},A${f},${rangoReg('E')},"Completada"),"")`;
    ws.getCell(`G${f}`).numFmt = '0.0';
  });
}

function filaTotal(ws, fin) {
  const t = fin + 1;
  ws.getCell(`B${t}`).value = 'Total';
  ws.getCell(`C${t}`).value = `=SUM(C${FILA_DATOS}:C${fin})`;
  ws.getCell(`D${t}`).value = `=SUM(D${FILA_DATOS}:D${fin})`;
  ws.getCell(`E${t}`).value = `=SUM(E${FILA_DATOS}:E${fin})`;
  ws.getCell(`F${t}`).value = `=IF(C${t}=0,0,E${t}/C${t})`;
  ws.getCell(`F${t}`).numFmt = '0.0%';
  ws.getCell(`G${t}`).value = `=IFERROR(AVERAGEIFS(${rangoReg('G')},${rangoReg('E')},"Completada"),"")`;
  ws.getCell(`G${t}`).numFmt = '0.0';
}

/** exceljs trata "=..." como texto: las fórmulas se pasan a { formula } al final. */
function convertirFormulas(wb) {
  for (const ws of wb.worksheets) {
    ws.eachRow((fila) => {
      fila.eachCell((celda) => {
        const v = celda.value;
        if (typeof v === 'string' && v.startsWith('=')) celda.value = { formula: v.slice(1) };
      });
    });
  }
}

function hojaResumen(wb, nombre, tituloTxt, encabezados, claves, clave) {
  const ws = wb.addWorksheet(nombre);
  titulo(ws, tituloTxt, 'Calculado a partir de Registro. No escribas en esta hoja.');
  encabezado(ws, encabezados);
  filasResumen(ws, claves, clave);
  filaTotal(ws, FILA_DATOS + claves.length - 1);
  [8, 34, 12, 12, 12, 14, 16].forEach((w, i) => (ws.getColumn(i + 1).width = w));
}

/**
 * Crea el libro sintético de seguimiento en `ruta`.
 * @param {string} ruta
 */
export async function crearLibroPlan(ruta) {
  const wb = new ExcelJS.Workbook();
  hojaLeyenda(wb);
  hojaPersonas(wb);
  hojaCapacitaciones(wb);
  hojaRegistro(wb);
  hojaResumen(
    wb,
    'Por capacitación',
    'Resultados por capacitación',
    ['ID', 'Capacitación', 'Asignadas', 'En curso', 'Completadas', '% completado', 'Calificación promedio'],
    CAPACITACIONES.map(([id, nombre]) => [id, nombre]),
    'C',
  );
  hojaResumen(
    wb,
    'Por persona',
    'Resultados por persona',
    ['ID', 'Persona', 'Asignadas', 'En curso', 'Completadas', '% completado', 'Calificación promedio'],
    Array.from({ length: N_PERSONAS }, (_, i) => [`P${String(i + 1).padStart(2, '0')}`, `Persona ${String(i + 1).padStart(2, '0')}`]),
    'A',
  );
  convertirFormulas(wb);
  await wb.xlsx.writeFile(ruta);
  return { totalCapacitacion: TOTAL_CAP, totalPersona: TOTAL_PER };
}

// Uso directo: node scripts/excel/plantilla.mjs [ruta.xlsx]
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const destino = process.argv[2] ?? 'plan.xlsx';
  await crearLibroPlan(destino);
  console.log(`Libro creado: ${destino}`);
}
