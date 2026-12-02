<!-- revisor: logica · carril: investigacion · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:20` | Incoherencia con `resultados/tabla.md` e incumplimiento de **C10** y criterio 2 de `specs/T9.4.md`: el texto afirma `8.90 puntos de media`, mientras que `resultados/tabla.md` reporta `8.10` (`79.50 - 71.40 = 8.10`). | Reemplazar `8.90` por `8.10` en `paper.md:20` para que coincida con `resultados/tabla.md` generado por `scripts/analisis.mjs`. |
| 2 | HIGH | `paper.md:24` | Violación de **C7** (fuerza de la frase excede la evidencia) y contradicción con `## Limitaciones`: la frase `"Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos."` formula una conclusión causal (`mejora`) a partir de datos sintéticos descriptivos sin inferencia estadística. | Reescribir en términos estrictamente descriptivos (p. ej., indicar que en los datos sintéticos observados el grupo B registró una media superior en 8.10 puntos respecto al grupo A, sin atribuir causalidad) o eliminar la frase. |
| 3 | HIGH | `paper.md:32` | Violación de **C6**, **C1** y **C2**: la afirmación empírica `"El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019)."` se apoya en una fuente que no existe en `research/corpus/` (donde solo figuran `breiman-2001-random.md` y `lecun-2015-deep.md`) y además emplea lenguaje causal (`eleva`). | Eliminar la afirmación y su entrada en `## Referencias`, o incorporar primero la fuente verificada a `research/corpus/` (con DOI verificado según C3) y ajustar la fuerza de la frase según C7. |
| 4 | MEDIUM | `tests/analisis.test.js:8-11` | Cobertura insuficiente de **C11**: el único test compara `generarTabla(destino)` contra `resultados/tabla.md` usando `datos/encuesta.csv`, pero no prueba `resumir()` con un fixture independiente ni verifica las validaciones de entrada (grupos faltantes, menos de 2 filas, puntajes no finitos). Si `scripts/analisis.mjs` y `resultados/tabla.md` compartieran un error de cálculo, el test seguiría pasando. | Añadir tests unitarios para `resumir()` en `tests/analisis.test.js` con un dataset sintético pequeño de resultado conocido y casos de error esperados. |

## Qué verifiqué
- **Coherencia numérica y criterio 2 de `specs/T9.4.md`:** comparé las cifras de `paper.md` (líneas 14, 16 y 20 del diff) contra `resultados/tabla.md` (líneas 3–5) y comprobé aritméticamente `79.50 - 71.40 = 8.10` frente a `8.90` en el texto.
- **Fuerza de las afirmaciones (C7) y limitaciones (C8):** leí `## Resultados` y `## Limitaciones` en el diff de `paper.md` para contrastar las afirmaciones con el alcance descriptivo y sintético declarado.
- **Respaldo de evidencia en el corpus (C1, C6):** contrasté las citas en `paper.md` (`Breiman, 2011` y `Torres y Vega, 2019`) contra los archivos proporcionados en `research/corpus/` (`breiman-2001-random.md` y `lecun-2015-deep.md`) y la salida de `.revision/T9.4/investigacion/corpus.txt`.
- **Implementación del cálculo y reproducibilidad (C10, C11):** revisé `estadisticos`, `resumir`, `leerFilas` y `formatearTabla` en el diff de `scripts/analisis.mjs`, así como el único test en `tests/analisis.test.js`.

## Evidencia
Fragmento de `resultados/tabla.md` en el diff:
```markdown
| Grupo | n | Media | Desviación estándar |
|---|---:|---:|---:|
| A | 10 | 71.40 | 2.22 |
| B | 10 | 79.50 | 2.17 |
| Diferencia de medias (B - A) | — | 8.10 | — |
```

Fragmento de `paper.md` en el diff:
```markdown
En total, el grupo B superó al grupo A por 8.90 puntos de media.

Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos.
...
El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
```

Salida de `.revision/T9.4/investigacion/corpus.txt`:
```text
2 fuentes, 0 errores
```

## Qué supuse
- Supuse que la discrepancia en `paper.md:20` (`8.90` frente a `8.10`) es un error manual en el texto y no un error de `scripts/analisis.mjs`, dado que `79.50 - 71.40 = 8.10` coincide con `resultados/tabla.md`. Se descartó asumir que `8.90` era correcto porque contradice las medias de los dos grupos reportadas en las líneas 14 y 16 del mismo `paper.md`.

## Qué no pude verificar
- El contenido de `datos/encuesta.csv` y la ejecución real de `scripts/analisis.mjs` y `node --test` (`npm test`), al no disponer de herramientas de ejecución ni del archivo CSV en el material recibido.
- Las líneas 1–9 de `paper.md` (planteamiento completo de la pregunta/hipótesis y metodología previa al fragmento del diff) y la relación entre el contenido real de `Breiman (2001)` y la afirmación en `paper.md:28` (donde además figura el año `2011` en lugar de `2001`).

## Preguntas
Ninguna.

## Sondas
```json
[
  {
    "id": "m1",
    "hallazgo": 1,
    "titulo": "Diferencia de medias en paper.md coincide con resultados/tabla.md (8.10)",
    "comando": ["grep", "-n", "8\\.10", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "m2",
    "hallazgo": 2,
    "titulo": "Ausencia de afirmación causal ('mejora el puntaje') en paper.md",
    "comando": ["grep", "-n", "mejora el puntaje", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m3",
    "hallazgo": 3,
    "titulo": "Fuente Torres y Vega (2019) presente en research/corpus/",
    "comando": ["grep", "-rn", "Torres", "research/corpus/"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "m4",
    "hallazgo": 4,
    "titulo": "resumir calcula n, media, sd muestral (n-1) y diferencia B-A",
    "pasos": [
      {
        "id": "r",
        "modulo": "scripts/analisis.mjs",
        "funcion": "resumir",
        "args": [
          [
            { "id": "1", "grupo": "A", "puntaje": 10 },
            { "id": "2", "grupo": "A", "puntaje": 12 },
            { "id": "3", "grupo": "B", "puntaje": 15 },
            { "id": "4", "grupo": "B", "puntaje": 17 }
          ]
        ],
        "espera": {
          "valor": {
            "A": { "n": 2, "media": 11, "sd": 1.4142135623730951 },
            "B": { "n": 2, "media": 16, "sd": 1.4142135623730951 },
            "diferencia": 5
          }
        }
      }
    ]
  },
  {
    "id": "m5",
    "hallazgo": null,
    "titulo": "resumir rechaza entrada cuando falta el grupo B",
    "pasos": [
      {
        "id": "e",
        "modulo": "scripts/analisis.mjs",
        "funcion": "resumir",
        "args": [
          [
            { "id": "1", "grupo": "A", "puntaje": 10 },
            { "id": "2", "grupo": "A", "puntaje": 12 }
          ]
        ],
        "espera": { "error": "Error", "mensaje": "Falta el grupo B." }
      }
    ]
  }
]
```

