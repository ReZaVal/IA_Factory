"""Verifica que las fórmulas del libro den los números correctos.

Llena Registro con un patrón determinista, evalúa las fórmulas con la librería
`formulas` (sin LibreOffice) y compara contra un cálculo independiente en Python.

Requiere: pip install formulas openpyxl
Uso: python verificar.py <ruta_libro_generado.xlsx>
"""
import shutil
import sys
import tempfile
from pathlib import Path

import formulas
import openpyxl

from generar import CAPACITACIONES, FILA_DATOS, N_PERSONAS

ESTADOS_PATRON = ["Pendiente", "En curso", "Completada", "Completada", "No aplica"]


def estado_de(i, j):
    return ESTADOS_PATRON[(i * 7 + j * 3) % len(ESTADOS_PATRON)]


def calif_de(i, j):
    return 60 + ((i * j) % 41)


def llenar(ruta):
    wb = openpyxl.load_workbook(ruta)
    ws = wb["Registro"]
    filas = []
    f = FILA_DATOS
    for i in range(N_PERSONAS):
        for j in range(len(CAPACITACIONES)):
            est = estado_de(i, j)
            ws.cell(row=f, column=5, value=est)
            if est == "Completada":
                ws.cell(row=f, column=6, value=45000 + f)
                ws.cell(row=f, column=7, value=calif_de(i, j))
            filas.append((i, j, est))
            f += 1
    wb.save(ruta)
    return filas


def esperado_por_capacitacion(filas):
    out = {}
    for j in range(len(CAPACITACIONES)):
        sel = [(i, e) for i, jj, e in filas if jj == j]
        asig = sum(1 for _, e in sel if e != "No aplica")
        curso = sum(1 for _, e in sel if e == "En curso")
        comp = [calif_de(i, j) for i, e in sel if e == "Completada"]
        out[j] = {
            "asig": asig,
            "curso": curso,
            "comp": len(comp),
            "pct": (len(comp) / asig) if asig else 0,
            "prom": (sum(comp) / len(comp)) if comp else None,
        }
    return out


def esperado_por_persona(filas):
    out = {}
    for i in range(N_PERSONAS):
        sel = [(j, e) for ii, j, e in filas if ii == i]
        asig = sum(1 for _, e in sel if e != "No aplica")
        curso = sum(1 for _, e in sel if e == "En curso")
        comp = [calif_de(i, j) for j, e in sel if e == "Completada"]
        out[i] = {
            "asig": asig,
            "curso": curso,
            "comp": len(comp),
            "pct": (len(comp) / asig) if asig else 0,
            "prom": (sum(comp) / len(comp)) if comp else None,
        }
    return out


def evaluar(ruta):
    """Devuelve {hoja: {celda: valor}} evaluando todas las fórmulas del libro."""
    modelo = formulas.ExcelModel().loads(ruta).finish()
    solucion = modelo.calculate()
    resultados = {}
    for clave, valor in solucion.items():
        nombre = str(clave)
        if "!" not in nombre:
            continue
        hoja, celda = nombre.rsplit("!", 1)
        hoja = hoja.split("]")[-1].strip("'")
        try:
            v = valor.value[0, 0]
        except AttributeError:
            v = valor
        resultados.setdefault(hoja.upper(), {})[celda.replace("$", "")] = v
    return resultados


def comparar(res, hoja, filas_esperadas, n_filas, etiqueta):
    errores = []
    datos = res.get(hoja.upper(), {})
    for k, esp in filas_esperadas.items():
        fila = FILA_DATOS + k
        obtenido = {
            "asig": datos.get(f"C{fila}"),
            "curso": datos.get(f"D{fila}"),
            "comp": datos.get(f"E{fila}"),
            "pct": datos.get(f"F{fila}"),
            "prom": datos.get(f"G{fila}"),
        }
        for campo in ("asig", "curso", "comp"):
            if float(obtenido[campo] or 0) != esp[campo]:
                errores.append(f"{etiqueta} fila {k}: {campo} = {obtenido[campo]}, esperado {esp[campo]}")
        if abs(float(obtenido["pct"] or 0) - esp["pct"]) > 1e-9:
            errores.append(f"{etiqueta} fila {k}: pct = {obtenido['pct']}, esperado {esp['pct']}")
        if esp["prom"] is None:
            if obtenido["prom"] not in ("", None):
                errores.append(f"{etiqueta} fila {k}: prom debía estar vacío, es {obtenido['prom']}")
        elif abs(float(obtenido["prom"]) - esp["prom"]) > 1e-9:
            errores.append(f"{etiqueta} fila {k}: prom = {obtenido['prom']}, esperado {esp['prom']}")
    return errores


def main(origen):
    with tempfile.TemporaryDirectory() as tmp:
        copia = Path(tmp) / "prueba.xlsx"
        shutil.copy(origen, copia)
        filas = llenar(copia)
        res = evaluar(str(copia))
        errores = []
        errores += comparar(res, "Por capacitación", esperado_por_capacitacion(filas),
                            len(CAPACITACIONES), "capacitación")
        errores += comparar(res, "Por persona", esperado_por_persona(filas),
                            N_PERSONAS, "persona")
        if errores:
            print("FALLO:")
            print("\n".join(errores))
            return 1
        print(f"OK: {len(filas)} registros, resúmenes por capacitación ({len(CAPACITACIONES)}) "
              f"y por persona ({N_PERSONAS}) coinciden con el cálculo independiente.")
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
