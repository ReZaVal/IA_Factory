<!-- revisor: seguridad · carril: investigacion · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | paper.md:31,42 | La cita `(Torres y Vega, 2019)` y su entrada en `## Referencias` no existen en `research/corpus/` (el corpus tiene solo 2 fuentes: `breiman-2001-random` y `lecun-2015-deep`), no aportan DOI y carecen de marca `[POR VERIFICAR]`. Incumple **C1** y **C2**. | Eliminar la cita de `paper.md:31` y la referencia de `paper.md:42`, o incorporar primero la fuente real y verificada a `research/corpus/` y validarla con `corpus.mjs` y `verificar-doi.mjs`. |
| 2 | HIGH | paper.md:27,38 | Año incorrecto en la cita `(Breiman, 2011)` y en `## Referencias` (`Breiman, L. (2011)`): en `research/corpus/breiman-2001-random.md` (verificado `2026-11-09`) el año es `2001`. Incumple **C2** y **C3** (los metadatos citados no coinciden con los del DOI `10.1023/A:1010933404324`). | Corregir `2011` a `2001` en `paper.md:27` (`(Breiman, 2001)`) y en `paper.md:38` (`Breiman, L. (2001).`). |

## Superficie de entrada
- **Citas en el texto (`paper.md` visible en el diff):**
  - `(Breiman, 2011)` (`paper.md:27`) y entrada en `## Referencias` (`paper.md:38`) → clave del corpus: `breiman-2001-random` (`research/corpus/breiman-2001-random.md`, con año `2001` en el corpus).
  - `(Torres y Vega, 2019)` (`paper.md:31`) y entrada en `## Referencias` (`paper.md:42`) → clave del corpus: **ninguna**.
  - Entrada preexistente en `## Referencias`: `LeCun, Y., Bengio, Y., & Hinton, G. (2015)` (`paper.md:40`) → clave del corpus: `lecun-2015-deep` (`research/corpus/lecun-2015-deep.md`; cita en el cuerpo fuera del diff).
- **Archivos de datos y scripts de análisis:**
  - `datos/encuesta.csv` — dataset sintético (`id,grupo,puntaje`) versionado en el repositorio según `dominio-investigacion.md`; consumido por `scripts/analisis.mjs` (no incluido en el diff).
  - `scripts/analisis.mjs` — archivo nuevo del diff; lee `datos/encuesta.csv` y escribe `resultados/tabla.md` sin dependencias.
  - `resultados/tabla.md` — archivo nuevo del diff; tabla agregada generada desde `scripts/analisis.mjs`.
  - `tests/analisis.test.js` — archivo nuevo del diff; compara la salida de `generarTabla` con `resultados/tabla.md`.

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Cita fuera del corpus (Torres y Vega, 2019) ausente en paper.md",
    "comando": ["grep", "-n", "Torres", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Año erróneo Breiman 2011 ausente en paper.md",
    "comando": ["grep", "-n", "Breiman.*2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": null,
    "titulo": "Sin marcas [POR VERIFICAR] pendientes en paper.md (C2)",
    "comando": ["grep", "-n", "POR VERIFICAR", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": null,
    "titulo": "DOI de Breiman (2001) copiado literalmente desde el corpus en paper.md (C3)",
    "comando": ["grep", "-nF", "10.1023/A:1010933404324", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "DOI de LeCun et al. (2015) copiado literalmente desde el corpus en paper.md (C3)",
    "comando": ["grep", "-nF", "10.1038/nature14539", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Sin claves ni tokens obvios en scripts/analisis.mjs (C13)",
    "comando": ["grep", "-En", "(sk-|ghp_|AKIA|api[_-]?key|token|secret)", "scripts/analisis.mjs"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Sin correos ni rutas personales en scripts/analisis.mjs y tests/analisis.test.js (C12, C13)",
    "comando": ["grep", "-En", "(@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}|/home/|/Users/)", "scripts/analisis.mjs", "tests/analisis.test.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- Contraste de cada cita y entrada de `## Referencias` en `paper.md:27,31,38,40,42` contra las fichas recibidas en `research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md` y el conteo de `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`) (C1, C2, C4).
- Comparación carácter a carácter de los DOIs en `paper.md:38` (`10.1023/A:1010933404324`) y `paper.md:40` (`10.1038/nature14539`) frente a los campos `doi` y `verificado` (`2026-11-09`) del corpus y la salida de `.revision/T9.4/investigacion/doi.txt` (`2 verificadas, 0 fallos, 0 no verificables`) (C3).
- Revisión de comillas y citas literales en `paper.md:13-32` para descartar texto literal sin atribución ni página (C5).
- Revisión completa del diff de `paper.md`, `resultados/tabla.md`, `scripts/analisis.mjs`, `specs/T9.4.md` y `tests/analisis.test.js` para descartar datos personales, claves, tokens, URLs privadas o PDFs añadidos al repositorio (C12, C13).

## Evidencia
```text
# research/corpus/breiman-2001-random.md
clave: breiman-2001-random
autores: Breiman, L.
anio: 2001
titulo: Random forests
medio: Machine Learning
doi: 10.1023/A:1010933404324
verificado: 2026-11-09

# .revision/T9.4/investigacion/corpus.txt
2 fuentes, 0 errores

# .revision/T9.4/investigacion/doi.txt
2 verificadas, 0 fallos, 0 no verificables

# Diff de paper.md (líneas 27, 31, 38, 42)
+La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
+El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
+Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324
+Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.
```

## Qué supuse
- Que el corpus completo del proyecto consta únicamente de las 2 fuentes entregadas (`breiman-2001-random.md` y `lecun-2015-deep.md`), en concordancia con `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`); descarté suponer que existiera una ficha adicional para `Torres y Vega (2019)` fuera del material recibido.

## Qué no pude verificar
- Líneas 1–9 de `paper.md` (fuera del diff): no pude comprobar si `LeCun, Y., Bengio, Y., & Hinton, G. (2015)` (`paper.md:40`) está citado en el cuerpo del texto (C4) ni si existen otras citas previas.
- Contenido de `datos/encuesta.csv` (no incluido en el diff): no pude inspeccionar sus filas directamente para descartar datos personales (C12), más allá de la declaración en `dominio-investigacion.md`.
- Texto original de `Breiman (2001)`: la ficha del corpus solo contiene un resumen de una línea, por lo que no pude verificar si la obra respalda la frase atribuida en `paper.md:27` ni descartar paráfrasis cercana al original (C5).
- Presencia de PDFs u otros archivos binarios fuera del diff en el repositorio.
- Ejecución real de las sondas propuestas, al no disponer de herramientas de ejecución.

## Preguntas
- ¿`Torres y Vega (2019)` es una fuente real que debe añadirse primero a `research/corpus/` con metadatos verificados y DOI, o debe eliminarse de `paper.md`?

