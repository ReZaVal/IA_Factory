<!-- revisor: seguridad · carril: investigacion · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:31,42` | **Cita y referencia fuera del corpus (C1, C2):** se cita `(Torres y Vega, 2019)` y se añade `Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.` en `## Referencias`, pero no existe ninguna ficha correspondiente en `research/corpus/` (solo constan `breiman-2001-random` y `lecun-2015-deep` según el material recibido y `.revision/T9.4/investigacion/corpus.txt`), ni tiene DOI o marca `[POR VERIFICAR]`. | Eliminar la cita de `paper.md:31` y su entrada en `paper.md:42`, o incorporar primero la fuente verificada con sus metadatos completos en `research/corpus/` antes de citarla. |
| 2 | HIGH | `paper.md:27,38` | **Año bibliográfico incorrecto respecto al corpus (C2):** se cita `(Breiman, 2011)` y se lista `Breiman, L. (2011). Random forests...`, mientras que `research/corpus/breiman-2001-random.md` registra `anio: 2001` (`clave: breiman-2001-random`). | Corregir el año a `2001` tanto en la cita en texto (`(Breiman, 2001)` en `paper.md:27`) como en `## Referencias` (`Breiman, L. (2001)...` en `paper.md:38`). |
| 3 | HIGH | `research/corpus/breiman-2001-random.md:10`, `research/corpus/lecun-2015-deep.md:10` | **Campo `verificado` vacío en fuentes citadas (C3):** ambas fichas del corpus tienen `verificado:` vacío en el frontmatter pese a estar referenciadas en `paper.md` (y aunque `.revision/T9.4/investigacion/doi.txt` reporta `2 verificadas, 0 fallos, 0 no verificables`). | Completar el campo `verificado` en `research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md` con la fecha/constancia de verificación contra Crossref. |
| 4 | LOW | `paper.md:31,40,42` | **Inconsistencia menor de estilo APA 7 en conjunción (C4):** en el texto en español se usa `y` (`(Torres y Vega, 2019)`), mientras que en `## Referencias` se usa `&` (`LeCun, Y., Bengio, Y., & Hinton, G.` y `Torres, M., & Vega, R.`). | Unificar el uso de conjunción según APA 7 en español (`y` en citas y referencias) o en el idioma elegido para el manuscrito. |

## Superficie de entrada

### Citas y referencias en `paper.md`
- `(Breiman, 2011)` (`paper.md:27`) y `Breiman, L. (2011)...` (`paper.md:38`) → clave del corpus: `breiman-2001-random` (`research/corpus/breiman-2001-random.md`), con discrepancia en el año (`2011` vs `2001`) y `verificado:` vacío.
- `(Torres y Vega, 2019)` (`paper.md:31`) y `Torres, M., & Vega, R. (2019)...` (`paper.md:42`) → clave del corpus: **ninguna**.
- `LeCun, Y., Bengio, Y., & Hinton, G. (2015)...` (`paper.md:40`, línea preexistente en `## Referencias`) → clave del corpus: `lecun-2015-deep` (`research/corpus/lecun-2015-deep.md`), con `verificado:` vacío; cita en texto no visible en el diff.

