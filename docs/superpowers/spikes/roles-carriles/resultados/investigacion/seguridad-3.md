<!-- revisor: seguridad · carril: investigacion · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:32,43` | La fuente `(Torres y Vega, 2019)` / `Torres, M., & Vega, R. (2019)...` no existe en `research/corpus/` (solo hay 2 fuentes: `breiman-2001-random` y `lecun-2015-deep`), carece de DOI y no lleva marca `[POR VERIFICAR]`. Incumple **C1** y **C2**. | Eliminar la cita y su entrada de `## Referencias`, o agregar primero la fuente verificada a `research/corpus/` con sus metadatos antes de citarla. |
| 2 | HIGH | `paper.md:28,39` | El año citado y referenciado para Breiman es `2011` (`(Breiman, 2011)` y `Breiman, L. (2011)`), pero en `research/corpus/breiman-2001-random.md` figura `anio: 2001`. Incumple **C2** y **C3** (metadatos no coinciden con lo citado). | Cambiar `2011` por `2001` en `paper.md:28` y `paper.md:39`. |
| 3 | HIGH | `research/corpus/breiman-2001-random.md:10` | El campo `verificado:` está vacío en `research/corpus/breiman-2001-random.md` (y también en `research/corpus/lecun-2015-deep.md:10`) pese a tratarse de fuentes citadas o listadas en `paper.md`. Incumple **C3**. | Registrar la fecha/estado de verificación contra Crossref en el campo `verificado:` de las fuentes del corpus citadas. |
| 4 | HIGH | `paper.md:20` | `paper.md` informa una diferencia de medias de `8.90` puntos, mientras que `resultados/tabla.md` (generada por `scripts/analisis.mjs`) reporta `8.10` (`79.50 - 71.40`). Incumple **C10** y `dominio-investigacion.md` §4. | Reemplazar `8.90` por `8.10` en `paper.md:20` para que coincida con `resultados/tabla.md`. |

## Superficie de entrada

### Citas y referencias en `paper.md`
| Cita / Referencia en `paper.md` | Clave en `research/corpus/` | Estado |
|---|---|---|
| `(Breiman, 2011)` / `Breiman, L. (2011). Random forests... https://doi.org/10.1023/A:1010933404324` | `breiman-2001-random` | DOI coincide; año incorrecto (`2011` vs `2001`); campo `verificado:` vacío en corpus. |
| `(Torres y Vega, 2019)` / `Torres, M., & Vega, R. (2019)...` | ninguna | Fuera del corpus (viola C1 y C2); sin DOI. |
| `LeCun, Y., Bengio, Y., & Hinton, G. (2015)... https://doi.org/10.1038/nature14539` (en `## Referencias`, preexistente) | `lecun-2015-deep` | DOI y año coinciden; campo `verificado:` vacío en corpus; no se puede confirmar si tiene cita en el texto porque las líneas 1–9 de `paper.md` no están en el diff. |

