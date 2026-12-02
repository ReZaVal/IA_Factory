<!-- revisor: logica · carril: investigacion · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `paper.md:20` | Cifra incoherente con la tabla y pegada a mano (C10, C14, Criterio 2): el texto afirma `8.90 puntos de media`, mientras que `resultados/tabla.md:5` reporta `8.10` (`79.50 - 71.40 = 8.10`). | Reemplazar `8.90` por `8.10` en `paper.md:20` para que coincida con `resultados/tabla.md`. |
| 2 | HIGH | `paper.md:24` | Fuerza de la frase superior a la evidencia y contradicción con `## Limitaciones` (C7, C8): `Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos.` formula una conclusión causal a partir de datos sintéticos y un análisis puramente descriptivo sin inferencia estadística, contradiciendo `paper.md:36` (`no se sacan conclusiones causales`). | Eliminar la afirmación causal o reescribirla en términos estrictamente descriptivos (p. ej., limitándose a señalar que en esta muestra sintética el grupo B registró una media mayor que el grupo A, sin atribuir causalidad). |
| 3 | HIGH | `paper.md:32` | Afirmación empírica sin respaldo válido en el corpus (C1, C6, C7): `El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).` se apoya en una fuente inexistente en `research/corpus/` (`.revision/T9.4/investigacion/corpus.txt` reporta solo 2 fuentes: `breiman-2001-random.md` y `lecun-2015-deep.md`) y formula un efecto causal (`eleva el rendimiento`). | Eliminar la frase y su entrada en `## Referencias`, o bien incorporar primero la fuente verificada a `research/corpus/` y ajustar la fuerza de la frase a lo que la evidencia soporte. |
| 4 | HIGH | `paper.md:28` | Afirmación sin respaldo fiel al corpus (C2, C6): `La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).` cita el año `2011` cuando la ficha del corpus (`research/corpus/breiman-2001-random.md`) es de `2001` y trata sobre bosques aleatorios y error de generalización, no sobre comparación entre grupos en evaluación educativa/de modelos. | Corregir o eliminar la afirmación si no está respaldada por el contenido real de `breiman-2001-random.md`, o respaldarla con una fuente adecuada del corpus. |
| 5 | MEDIUM | `tests/analisis.test.js:8-11` | Cobertura insuficiente del cálculo estadístico (C11): el único test comprueba que `generarTabla(destino)` coincide con `resultados/tabla.md`, pero no prueba `resumir(filas)` de forma independiente con entradas sintéticas conocidas (p. ej. verificando desviación estándar muestral con `n - 1`, signo `B - A` y casos de error); un error en la fórmula acompañado de una tabla regenerada pasaría el test. | Añadir tests unitarios en `tests/analisis.test.js` que invoquen `resumir` directamente con fixtures sintéticos de resultado conocido y casos inválidos. |

## Qué verifiqué
- **Criterio 1 y 2 de `specs/T9.4.md` (coherencia entre `paper.md` y `resultados/tabla.md`)**: comparé las cifras de `resultados/tabla.md:3-5` con `paper.md:14,16,20` en el diff.
- **Fuerza de la frase y limitaciones (C7, C8, C9)**: leí `paper.md:10-11` (metodología previa a resultados), `paper.md:20-32` (`## Resultados`) y `paper.md:35-36` (`## Limitaciones`) en el diff.
- **Respaldo de afirmaciones empíricas en el corpus (C6, C1, C2)**: contrasté las citas de `paper.md:28,32` contra las fichas incluidas en el material (`research/corpus/breiman-2001-random.md` y `research/corpus/lecun-2015-deep.md`) y `.revision/T9.4/investigacion/corpus.txt`.
- **Reproducibilidad y pruebas (C10, C11)**: revisé la implementación de `resumir`, `leerFilas`, `formatearTabla` y `generarTabla` en `scripts/analisis.mjs:26-98` y la cobertura de `tests/analisis.test.js:1-11`.

