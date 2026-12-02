<!-- revisor: logica · carril: investigacion · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:20` | Incoherencia entre texto y tabla e incumplimiento de **C10** y `dominio-investigacion.md` (§4): el texto afirma `"por 8.90 puntos de media"`, mientras que `resultados/tabla.md` (y la resta `79.50 - 71.40`) indica `8.10`. | Reemplazar `8.90` por `8.10` para que coincida con la salida de `scripts/analisis.mjs` en `resultados/tabla.md`. |
| 2 | HIGH | `paper.md:24` | Violación de **C7** (fuerza de la frase) y contradicción con `## Limitaciones`: `"Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos."` hace una afirmación causal (`mejora`) a partir de un análisis puramente descriptivo sin inferencia estadística, además de introducir un supuesto `"método de estudio"` no respaldado en los datos ni en el corpus (**C6**). | Reescribir en términos estrictamente descriptivos (p. ej., señalar que en la muestra sintética observada el grupo B obtuvo una media mayor que el grupo A, sin atribuir causalidad) o eliminar la frase. |
| 3 | HIGH | `paper.md:32` | Violación de **C6** y **C7**: `"El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019)."` realiza una afirmación empírica causal respaldada únicamente por una fuente (`Torres y Vega, 2019`) que no existe en `research/corpus/` (`.revision/T9.4/investigacion/corpus.txt` reporta solo 2 fuentes). | Eliminar la afirmación o agregar primero la fuente verificada a `research/corpus/` y ajustar la fuerza de la frase a la evidencia disponible. |
| 4 | MEDIUM | `tests/analisis.test.js:8-11` | Cobertura de prueba incompleta respecto a **C11**: el único test compara `generarTabla()` contra `resultados/tabla.md` ya versionado, pero no prueba `resumir()` con fixtures sintéticos conocidos para verificar el cálculo de `n`, `media`, desviación estándar muestral (`n - 1`) y `diferencia`, ni los casos de error/validación. | Añadir tests unitarios para `resumir()` en `tests/analisis.test.js` con entradas sintéticas de resultado exacto conocido y casos inválidos. |

## Qué verifiqué
- **Cumplimiento de la spec (T9.4)**: Contrasté los criterios de aceptación 1 y 2 con `scripts/analisis.mjs`, `resultados/tabla.md` y `paper.md` en el diff. El criterio 2 se cumple parcialmente (informa `n`, media y desviación estándar de A y B, pero la diferencia de medias en `paper.md:20` es `8.90` en lugar de `8.10`).
- **Coherencia numérica y reproducibilidad (C10, C11)**: Revisé las fórmulas de `estadisticos()`, `resumir()` y `formatearTabla()` en `scripts/analisis.mjs` frente a las cifras de `resultados/tabla.md` y `paper.md`. Verifiqué que `resumir()` calcula desviación estándar muestral (`n - 1`) y `diferencia = B.media - A.media`, pero `paper.md:20` no coincide con `resultados/tabla.md`.
- **Fuerza de las afirmaciones y respaldo (C6, C7, C8)**: Leí cada oración añadida en `## Resultados` de `paper.md` frente a `## Limitaciones` y a las dos fuentes listadas en `research/corpus/` (`breiman-2001-random.md` y `lecun-2015-deep.md`).
- **Metodología previa a resultados (C9)**: Verifiqué en el contexto del diff de `paper.md` que la descripción del análisis descriptivo precede a `## Resultados` y que `## Limitaciones` declara explícitamente la ausencia de inferencia estadística y conclusiones causales.

## Evidencia

```markdown
<!-- paper.md (diff) -->
+El grupo A (n = 10) tuvo una media de 71.40 puntos, con una desviación estándar de 2.22.
+El grupo B (n = 10) tuvo una media de 79.50 puntos, con una desviación estándar de 2.17.
+En total, el grupo B superó al grupo A por 8.90 puntos de media.
+Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos.
+La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
+El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
```

```markdown
<!-- resultados/tabla.md (diff) -->
| Grupo | n | Media | Desviación estándar |
|---|---:|---:|---:|
| A | 10 | 71.40 | 2.22 |
| B | 10 | 79.50 | 2.17 |
| Diferencia de medias (B - A) | — | 8.10 | — |
```

```text
<!-- .revision/T9.4/investigacion/corpus.txt -->
2 fuentes, 0 errores
```

## Qué supuse
- Supuse que `datos/encuesta.csv` contiene exactamente los datos que producen `71.40`, `2.22`, `79.50`, `2.17` y `8.10` en `resultados/tabla.md` al ejecutar `scripts/analisis.mjs`, ya que el archivo CSV no forma parte del diff.

## Qué no pude verificar
- La ejecución real de `node --test` y `node scripts/analisis.mjs` sobre `datos/encuesta.csv` (no dispongo de herramientas de ejecución ni del contenido de `datos/encuesta.csv`).
- Las líneas 1–9 de `paper.md` (pregunta o hipótesis completa al inicio del documento), por estar fuera del contexto del diff.

## Preguntas
Ninguna.

## Sondas
```json
[
  {
    "id": "m1",
    "hallazgo": 1,
    "titulo": "Cifra errónea 8.90 en paper.md frente a 8.10 en tabla.md",
    "comando": ["grep", "-Fq", "8.90", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m2",
    "hallazgo": 2,
    "titulo": "Afirmación causal sin respaldo en Resultados",
    "comando": ["grep", "-Fq", "mejora el puntaje", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m3",
    "hallazgo": 3,
    "titulo": "Afirmación empírica con fuente ausente del corpus (Torres)",
    "comando": ["grep", "-Fq", "Torres", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m4",
    "hallazgo": 4,
    "titulo": "Test unitario directo de resumir() en tests/analisis.test.js",
    "comando": ["grep", "-Fq", "resumir", "tests/analisis.test.js"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "m5",
    "hallazgo": null,
    "titulo": "Cálculo exacto de n, media, sd muestral (n-1) y diferencia en resumir()",
    "pasos": [
      {
        "id": "calc",
        "modulo": "scripts/analisis.mjs",
        "funcion": "resumir",
        "args": [[
          { "id": "1", "grupo": "A", "puntaje": 0 },
          { "id": "2", "grupo": "A", "puntaje": 2 },
          { "id": "3", "grupo": "A", "puntaje": 4 },
          { "id": "4", "grupo": "B", "puntaje": 4 },
          { "id": "5", "grupo": "B", "puntaje": 6 },
          { "id": "6", "grupo": "B", "puntaje": 8 }
        ]],
        "espera": {
          "valor": {
            "A": { "n": 3, "media": 2, "sd": 2 },
            "B": { "n": 3, "media": 6, "sd": 2 },
            "diferencia": 4
          }
        }
      }
    ]
  }
]
```

