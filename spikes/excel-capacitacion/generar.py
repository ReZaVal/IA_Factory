"""Spike: libro de Excel para seguir un plan anual de capacitación.

Genera plan_capacitacion.xlsx con:
  - Leyenda:             qué celdas llenar y qué significa cada estado.
  - Personas:            12 personas (entrada).
  - Capacitaciones:      catálogo de cursos (entrada).
  - Registro:            una fila por persona x capacitación (entrada: Estado, Fecha, Calificación).
  - Por capacitación:    resumen con fórmulas (COUNTIFS / AVERAGEIFS).
  - Por persona:         resumen con fórmulas.

Todo el resumen son fórmulas vivas sobre Registro; no hay valores calculados en Python.
"""
import sys
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

FUENTE = "Arial"
N_PERSONAS = 12
CAPACITACIONES = [
    ("C01", "Seguridad y salud en el trabajo", "T1", 8, "Sí"),
    ("C02", "Ofimática avanzada (Excel)", "T1", 12, "No"),
    ("C03", "Atención al cliente", "T2", 6, "No"),
    ("C04", "Liderazgo de equipos", "T2", 10, "No"),
    ("C05", "Ética y cumplimiento", "T3", 4, "Sí"),
    ("C06", "Primeros auxilios", "T4", 6, "Sí"),
]
ESTADOS = ["Pendiente", "En curso", "Completada", "No aplica"]

FILA_ENC = 4          # fila de encabezados en todas las hojas tabulares
FILA_DATOS = 5        # primera fila de datos

AZUL = "0000FF"       # entradas (fuente azul)
NEGRO = "000000"      # fórmulas
GRIS_ENC = "D9E1F2"
AMARILLO = "FFFF00"   # celdas que el usuario debe llenar

borde = Border(*(Side(style="thin", color="BFBFBF"),) * 4)


def fuente(color=NEGRO, negrita=False, tam=10):
    return Font(name=FUENTE, color=color, bold=negrita, size=tam)


def encabezado(ws, fila, columnas):
    for i, texto in enumerate(columnas, start=1):
        c = ws.cell(row=fila, column=i, value=texto)
        c.font = fuente(negrita=True)
        c.fill = PatternFill("solid", fgColor=GRIS_ENC)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = borde


def titulo(ws, texto, subtitulo):
    ws["A1"] = texto
    ws["A1"].font = fuente(negrita=True, tam=14)
    ws["A2"] = subtitulo
    ws["A2"].font = fuente(color="595959", tam=9)


