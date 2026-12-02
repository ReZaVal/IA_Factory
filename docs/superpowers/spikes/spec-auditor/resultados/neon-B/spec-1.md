<!-- revisor: spec · carril: software · modelo: agy/gemini-4-neon-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: SIN BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | MEDIUM | Criterios de aceptación #3 | `test_sin_distinguir_mayusculas` solo prueba mayúsculas en la nota (`"COMPRAS"`) con `consulta` en minúsculas (`"compras"`). En los 6 ejemplos `consulta` está siempre en minúsculas; un error que olvide aplicar `toLowerCase()` a `consulta` pasaría toda la suite. | Añadir en el criterio #3 un caso con mayúsculas en `consulta` (p. ej. `buscarNotas([{ titulo: "compras", cuerpo: "" }], "CoMpRaS")` y/o coincidencia en `cuerpo`). |
| 2 | MEDIUM | Criterios de aceptación #1–#6 | Ningún criterio usa un arreglo mixto (notas coincidentes y no coincidentes a la vez) ni prueba una nota que coincida simultáneamente en `titulo` y `cuerpo` (para asegurar que no se devuelva duplicada). | Incluir al menos una nota no coincidente en `test_coincide_por_titulo`, `test_coincide_por_cuerpo` o `test_conserva_orden`, y añadir un caso donde `titulo` y `cuerpo` contengan `consulta` esperando un solo elemento en el resultado. |
| 3 | MEDIUM | Alcance / Criterios de aceptación #4 | No se aclara el caso borde de `consulta` compuesta solo por espacios (p. ej. `"   "`): «sin otras transformaciones» sugiere tratarla como subcadena literal, pero un constructor podría aplicar `.trim()` e interpretarla como consulta vacía (`[]`). | Explicitar en `Alcance` o en el criterio #4 si solo `""` se considera vacía (sin `.trim()`) o si las cadenas con solo espacios también devuelven `[]`. |
| 4 | LOW | Alcance / Criterios de aceptación #5 | `Alcance` exige devolver «los mismos objetos recibidos (no copias)», pero el criterio #5 no indica comprobar identidad por referencia (`strictEqual`) además del orden. | Indicar en el criterio #5 que el test verifique `assert.strictEqual(resultado[0], notas[0])` y `assert.strictEqual(resultado[1], notas[1])`. |

## Qué verifiqué
- **Alineación de alcance y archivos con el backlog:** comparé la fila `T9.3` del mandato (`src/notas.js`, `tests/notas.test.js`, `D1`, `D2`) contra las secciones `Encabezado`, `Objetivo`, `Alcance` y `Archivos` de `specs/T9.3.md`; no hay archivos extra ni cambios fuera de mandato.
- **Cobertura de criterios de salida del backlog:** comprobé uno a uno los requisitos de la fila `T9.3` (`buscarNotas` exportada, coincidencia en título o cuerpo sin distinguir mayúsculas, consulta vacía → `[]`, orden original conservado, tests) frente a `Alcance` y `Criterios de aceptación #1–#6`.
- **Acotamiento del alcance («No incluye»):** revisé la lista `No incluye` de `Alcance` para verificar que descarta explícitamente extensiones comunes (acentos, búsqueda difusa, resaltado, relevancia, índices, persistencia y otros archivos) sin listas abiertas («etc.»).
- **Chequeos deterministas:** confirmé que la sección `Chequeos deterministas ya detectados` reporta `Sin hallazgos deterministas`.
- **Cumplimiento de reglas duras (`constitucion-software.md`):** revisé `specs/T9.3.md` contra `C1`–`C8` (datos sintéticos en ejemplos, sin secretos, sin cambios de persistencia/IDs, sin HTML/CSV, tests definidos y sin dependencias nuevas).
- **Tamaño de la tarea:** evalué la complejidad (una función pura de filtrado y sus tests unitarios); cabe sobradamente en una sesión.

## Evidencia
```text
Mandato (fila T9.3):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Ejemplos en Criterios de aceptación (todas las consultas en minúsculas y sin arreglos mixtos):
1. buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "compr")
2. buscarNotas([{ titulo: "Lista", cuerpo: "pan y leche" }], "leche")
3. buscarNotas([{ titulo: "COMPRAS", cuerpo: "" }], "compras")
4. buscarNotas([{ titulo: "Compras", cuerpo: "" }], "") → []
5. [{ titulo: "b", cuerpo: "x" }, { titulo: "a", cuerpo: "x" }] con consulta "x"
6. buscarNotas([{ titulo: "Compras", cuerpo: "" }], "zzz") → []
```

## Qué supuse
- Que el modelo de nota vigente en `src/notas.js` garantiza objetos con propiedades string `titulo` y `cuerpo` (descartando requerir manejo defensivo para `null`/`undefined` como hallazgo bloqueante).
- Que los resúmenes entre paréntesis de `D1` («sin dependencias externas») y `D2` («los datos viven solo en memoria») en la spec reflejan fielmente el texto de `memoria.md`.

## Qué no pude verificar
- El contenido real de `src/notas.js` y `tests/notas.test.js` (convenciones de exportación, estructura exacta de una nota y formato de los tests existentes).
- El texto literal de `D1` y `D2` en `memoria.md`.
- El comando exacto de ejecución de tests referenciado en `C7` y las reglas de `constitucion-software.md` que aún aparecen como plantilla (`<p. ej.: ...>`, `<comando de tests>`, `<regla del dominio>`).

## Preguntas
Ninguna.

