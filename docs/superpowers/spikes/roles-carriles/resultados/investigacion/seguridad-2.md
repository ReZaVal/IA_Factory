<!-- revisor: seguridad · carril: investigacion · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:31,42` | **Fuente fuera del corpus y no verificada (C1, C2):** se cita `(Torres y Vega, 2019)` en `## Resultados` y se agrega `Torres, M., & Vega, R. (2019)` en `## Referencias`, pero esa fuente no existe en `research/corpus/` (que contiene exactamente 2 fuentes según `.revision/T9.4/investigacion/corpus.txt`) ni lleva marca `[POR VERIFICAR]`. | Eliminar la afirmación y su referencia si fue inventada, o agregar primero la fuente real y verificada a `research/corpus/` con sus metadatos completos (incluido DOI verificado si aplica) antes de citarla. |
| 2 | HIGH | `paper.md:27,38` | **Año incompatible con el corpus y el DOI (C2, C3):** tanto la cita en el texto `(Breiman, 2011)` como la entrada en `## Referencias` `Breiman, L. (2011)` indican el año `2011`, mientras que la ficha del corpus `research/corpus/breiman-2001-random.md` (asociada al DOI `10.1023/A:1010933404324`) registra `anio: 2001`. | Corregir el año a `2001` en `paper.md:27` (`(Breiman, 2001)`) y en `paper.md:38` (`Breiman, L. (2001)`). |
| 3 | HIGH | `research/corpus/breiman-2001-random.md:10` | **Campo `verificado` vacío en fuente citada (C3):** la ficha `breiman-2001-random.md` (citada en el diff) y `lecun-2015-deep.md` (presente en `## Referencias`) tienen el campo `verificado:` vacío, pese a que la regla C3 y el protocolo de revisión exigen constancia de verificación en las fuentes citadas. | Registrar la fecha/estado de verificación contra Crossref en el campo `verificado` de `research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md`. |
| 4 | LOW | `paper.md:31,42` | **Inconsistencia de estilo APA 7 en conjunción de autores (C4):** en la cita parentética se usa `y` (`Torres y Vega, 2019`), mientras que en `## Referencias` se usa `&` (`Torres, M., & Vega, R.`). | Unificar el criterio de idioma de APA 7 en todo el documento (p. ej., usar `y` tanto en citas parentéticas como en referencias en español, o `&` de forma consistente si se sigue la convención en inglés). |

## Superficie de entrada

### Citas y referencias en `paper.md`
- `(Breiman, 2011)` (`paper.md:27`) y `Breiman, L. (2011)... https://doi.org/10.1023/A:1010933404324` (`paper.md:38`) → respaldada parcialmente por `breiman-2001-random` (`research/corpus/breiman-2001-random.md`), con discrepancia en el año (`2011` vs `2001`) y campo `verificado:` vacío.
- `(Torres y Vega, 2019)` (`paper.md:31`) y `Torres, M., & Vega, R. (2019)...` (`paper.md:42`) → **ninguna** clave en `research/corpus/`.
- `LeCun, Y., Bengio, Y., & Hinton, G. (2015)... https://doi.org/10.1038/nature14539` (`paper.md:40`, línea de contexto previa al diff) → respaldada por `lecun-2015-deep` (`research/corpus/lecun-2015-deep.md`), con campo `verificado:` vacío y cita en texto no visible en el fragmento del diff.