def anchos(ws, lista):
    for i, w in enumerate(lista, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w


def hoja_leyenda(wb):
    ws = wb.active
    ws.title = "Leyenda"
    titulo(ws, "Plan anual de capacitación: seguimiento",
           "Libro generado por IA Factory (spike). Llena solo las celdas amarillas.")
    lineas = [
        ("Qué llenar", None),
        ("Personas", "Nombre, área y cargo de cada persona (hoja Personas, columnas B:D)."),
        ("Capacitaciones", "Nombre, trimestre, horas y si es obligatoria (hoja Capacitaciones, columnas B:E)."),
        ("Registro", "Por cada persona y capacitación: Estado (lista), Fecha completada y Calificación 0-100 (columnas E:G)."),
        ("", None),
        ("Estados válidos", None),
        ("Pendiente", "Asignada y sin empezar. Cuenta como asignada y no completada."),
        ("En curso", "Asignada y en proceso. Cuenta como asignada y no completada."),
        ("Completada", "Terminada. Cuenta como completada; su calificación entra al promedio."),
        ("No aplica", "La persona no debe tomar esta capacitación. No cuenta como asignada."),
        ("Vacío", "Igual que Pendiente: cuenta como asignada hasta que se llene."),
        ("", None),
        ("Supuestos", None),
        ("Calificación", "Escala 0 a 100. Solo se promedia para estado Completada."),
        ("Capacidad fija", "El libro tiene 12 personas (P01-P12) y 6 capacitaciones (C01-C06). Para cambiar la cantidad hay que ajustar el generador."),
        ("Hojas de resumen", "Por capacitación y por persona se calculan solas a partir de Registro. No escribas en ellas."),
    ]
    fila = FILA_DATOS
    for etiqueta, texto in lineas:
        ws.cell(row=fila, column=1, value=etiqueta)
        if texto is None:
            ws.cell(row=fila, column=1).font = fuente(negrita=True)
        else:
            ws.cell(row=fila, column=1).font = fuente()
            ws.cell(row=fila, column=2, value=texto).font = fuente()
            ws.cell(row=fila, column=2).alignment = Alignment(wrap_text=True, vertical="top")
        fila += 1
    anchos(ws, [22, 95])


def hoja_personas(wb):
    ws = wb.create_sheet("Personas")
    titulo(ws, "Personas", "Entrada: edita nombre, área y cargo. El ID (P01-P12) no cambia.")
    encabezado(ws, FILA_ENC, ["ID", "Nombre", "Área", "Cargo"])
    for i in range(N_PERSONAS):
        f = FILA_DATOS + i
        ws.cell(row=f, column=1, value=f"P{i + 1:02d}").font = fuente()
        for col in (2, 3, 4):
            c = ws.cell(row=f, column=col)
            c.font = fuente(color=AZUL)
            c.fill = PatternFill("solid", fgColor=AMARILLO)
            c.border = borde
    anchos(ws, [8, 28, 22, 28])
    ws.freeze_panes = f"A{FILA_DATOS}"


def hoja_capacitaciones(wb):
    ws = wb.create_sheet("Capacitaciones")
    titulo(ws, "Capacitaciones", "Entrada: catálogo del plan anual. El ID (C01-C06) no cambia.")
    encabezado(ws, FILA_ENC, ["ID", "Nombre", "Trimestre", "Horas", "Obligatoria"])
    for i, (cid, nombre, trim, horas, oblig) in enumerate(CAPACITACIONES):
        f = FILA_DATOS + i
        ws.cell(row=f, column=1, value=cid).font = fuente()
        valores = [nombre, trim, horas, oblig]
        for j, v in enumerate(valores, start=2):
            c = ws.cell(row=f, column=j, value=v)
            c.font = fuente(color=AZUL)
            c.fill = PatternFill("solid", fgColor=AMARILLO)
            c.border = borde
    anchos(ws, [8, 36, 12, 10, 14])
    ws.freeze_panes = f"A{FILA_DATOS}"


def hoja_registro(wb):
    """Una fila por persona x capacitación. Es la única fuente de verdad."""
    ws = wb.create_sheet("Registro")
    titulo(ws, "Registro persona x capacitación",
           "Entrada: Estado, Fecha completada y Calificación (columnas amarillas). Lo demás se calcula.")
    columnas = ["ID persona", "Persona", "ID capacitación", "Capacitación",
                "Estado", "Fecha completada", "Calificación (0-100)", "Asignada", "Completada"]
    encabezado(ws, FILA_ENC, columnas)

    n_personas = N_PERSONAS
    n_cap = len(CAPACITACIONES)
    ultima = FILA_DATOS + n_personas * n_cap - 1
    p_fin, c_fin = FILA_DATOS + n_personas - 1, FILA_DATOS + n_cap - 1

    f = FILA_DATOS
    for i in range(n_personas):
        for cid, *_ in CAPACITACIONES:
            ws.cell(row=f, column=1, value=f"P{i + 1:02d}").font = fuente()
            ws.cell(row=f, column=2,
                    value=f"=INDEX(Personas!$B${FILA_DATOS}:$B${p_fin},MATCH(A{f},Personas!$A${FILA_DATOS}:$A${p_fin},0))&\"\"")
            ws.cell(row=f, column=3, value=cid).font = fuente()
            ws.cell(row=f, column=4,
                    value=f"=INDEX(Capacitaciones!$B${FILA_DATOS}:$B${c_fin},MATCH(C{f},Capacitaciones!$A${FILA_DATOS}:$A${c_fin},0))&\"\"")
            for col in (5, 6, 7):
                c = ws.cell(row=f, column=col)
                c.font = fuente(color=AZUL)
                c.fill = PatternFill("solid", fgColor=AMARILLO)
            ws.cell(row=f, column=6).number_format = "dd/mm/yyyy"
            ws.cell(row=f, column=7).number_format = "0.0"
            ws.cell(row=f, column=8, value=f'=IF(E{f}="No aplica",0,1)').font = fuente()
            ws.cell(row=f, column=9, value=f'=IF(E{f}="Completada",1,0)').font = fuente()
            for col in range(1, 10):
                ws.cell(row=f, column=col).border = borde
            f += 1

    dv_estado = DataValidation(type="list", formula1='"' + ",".join(ESTADOS) + '"', allow_blank=True)
    dv_estado.error = "Elige Pendiente, En curso, Completada o No aplica."
    dv_estado.errorTitle = "Estado no válido"
    dv_calif = DataValidation(type="decimal", operator="between", formula1="0", formula2="100", allow_blank=True)
    dv_calif.error = "La calificación va de 0 a 100."
    dv_calif.errorTitle = "Calificación no válida"
    dv_fecha = DataValidation(type="date", operator="greaterThan", formula1="36526", allow_blank=True)
    for dv in (dv_estado, dv_calif, dv_fecha):
        ws.add_data_validation(dv)
    dv_estado.add(f"E{FILA_DATOS}:E{ultima}")
    dv_calif.add(f"G{FILA_DATOS}:G{ultima}")
    dv_fecha.add(f"F{FILA_DATOS}:F{ultima}")

    anchos(ws, [11, 26, 14, 34, 14, 16, 18, 10, 12])
    ws.freeze_panes = f"A{FILA_DATOS}"
    ws.auto_filter.ref = f"A{FILA_ENC}:I{ultima}"


def rango(col):
    """Rango absoluto de una columna de Registro con sus datos."""
    ultima = FILA_DATOS + N_PERSONAS * len(CAPACITACIONES) - 1
    return f"Registro!${col}${FILA_DATOS}:${col}${ultima}"


def hoja_resumen(wb, nombre, titulo_txt, cols_clave, ids, etiqueta_fuente, clave_col):
    """Resumen con fórmulas. clave_col = columna de Registro que se busca (A = persona, C = capacitación)."""
    ws = wb.create_sheet(nombre)
    titulo(ws, titulo_txt, "Calculado a partir de Registro. No escribas en esta hoja.")
    encabezado(ws, FILA_ENC, cols_clave)
    clave_reg = rango(clave_col)
    estado, asig, comp = rango("E"), rango("H"), rango("I")
    calif = rango("G")
    n = len(ids)
    fin = FILA_DATOS + n - 1
    for i, (cid, nombre_txt) in enumerate(ids):
        f = FILA_DATOS + i
        ws.cell(row=f, column=1, value=cid).font = fuente()
        ws.cell(row=f, column=2, value=nombre_txt).font = fuente()
        ws.cell(row=f, column=3, value=f"=SUMIFS({asig},{clave_reg},A{f})")
        ws.cell(row=f, column=4, value=f'=COUNTIFS({clave_reg},A{f},{estado},"En curso")')
        ws.cell(row=f, column=5, value=f"=SUMIFS({comp},{clave_reg},A{f})")
        ws.cell(row=f, column=6, value=f"=IF(C{f}=0,0,E{f}/C{f})")
        ws.cell(row=f, column=6).number_format = "0.0%"
        ws.cell(row=f, column=7, value=f'=IFERROR(AVERAGEIFS({calif},{clave_reg},A{f},{estado},"Completada"),"")')
        ws.cell(row=f, column=7).number_format = "0.0"
        for col in range(1, len(cols_clave) + 1):
            ws.cell(row=f, column=col).border = borde
            if col >= 3:
                ws.cell(row=f, column=col).font = fuente()

    t = fin + 1
    ws.cell(row=t, column=2, value="Total").font = fuente(negrita=True)
    ws.cell(row=t, column=3, value=f"=SUM(C{FILA_DATOS}:C{fin})")
    ws.cell(row=t, column=4, value=f"=SUM(D{FILA_DATOS}:D{fin})")
    ws.cell(row=t, column=5, value=f"=SUM(E{FILA_DATOS}:E{fin})")
    ws.cell(row=t, column=6, value=f"=IF(C{t}=0,0,E{t}/C{t})")
    ws.cell(row=t, column=6).number_format = "0.0%"
    ws.cell(row=t, column=7, value=f'=IFERROR(AVERAGEIFS({calif},{estado},"Completada"),"")')
    ws.cell(row=t, column=7).number_format = "0.0"
    for col in range(3, 8):
        ws.cell(row=t, column=col).font = fuente(negrita=True)
    anchos(ws, [8, 34, 12, 12, 12, 14, 16])
    ws.freeze_panes = f"A{FILA_DATOS}"
    return ws


def construir(ruta_salida):
    wb = Workbook()
    hoja_leyenda(wb)
    hoja_personas(wb)
    hoja_capacitaciones(wb)
    hoja_registro(wb)
    cols_cap = ["ID", "Capacitación", "Asignadas", "En curso", "Completadas", "% completado", "Calificación promedio"]
    ids_cap = [(cid, nombre) for cid, nombre, *_ in CAPACITACIONES]
    hoja_resumen(wb, "Por capacitación", "Resultados por capacitación", cols_cap, ids_cap,
                 "Capacitaciones", "C")
    cols_per = ["ID", "Persona", "Asignadas", "En curso", "Completadas", "% completado", "Calificación promedio"]
    ids_per = [(f"P{i + 1:02d}", f"Persona {i + 1:02d}") for i in range(N_PERSONAS)]
    hoja_resumen(wb, "Por persona", "Resultados por persona", cols_per, ids_per, "Personas", "A")
    for ws in wb.worksheets:
        ws.sheet_view.showGridLines = False
    wb.save(ruta_salida)
    return ruta_salida


if __name__ == "__main__":
    destino = sys.argv[1] if len(sys.argv) > 1 else "plan_capacitacion.xlsx"
    print(construir(destino))
