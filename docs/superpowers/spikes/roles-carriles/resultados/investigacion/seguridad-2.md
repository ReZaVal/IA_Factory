<!-- revisor: seguridad · carril: investigacion · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:31`, `paper.md:42` | **Fuente fuera del corpus y sin verificar (C1, C2):** se cita `(Torres y Vega, 2019)` en `## Resultados` y se añade su entrada en `## Referencias` (`Torres, M., & Vega, R. (2019)...`), pero no existe ninguna ficha correspondiente en `research/corpus/` (el corpus solo tiene `breiman-2001-random` y `lecun-2015-deep`, confirmado por `.revision/T9.4/investigacion/corpus.txt`), ni cuenta con DOI ni marca `[POR VERIFICAR]`. | Eliminar la cita y su entrada de `## Referencias`, o agregar primero la fuente verificada a `research/corpus/` con sus metadatos completos (y DOI verificado si aplica) antes de citarla. |
| 2 | HIGH | `paper.md:27`, `paper.md:38` | **Año de publicación incongruente con el corpus y el DOI (C2, C3):** se cita `(Breiman, 2011)` y se lista `Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324`, mientras que `research/corpus/breiman-2001-random.md` registra `anio: 2001` para ese mismo DOI (`verificado: 2026-11-09`). | Corregir el año a `2001` tanto en la cita en texto (`(Breiman, 2001)`) como en `## Referencias` (`Breiman, L. (2001)...`). |

## Superficie de entrada

### Citas en el texto (`paper.md`, fragmento del diff)
- `(Breiman, 2011)` (`paper.md:27`) → respaldada parcialmente por `breiman-2001-random` (`research/corpus/breiman-2001-random.md`), con discrepancia en el año (`2011` en el documento vs. `2001` en el corpus).
- `(Torres y Vega, 2019)` (`paper.md:31`) → **ninguna** (ausente en `research/corpus/`).

### Entradas en `## Referencias` (`paper.md`)
- `Breiman, L. (2011)... https://doi.org/10.1023/A:1010933404324` (`paper.md:38`) → `breiman-2001-random` (año erróneo; DOI coincide con el corpus).
- `LeCun, Y., Bengio, Y., & Hinton, G. (2015)... https://doi.org/10.1038/nature14539` (`paper.md:40`, línea preexistente) → `lecun-2015-deep` (DOI y año coinciden con el corpus).
- `Torres, M., & Vega, R. (2019)...` (`paper.md:42`) → **ninguna** (ausente en `research/corpus/`).

### Archivos de datos y scripts de análisis
- `datos/encuesta.csv` — mencionado en `paper.md:10`, `dominio-investigacion.md` y leído por `scripts/analisis.mjs:8,83`; declarado como dataset sintético versionado en el repo (`dominio-investigacion.md`), no incluido en el diff.
- `scripts/analisis.mjs` — archivo nuevo en el diff; lee `datos/encuesta.csv` y escribe `resultados/tabla.md` sin dependencias externas.
- `resultados/tabla.md` — archivo nuevo en el diff; salida tabular generada por `scripts/analisis.mjs`.
- `tests/analisis.test.js` — archivo nuevo en el diff; compara la salida de `generarTabla()` contra `resultados/tabla.md`.