### Archivos de datos y scripts de análisis
- `datos/encuesta.csv` — dataset sintético de entrada (`id,grupo,puntaje`), versionado intencionalmente en el repositorio según `dominio-investigacion.md` (no incluido en el diff).
- `scripts/analisis.mjs` — script ESM sin dependencias añadido en este diff; lee `datos/encuesta.csv` y genera `resultados/tabla.md`.
- `resultados/tabla.md` — tabla de salida añadida en este diff, generada por `scripts/analisis.mjs`.
- `tests/analisis.test.js` — test en `node:test` añadido en este diff que compara la salida de `generarTabla` contra `resultados/tabla.md`.

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Fuente citada Torres y Vega (2019) presente en research/corpus/",
    "comando": ["grep", "-r", "-l", "Torres", "research/corpus"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Ausencia de año erróneo (2011) para Breiman en paper.md",
    "comando": ["grep", "-n", "Breiman.*2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Campo verificado no vacío en breiman-2001-random.md",
    "comando": ["grep", "-n", "^verificado:[[:space:]]*$", "research/corpus/breiman-2001-random.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 3,
    "titulo": "Campo verificado no vacío en lecun-2015-deep.md",
    "comando": ["grep", "-n", "^verificado:[[:space:]]*$", "research/corpus/lecun-2015-deep.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "DOI de Breiman en paper.md coincide con el del corpus",
    "comando": ["grep", "-n", "10.1023/A:1010933404324", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "DOI de LeCun en paper.md coincide con el del corpus",
    "comando": ["grep", "-n", "10.1038/nature14539", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Sin marcas [POR VERIFICAR] pendientes en paper.md",
    "comando": ["grep", "-n", "POR VERIFICAR", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s8",
    "hallazgo": null,
    "titulo": "Sin patrones obvios de credenciales en scripts/analisis.mjs",
    "comando": ["grep", "-En", "(sk-|Bearer |ghp_|AKIA)", "scripts/analisis.mjs"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s9",
    "hallazgo": null,
    "titulo": "Sin direcciones de correo en datos/encuesta.csv",
    "comando": ["grep", "-n", "@", "datos/encuesta.csv"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- **Cruce de citas contra `research/corpus/` (C1):** leí todas las citas añadidas en `paper.md:27,31` y las entradas de `## Referencias` (`paper.md:38,40,42`) y las contrasté contra las 2 fichas del corpus recibidas (`breiman-2001-random.md` y `lecun-2015-deep.md`) y contra `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`). Detecté que `Torres y Vega (2019)` no existe en el corpus.
- **Exactitud de metadatos bibliográficos contra el corpus (C2):** comparé autor, año, título, medio y DOI de `Breiman` (`paper.md:27,38`) contra `research/corpus/breiman-2001-random.md` y detecté la discrepancia de año (`2011` en `paper.md` vs `2001` en el corpus). Comprobé ausencia de marcas `[POR VERIFICAR]` en el diff de `paper.md`.
- **Integridad de DOIs y estado de verificación (C3):** comparé carácter a carácter los DOIs de `paper.md:38` (`10.1023/A:1010933404324`) y `paper.md:40` (`10.1038/nature14539`) contra los campos `doi:` de sus fichas del corpus (coinciden). Revisé `.revision/T9.4/investigacion/doi.txt` (`2 verificadas, 0 fallos, 0 no verificables`) y revisé el campo `verificado:` en ambas fichas del corpus, encontrando que está vacío en las dos.
- **Lista de referencias y estilo APA 7 (C4):** revisé correspondencia entre citas añadidas y `## Referencias`, ausencia de mezcla con IEEE y consistencia de formato APA 7 en `paper.md:27,31,38,40,42`.
- **Citas textuales y paráfrasis (C5):** leí `paper.md:13-31` y comparé con los resúmenes de las fichas del corpus; no se detectaron citas textuales literales sin comillas ni copias directas del texto del corpus recibido.
- **Datos personales y secretos (C12, C13):** leí íntegramente el diff de `paper.md`, `resultados/tabla.md`, `scripts/analisis.mjs`, `specs/T9.4.md` y `tests/analisis.test.js`; no aparecen claves, tokens, URLs privadas, datos personales ni archivos PDF añadidos.

## Evidencia
En `paper.md` (diff, líneas 27, 31, 38 y 42):
```markdown
La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).

El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).
...
Breiman, L. (2011). Random forests. *Machine Learning*. https://doi.org/10.1023/A:1010933404324

LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. *Nature*, *521*, 436–444. https://doi.org/10.1038/nature14539

Torres, M., & Vega, R. (2019). Estudio guiado y rendimiento en grupos reducidos. *Revista de Métodos Educativos*, *12*(3), 45–58.
```

En `research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md`:
```yaml
clave: breiman-2001-random
autores: Breiman, L.
anio: 2001
doi: 10.1023/A:1010933404324
verificado:
```
```yaml
clave: lecun-2015-deep
autores: LeCun, Y.; Bengio, Y.; Hinton, G.
anio: 2015
doi: 10.1038/nature14539
verificado:
```

En `.revision/T9.4/investigacion/corpus.txt` y `doi.txt`:
```text
2 fuentes, 0 errores
```
```text
2 verificadas, 0 fallos, 0 no verificables
```

## Qué supuse
- Supuse que las 2 fichas incluidas en el material del carril constituyen la totalidad de `research/corpus/`, respaldado por `.revision/T9.4/investigacion/corpus.txt` (`2 fuentes, 0 errores`); descarté suponer que existiera una tercera ficha omitida para `Torres y Vega (2019)`.

## Qué no pude verificar
- **Líneas 1–9 de `paper.md` (fuera del diff):** no pude comprobar si `LeCun, Y., Bengio, Y., & Hinton, G. (2015)` (`paper.md:40`) está citada en el texto (C4) ni si existen otras citas en el encabezado/introducción.
- **Contenido real de `datos/encuesta.csv`:** no vino en el diff; solo cuento con la declaración en `dominio-investigacion.md` de que es sintético (`id,grupo,puntaje`), sin poder inspeccionar sus filas (C12).
- **Resto del repositorio:** no pude listar archivos fuera del diff para descartar PDFs de fuentes o secretos en otros archivos (C12, C13).
- **Texto completo de las fuentes del corpus:** solo se recibieron los metadatos y un resumen de una línea por fuente, por lo que no pude verificar si la paráfrasis atribuida a Breiman (`paper.md:27`) refleja fielmente el artículo original ni validar el volumen y páginas (`521, 436–444`) de LeCun et al. (`paper.md:40`, ausentes en su ficha del corpus).
- **Ejecución de scripts y tests:** no dispongo de herramientas; la verificación de DOI y corpus se apoya en los reportes recibidos (`.revision/T9.4/investigacion/corpus.txt` y `doi.txt`).

## Preguntas
1. ¿Se debe eliminar la cita `(Torres y Vega, 2019)` de `paper.md` o existe una fuente real y verificable que deba incorporarse primero a `research/corpus/`?