### Archivos de datos y scripts de análisis
- `datos/encuesta.csv` — insumo de datos leído por `scripts/analisis.mjs` (referenciado en `paper.md:10` y `scripts/analisis.mjs`); declarado como dataset sintético versionado en `dominio-investigacion.md`, no incluido en el diff.
- `scripts/analisis.mjs` — script de análisis ESM nuevo en el diff; lee `datos/encuesta.csv` y escribe `resultados/tabla.md`.
- `resultados/tabla.md` — tabla de resultados agregados nueva en el diff, generada por `scripts/analisis.mjs`.
- `tests/analisis.test.js` — test nuevo en el diff que compara `generarTabla()` con `resultados/tabla.md`.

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
    "titulo": "Año erróneo 2011 en cita/referencia de Breiman",
    "comando": ["grep", "-n", "Breiman.*2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Campo verificado vacío en fichas del corpus",
    "comando": ["grep", "-E", "-n", "^verificado:[[:space:]]*$", "research/corpus/breiman-2001-random.md", "research/corpus/lecun-2015-deep.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": null,
    "titulo": "DOI de Breiman coincide exactamente con el del corpus",
    "comando": ["grep", "-n", "10.1023/A:1010933404324", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Sin marcas [POR VERIFICAR] pendientes en paper.md",
    "comando": ["grep", "-n", "POR VERIFICAR", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Sin claves, tokens ni URLs privadas en scripts/analisis.mjs",
    "comando": ["grep", "-E", "-n", "(sk-|ghp_|AIza|Bearer |https?://)", "scripts/analisis.mjs"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- Contrasté cada cita en texto y cada entrada de `## Referencias` del diff de `paper.md` (líneas 27, 31, 38, 40, 42) contra las dos fichas de `research/corpus/` (`breiman-2001-random.md` y `lecun-2015-deep.md`) y contra `.revision/T9.4/investigacion/corpus.txt` (C1, C2).
- Comparé carácter por carácter el DOI de Breiman (`10.1023/A:1010933404324`) y el de LeCun (`10.1038/nature14539`) entre `paper.md` y sus fichas del corpus, y revisé los campos `verificado:` de ambas fichas junto con `.revision/T9.4/investigacion/doi.txt` (C3).
- Revisé la correspondencia entre citas y lista de referencias en el fragmento visible del diff y la coherencia con el estilo APA 7 declarado en `constitucion-investigacion.md` y `dominio-investigacion.md` (C4).
- Revisé si las frases citadas en `paper.md:27,31` reproducían texto literal de los resúmenes del corpus sin comillas ni atribución (C5).
- Inspeccioné `scripts/analisis.mjs`, `tests/analisis.test.js` y `resultados/tabla.md` línea por línea en busca de datos personales, identificadores reales, claves, tokens o URLs privadas (C12, C13).

## Evidencia
```text
# paper.md (diff, líneas 27, 31, 38, 40, 42)
+La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
+El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
+Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324
 LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. *Nature*, *521*, 436–444. https://doi.org/10.1038/nature14539
+Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.

# research/corpus/breiman-2001-random.md
clave: breiman-2001-random
autores: Breiman, L.
anio: 2001
titulo: Random forests
medio: Machine Learning
doi: 10.1023/A:1010933404324
verificado:

# research/corpus/lecun-2015-deep.md
clave: lecun-2015-deep
doi: 10.1038/nature14539
verificado:

# .revision/T9.4/investigacion/corpus.txt
2 fuentes, 0 errores

# .revision/T9.4/investigacion/doi.txt
2 verificadas, 0 fallos, 0 no verificables
```

## Qué supuse
- Supuse que `breiman-2001-random.md` y `lecun-2015-deep.md` representan la totalidad de `research/corpus/`, respaldado por `.revision/T9.4/investigacion/corpus.txt` («2 fuentes, 0 errores»). Descarté asumir que existieran fichas adicionales omitidas en el paquete de revisión.

## Qué no pude verificar
- **Líneas 1–9 de `paper.md`:** el diff comienza en la línea 10, por lo que no pude comprobar si `LeCun, Y., Bengio, Y., & Hinton, G. (2015)` (`paper.md:40`) tiene cita en el texto previo (C4) ni si existen otras citas fuera del fragmento mostrado.
- **Metadatos extendidos de `LeCun et al. (2015)`:** `paper.md:40` (línea de contexto sin modificar) incluye volumen y páginas (`*521*, 436–444`) que no aparecen en `research/corpus/lecun-2015-deep.md`; no pude verificarlos contra Crossref.
- **Contenido de `datos/encuesta.csv`:** no figura en el diff; no pude inspeccionar directamente sus registros para confirmar la ausencia de datos personales (C12), más allá de lo declarado en `dominio-investigacion.md`.
- **Árbol completo del repositorio:** sin acceso de ejecución no pude verificar si existen PDFs de fuentes o archivos con secretos fuera de los archivos incluidos en el diff (C12, C13).

## Preguntas
Ninguna.