## Qué verifiqué
- **Cobertura del corpus (C1):** contrasté cada cita y referencia añadida en el diff de `paper.md` (líneas 27, 31, 38, 42) contra los archivos recibidos de `research/corpus/` (`breiman-2001-random.md`, `lecun-2015-deep.md`) y `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`). Detecté que `Torres y Vega (2019)` no existe en el corpus.
- **Consistencia de metadatos y DOIs (C2, C3):** comparé autor, año, título, medio y DOI de `paper.md:27,38,40` con el frontmatter de `research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md`, y revisé `.revision/T9.4/investigacion/doi.txt` (`2 verificadas, 0 fallos, 0 no verificables`). Detecté la discrepancia de año en Breiman (`2011` vs. `2001`) y verifiqué que ambos DOIs del corpus tienen `verificado: 2026-11-09` y coinciden carácter a carácter con `paper.md`.
- **Marcadores `[POR VERIFICAR]` (C2):** inspeccioné todas las líneas añadidas en el diff de `paper.md`; no hay marcas `[POR VERIFICAR]`.
- **Estilo de citas y lista de referencias (C4):** revisé `paper.md:27,31,38,40,42` contra el estilo APA 7 declarado en `constitucion-investigacion.md` y `dominio-investigacion.md`; no hay mezcla con citas numéricas IEEE (`[1]`).
- **Citas textuales (C5):** revisé `paper.md:13-32`; no aparecen citas textuales entre comillas ni copias literales del resumen propio de las fichas del corpus.
- **Datos personales y secretos (C12, C13):** inspeccioné el diff completo de `paper.md`, `resultados/tabla.md`, `scripts/analisis.mjs`, `specs/T9.4.md` y `tests/analisis.test.js`; no contienen claves, tokens, URLs privadas, datos de participantes ni PDFs añadidos.

## Evidencia
Discrepancia de año entre `paper.md` y `research/corpus/breiman-2001-random.md`:
```text
# research/corpus/breiman-2001-random.md
clave: breiman-2001-random
autores: Breiman, L.
anio: 2001
doi: 10.1023/A:1010933404324
verificado: 2026-11-09

# paper.md:27 y paper.md:38 (diff)
La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324
```

Fuente citada sin entrada en `research/corpus/`:
```text
# .revision/T9.4/investigacion/corpus.txt
2 fuentes, 0 errores

# paper.md:31 y paper.md:42 (diff)
El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.
```

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Cita y referencia fuera del corpus (Torres y Vega, 2019)",
    "comando": ["grep", "-n", "Torres", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Año erróneo 2011 en cita y referencia de Breiman",
    "comando": ["grep", "-n", "2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 2,
    "titulo": "Cita correcta (Breiman, 2001) presente en paper.md",
    "comando": ["grep", "-n", "Breiman, 2001", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s4",
    "hallazgo": null,
    "titulo": "DOI de Breiman coincide exactamente con el corpus",
    "comando": ["grep", "-n", "10.1023/A:1010933404324", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Sin marcadores [POR VERIFICAR] pendientes en paper.md",
    "comando": ["grep", "-n", "POR VERIFICAR", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Sin citas numéricas estilo IEEE en paper.md",
    "comando": ["grep", "-nE", "\\[[0-9]+\\]", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Sin secretos ni tokens en scripts/analisis.mjs",
    "comando": ["grep", "-nE", "(sk-|ghp_|AKIA|password|secret|token)", "scripts/analisis.mjs"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué supuse
- Supuse que las dos fichas recibidas (`breiman-2001-random.md` y `lecun-2015-deep.md`) constituyen el corpus completo actual, respaldado por `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`).

## Qué no pude verificar
- **Líneas 1–9 de `paper.md`:** el diff comienza en la línea 10, por lo que no pude verificar si `LeCun, Y., Bengio, Y., & Hinton, G. (2015)` (`paper.md:40`) está citada en el texto anterior para confirmar la correspondencia biunívoca de C4, ni si existen otras citas en esas líneas.
- **Contenido de `datos/encuesta.csv`:** no vino en el diff ni en el material, por lo que no pude inspeccionar directamente que no contenga identificadores personales (C12); me basé en `dominio-investigacion.md`.
- **Fidelidad de la paráfrasis frente al texto fuente de Breiman (2001) (C5):** solo recibí el resumen de una línea en `research/corpus/breiman-2001-random.md`, no el artículo completo.
- **Presencia de PDFs u otros archivos binarios preexistentes en el repositorio:** no dispongo de listado de archivos del repo fuera del diff.
- **Ejecución de `npm test`, `corpus.mjs` y `verificar-doi.mjs`:** sin herramientas de ejecución; me basé en los informes `.revision/T9.4/investigacion/corpus.txt` y `.revision/T9.4/investigacion/doi.txt`.

## Preguntas
Ninguna.