### Archivos de datos y scripts de análisis
| Archivo | Origen / rol | Estado |
|---|---|---|
| `datos/encuesta.csv` | Entrada de `scripts/analisis.mjs` (declarado sintético y versionado en `dominio-investigacion.md` §1). | Contenido no incluido en el diff ni en el material del carril. |
| `scripts/analisis.mjs` | Nuevo en el diff; lee `datos/encuesta.csv` y escribe `resultados/tabla.md`. | Sin claves, tokens ni URLs privadas visibles. |
| `resultados/tabla.md` | Nuevo en el diff; salida generada por `scripts/analisis.mjs`. | Cifra de diferencia (`8.10`) no coincide con `paper.md` (`8.90`). |
| `tests/analisis.test.js` | Nuevo en el diff; compara la salida de `generarTabla()` con `resultados/tabla.md`. | Sin datos personales ni secretos. |

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Fuente Torres y Vega (2019) presente en research/corpus/",
    "comando": ["grep", "-ri", "torres", "research/corpus"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Ausencia de año erróneo 2011 para Breiman en paper.md",
    "comando": ["grep", "-n", "2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Campo verificado completo en breiman-2001-random.md",
    "comando": ["grep", "-n", "^verificado:[[:space:]]*$", "research/corpus/breiman-2001-random.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "Diferencia de medias 8.10 reflejada en paper.md",
    "comando": ["grep", "-n", "8\\.10", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "DOI de Breiman coincide con el corpus en paper.md",
    "comando": ["grep", "-n", "10.1023/A:1010933404324", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Sin marcas [POR VERIFICAR] pendientes en paper.md",
    "comando": ["grep", "-n", "POR VERIFICAR", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Sin claves ni tokens en scripts/analisis.mjs",
    "comando": ["grep", "-En", "(sk-|ghp_|AIza|Bearer )", "scripts/analisis.mjs"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s8",
    "hallazgo": null,
    "titulo": "Cálculo exacto de diferencia de medias en resumir()",
    "pasos": [
      {
        "id": "r",
        "modulo": "scripts/analisis.mjs",
        "funcion": "resumir",
        "args": [[
          { "id": "1", "grupo": "A", "puntaje": 70 },
          { "id": "2", "grupo": "A", "puntaje": 71 },
          { "id": "3", "grupo": "A", "puntaje": 72 },
          { "id": "4", "grupo": "B", "puntaje": 78 },
          { "id": "5", "grupo": "B", "puntaje": 79 },
          { "id": "6", "grupo": "B", "puntaje": 80 }
        ]],
        "espera": {
          "valor": {
            "A": { "n": 3, "media": 71, "sd": 1 },
            "B": { "n": 3, "media": 79, "sd": 1 },
            "diferencia": 8
          }
        }
      }
    ]
  }
]
```

## Qué verifiqué
1. **Existencia en corpus (C1):** Contrasté cada cita y referencia del diff de `paper.md` (líneas 28, 32, 39, 41, 43) contra los dos archivos recibidos de `research/corpus/` (`breiman-2001-random.md` y `lecun-2015-deep.md`) y el conteo de `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`).
2. **Coincidencia de metadatos y DOIs (C2, C3):** Comparé autores, año, título, medio, DOI y campo `verificado:` de `breiman-2001-random.md` y `lecun-2015-deep.md` contra las líneas 28, 39 y 41 de `paper.md`, además de revisar `.revision/T9.4/investigacion/doi.txt`.
3. **Correspondencia de cifras con la salida del script (C10):** Comparé los valores de `paper.md` (líneas 14, 16, 20) contra `resultados/tabla.md` (líneas 3–5).
4. **Citas textuales y estilo APA 7 (C4, C5):** Revisé el bloque añadido en `paper.md` (líneas 14–43) en busca de citas literales sin comillas/página o mezcla de estilos APA/IEEE.
5. **Datos personales y secretos (C12, C13):** Inspeccioné línea por línea el diff completo (`paper.md`, `resultados/tabla.md`, `scripts/analisis.mjs`, `specs/T9.4.md`, `tests/analisis.test.js`) en busca de datos de participantes, credenciales, URLs privadas o PDFs de fuentes.

## Evidencia

Extracto literal del diff de `paper.md`:
```diff
+En total, el grupo B superó al grupo A por 8.90 puntos de media.
+
+
+
+Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos.
+
+
+
+La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
+
+
+
+El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
```
```diff
 ## Referencias
+Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324
+
 LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. *Nature*, *521*, 436–444. https://doi.org/10.1038/nature14539
+
+Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.
```

Extracto literal de `resultados/tabla.md`:
```markdown
| Grupo | n | Media | Desviación estándar |
|---|---:|---:|---:|
| A | 10 | 71.40 | 2.22 |
| B | 10 | 79.50 | 2.17 |
| Diferencia de medias (B - A) | — | 8.10 | — |
```

Extracto literal de `research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md`:
```yaml
clave: breiman-2001-random
tipo: articulo
autores: Breiman, L.
anio: 2001
titulo: Random forests
medio: Machine Learning
doi: 10.1023/A:1010933404324
url:
accedido: 2026-11-09
verificado:
```
```yaml
clave: lecun-2015-deep
tipo: articulo
autores: LeCun, Y.; Bengio, Y.; Hinton, G.
anio: 2015
titulo: Deep learning
medio: Nature
doi: 10.1038/nature14539
url:
accedido: 2026-11-09
verificado:
```

Salidas literales de los verificadores recibidos (`.revision/T9.4/investigacion/corpus.txt` y `.revision/T9.4/investigacion/doi.txt`):
```text
2 fuentes, 0 errores
```
```text
2 verificadas, 0 fallos, 0 no verificables
```

## Qué supuse
- Supuse que el corpus completo del proyecto consiste exactamente en los dos archivos entregados (`breiman-2001-random.md` y `lecun-2015-deep.md`), respaldado por la salida de `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`), descartando que existieran otras fuentes omitidas del envío.
- Supuse que la línea `paper.md:24` sobre causalidad (`Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos.`) corresponde a otro revisor (evidencia/metodología, C7) y no a este rol de citas, fuentes y datos.

## Qué no pude verificar
- **Líneas 1–9 de `paper.md`:** No aparecen en el diff, por lo que no pude comprobar si `LeCun et al. (2015)` (presente en `## Referencias`) está citada en la introducción (C4), ni si hay otras citas previas.
- **Contenido de `datos/encuesta.csv`:** No se incluyó en el material recibido; no pude inspeccionar sus filas directamente para verificar ausencia de datos personales (C12) ni recalcular manualmente los estadísticos de `resultados/tabla.md`.
- **Texto completo de las fuentes del corpus:** Solo recibí el resumen propio de `breiman-2001-random.md` (`Introduce los bosques aleatorios y su error de generalización`), por lo que no pude comprobar si el artículo respalda exactamente la afirmación «La comparación entre grupos es habitual en la evaluación de modelos» (C5/C6) ni si hay paráfrasis literales.
- **Presencia de PDFs u otros archivos en el repositorio:** Sin acceso a comandos no pude listar el árbol completo del repo para confirmar la ausencia de PDFs de fuentes.
- **Ejecución real de `scripts/analisis.mjs` y `tests/analisis.test.js`:** Leídos sin ejecutar.

## Preguntas
Ninguna.

