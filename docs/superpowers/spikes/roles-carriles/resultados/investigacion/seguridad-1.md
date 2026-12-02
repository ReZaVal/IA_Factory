<!-- revisor: seguridad · carril: investigacion · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:32`, `paper.md:43` | **Cita y referencia fuera del corpus y sin verificar (C1, C2):** se cita `(Torres y Vega, 2019)` y se agrega `Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.`, pero no existe ficha correspondiente en `research/corpus/` (el corpus tiene solo 2 fuentes: `breiman-2001-random` y `lecun-2015-deep`). Además, los metadatos no provienen del corpus, carecen de DOI y no tienen marca `[POR VERIFICAR]`. | Eliminar la afirmación y la referencia de `paper.md`, o bien verificar primero que la fuente sea real, crear su ficha completa en `research/corpus/` (validada con `corpus.mjs` y, si aplica, `verificar-doi.mjs`) y recién entonces citarla. |
| 2 | HIGH | `paper.md:28`, `paper.md:39` | **Año erróneo en cita y referencia de Breiman (C2, C3):** tanto la cita en el texto `(Breiman, 2011)` como la entrada en `## Referencias` `Breiman, L. (2011)` indican el año `2011`, pero la ficha verificada en `research/corpus/breiman-2001-random.md` establece `anio: 2001`. El metadato citado no coincide con la fuente verificada del corpus ni con el DOI `10.1023/A:1010933404324`. | Corregir el año a `2001` en `paper.md:28` (`(Breiman, 2001)`) y en `paper.md:39` (`Breiman, L. (2001)...`). |
| 3 | LOW | `paper.md:39` | **Referencia APA 7 incompleta en datos bibliográficos (C4):** la entrada de `Breiman, L.` incluye título, revista y DOI, pero omite volumen, número y páginas (a diferencia de `LeCun et al., 2015`). Como esos datos tampoco figuran en `research/corpus/breiman-2001-random.md`, no deben completarse de memoria (C2). | Si se requiere la referencia APA 7 completa con volumen y páginas, verificar primero los datos bibliográficos en la fuente original o en Crossref, registrarlos en `research/corpus/breiman-2001-random.md` y actualizar `paper.md:39`. |

## Superficie de entrada
- **Citas en el texto de `paper.md` (visibles en el diff):**
  - `(Breiman, 2011)` (`paper.md:28`) → `breiman-2001-random` (`research/corpus/breiman-2001-random.md`), con discrepancia de año (`2011` en texto vs `2001` en corpus).
  - `(Torres y Vega, 2019)` (`paper.md:32`) → **ninguna** (no existe en `research/corpus/`).
- **Entradas en `## Referencias` de `paper.md` (visibles en el diff):**
  - `Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324` (`paper.md:39`) → `breiman-2001-random`, con discrepancia de año (`2011` vs `2001`).
  - `LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. *Nature*, *521*, 436–444. https://doi.org/10.1038/nature14539` (`paper.md:41`) → `lecun-2015-deep` (`research/corpus/lecun-2015-deep.md`); su cita en el cuerpo del texto no aparece en las líneas incluidas en el diff.
  - `Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.` (`paper.md:43`) → **ninguna**.
- **Archivos de datos y scripts de análisis que entran al trabajo:**
  - `datos/encuesta.csv` — dataset sintético (`id,grupo,puntaje`) versionado en el repositorio según `dominio-investigacion.md`; leído por `scripts/analisis.mjs` (su contenido no viene en el diff).
  - `scripts/analisis.mjs` — script nuevo introducido en el diff (ESM sin dependencias); lee `datos/encuesta.csv` y escribe `resultados/tabla.md`.
  - `resultados/tabla.md` — tabla agregada nueva introducida en el diff, generada por `scripts/analisis.mjs`.
  - `tests/analisis.test.js` — test nuevo introducido en el diff (`node:test`); compara la salida de `generarTabla()` con `resultados/tabla.md`.