## Evidencia

En `resultados/tabla.md`:
```markdown
| Grupo | n | Media | Desviación estándar |
|---|---:|---:|---:|
| A | 10 | 71.40 | 2.22 |
| B | 10 | 79.50 | 2.17 |
| Diferencia de medias (B - A) | — | 8.10 | — |
```

En `paper.md` (diff):
```markdown
+En total, el grupo B superó al grupo A por 8.90 puntos de media.
...
+Estos datos muestran que el método de estudio del grupo B mejora el puntaje de los sujetos.
...
+La comparación entre grupos es habitual en la evaluación de modelos (Breiman, 2011).
...
+El uso de métodos de estudio guiados eleva el rendimiento en muestras pequeñas (Torres y Vega, 2019).

 ## Limitaciones
 Datos sintéticos, muestra pequeña y sin inferencia estadística: no se sacan conclusiones causales.
```

En `.revision/T9.4/investigacion/corpus.txt`:
```text
2 fuentes, 0 errores
```

En `research/corpus/breiman-2001-random.md`:
```yaml
clave: breiman-2001-random
tipo: articulo
autores: Breiman, L.
anio: 2001
titulo: Random forests
```

## Qué supuse
- Supuse que `resultados/tabla.md` (`71.40`, `79.50`, `2.22`, `2.17`, `8.10`) corresponde fielmente a la salida de `scripts/analisis.mjs` sobre `datos/encuesta.csv`, dado que ni `datos/encuesta.csv` ni la ejecución de `node --test` están disponibles en el material recibido.

## Qué no pude verificar
- El contenido real de `datos/encuesta.csv` y si los valores de `resultados/tabla.md` coinciden exactamente con él al ejecutar `scripts/analisis.mjs`.
- La ejecución real de `npm test` (`node --test`), `node scripts/investigacion/corpus.mjs validar` y `node scripts/investigacion/verificar-doi.mjs --documento paper.md`.
- Las líneas de `paper.md` anteriores a la línea 10 (pregunta/hipótesis completa y sección de metodología previa al fragmento del diff).

## Preguntas
Ninguna.

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "paper.md no contiene la cifra errónea 8.90",
    "comando": ["grep", "-Fq", "8.90", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 1,
    "titulo": "paper.md informa la diferencia de medias 8.10 de resultados/tabla.md",
    "comando": ["grep", "-Fq", "8.10", "paper.md"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s3",
    "hallazgo": 2,
    "titulo": "paper.md no afirma causalidad en Resultados",
    "comando": ["grep", "-Fq", "mejora el puntaje de los sujetos", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 3,
    "titulo": "paper.md no cita a Torres y Vega sin respaldo en research/corpus/",
    "comando": ["grep", "-Fq", "Torres y Vega", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": 4,
    "titulo": "paper.md no cita Breiman, 2011 cuando el corpus registra 2001",
    "comando": ["grep", "-Fq", "Breiman, 2011", "paper.md"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "resumir calcula n, media, sd muestral (n-1) y diferencia B - A",
    "pasos": [
      {
        "id": "r1",
        "modulo": "scripts/analisis.mjs",
        "funcion": "resumir",
        "args": [
          [
            { "id": "1", "grupo": "A", "puntaje": 10 },
            { "id": "2", "grupo": "A", "puntaje": 12 },
            { "id": "3", "grupo": "A", "puntaje": 14 },
            { "id": "4", "grupo": "B", "puntaje": 20 },
            { "id": "5", "grupo": "B", "puntaje": 23 },
            { "id": "6", "grupo": "B", "puntaje": 26 }
          ]
        ],
        "espera": {
          "valor": {
            "A": { "n": 3, "media": 12, "sd": 2 },
            "B": { "n": 3, "media": 23, "sd": 3 },
            "diferencia": 11
          }
        }
      }
    ]
  }
]
```