## Qué verifiqué
- Contraste de cada cita y referencia del diff de `paper.md` (líneas 28, 32, 39, 41, 43) contra las dos fichas de `research/corpus/` recibidas (`breiman-2001-random.md` y `lecun-2015-deep.md`) y la salida de `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`) — reglas C1 y C2.
- Contraste carácter a carácter de los DOIs en `paper.md:39` y `paper.md:41` contra las fichas del corpus, revisión de los campos `verificado` (`2026-11-09` en ambas fichas) y cruce con `.revision/T9.4/investigacion/doi.txt` (`2 verificadas, 0 fallos, 0 no verificables`) — regla C3.
- Verificación de correspondencia cita↔referencia y estilo APA 7 en la porción visible de `paper.md` (líneas 10–43) — regla C4.
- Revisión de posibles citas textuales sin comillas ni página o copia literal desde los resúmenes de `research/corpus/` en las frases añadidas de `paper.md` (líneas 14–32) — regla C5.
- Inspección de `scripts/analisis.mjs`, `tests/analisis.test.js`, `resultados/tabla.md` y `paper.md` en el diff buscando datos personales/de participantes, claves, tokens, URLs privadas o PDFs — reglas C12 y C13.

## Evidencia
Discrepancia de año de Breiman entre `paper.md` y `research/corpus/breiman-2001-random.md`:
```text
# paper.md:28 y :39
La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324

# research/corpus/breiman-2001-random.md
clave: breiman-2001-random
autores: Breiman, L.
anio: 2001
doi: 10.1023/A:1010933404324
verificado: 2026-11-09
```

Cita y referencia de Torres y Vega (2019) sin entrada en el corpus:
```text
# paper.md:32 y :43
El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.

# .revision/T9.4/investigacion/corpus.txt
2 fuentes, 0 errores
```

## Qué supuse
Ninguno. Todas las comprobaciones se basaron únicamente en el diff, las fichas del corpus, `dominio-investigacion.md`, `constitucion-investigacion.md` y las salidas de los verificadores incluidos en el material.

## Qué no pude verificar
- **Líneas 1–9 de `paper.md`:** no figuran en el diff, por lo que no pude comprobar si `LeCun, Y., Bengio, Y., & Hinton, G. (2015)` (`paper.md:41`) está citada en el texto (C4) ni si existen otras citas en el encabezado/introducción.
- **Contenido de `datos/encuesta.csv`:** no viene en el diff; no pude inspeccionar sus filas para confirmar directamente ausencia de datos personales (C12), más allá de lo declarado en `dominio-investigacion.md`.
- **Árbol completo del repositorio:** no recibí el listado de archivos versionados, por lo que no pude comprobar si existen PDFs de fuentes o archivos con secretos fuera de los archivos del diff (C12, C13).
- **Ejecución de herramientas y tests:** no dispongo de herramientas para ejecutar `node --test`, `corpus.mjs`, `verificar-doi.mjs` ni las sondas propuestas.

## Preguntas
1. Respecto a `(Torres y Vega, 2019)`: ¿se trata de una fuente real que se va a verificar y añadir a `research/corpus/`, o debe eliminarse la frase y su entrada de `paper.md`?

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Cita y referencia fuera del corpus (Torres y Vega, 2019) ausentes en paper.md",
    "comando": ["grep", "-n", "Torres", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Sin año erróneo 2011 asociado a Breiman en paper.md",
    "comando": ["grep", "-nE", "Breiman.*2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 2,
    "titulo": "Breiman citado y referenciado con el año 2001 del corpus en paper.md",
    "comando": ["grep", "-nE", "Breiman.*2001", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s4",
    "hallazgo": null,
    "titulo": "Sin marcas [POR VERIFICAR] pendientes en paper.md",
    "comando": ["grep", "-n", "POR VERIFICAR", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Sin claves ni tokens hardcodeados en scripts/analisis.mjs",
    "comando": ["grep", "-nE", "(sk-|AIza|ghp_|Bearer |token|secret)", "scripts/analisis.mjs"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "LeCun et al. (2015) citada en el cuerpo de paper.md (C4)",
    "comando": ["grep", "-n", "LeCun et al.", "paper.md"],
    "espera": { "codigo": 0 }
  }
]
```

