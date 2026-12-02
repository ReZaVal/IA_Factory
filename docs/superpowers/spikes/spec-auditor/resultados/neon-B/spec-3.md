<!-- revisor: spec · carril: software · modelo: agy/gemini-4-neon-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: SIN BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | MEDIUM | Criterios de aceptación #3 | El ejemplo de `test_sin_distinguir_mayusculas` solo pone mayúsculas en la nota (`"COMPRAS"`) y minúsculas en la consulta (`"compras"`), al igual que los criterios #1 y #2. Una implementación que solo aplique `toLowerCase()` a la nota y olvide aplicarlo a `consulta` pasaría toda la suite. | Incluir en #3 (o en un test adicional) una consulta con mayúsculas frente a texto en minúsculas/mixto, p. ej. `buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "COMPR")` → `[notas[0]]` (y un caso equivalente sobre `cuerpo`). |
| 2 | MEDIUM | Criterios de aceptación #1–#2 | No se cubre el caso borde en que una misma nota contiene `consulta` tanto en `titulo` como en `cuerpo`; una implementación que junte coincidencias por campo por separado devolvería la nota duplicada. | Añadir un criterio/test (p. ej. `test_sin_duplicados_titulo_y_cuerpo`): `buscarNotas([{ titulo: "Pan", cuerpo: "pan integral" }], "pan")` → arreglo de longitud 1 con `[notas[0]]`. |
| 3 | MEDIUM | Alcance, Criterios de aceptación #5 | `Alcance` exige explícitamente que las notas devueltas «son los mismos objetos recibidos (no copias)», pero el criterio #5 no indica verificar identidad de referencia; si el test usa `assert.deepStrictEqual`, una implementación que devuelva copias pasaría sin fallar. | Indicar en el criterio #5 que se comprueba identidad por referencia (`assert.strictEqual(resultado[0], notas[0])` y `assert.strictEqual(resultado[1], notas[1])`). |
| 4 | MEDIUM | Alcance, Criterios de aceptación #4 | No se explicitan dos casos borde: `consulta` compuesta solo de espacios (`"   "`) y `notas` vacío (`[]`). Aunque «sin otras transformaciones» implica no aplicar `trim()`, conviene precisarlo para evitar interpretaciones distintas de «consulta vacía». | Aclarar en `Alcance` que «consulta vacía» significa estrictamente `""` (sin `trim()`, los espacios buscan espacios) y cubrir `buscarNotas([], "algo")` → `[]` en los tests. |

## Qué verifiqué
- **Cobertura del mandato del backlog (`planner.md §4` vs `specs/T9.3.md`):** Comparé cada columna de la fila `T9.3` (identificador, dependencias `—`, fase `1`, decisiones `D1` y `D2`, archivos permitidos `src/notas.js` y `tests/notas.test.js`, y todos los criterios de salida) contra el encabezado, `Objetivo`, `Alcance`, `Archivos` y `Criterios de aceptación #1–#6` de la spec.
- **Control de alcance (*scope creep* y alcance abierto):** Revisé `Objetivo`, `Alcance -> Incluye`, `Alcance -> No incluye` y `Archivos` verificando que no haya archivos, refactors, dependencias ni funcionalidades fuera de la fila del backlog, y que `No incluye` sea acotado y sin expresiones abiertas como «etc.».
- **Verificabilidad de criterios de aceptación:** Revisé los 6 criterios comprobando que cada uno indique archivo de test, nombre de test, entrada concreta y salida esperada, buscando casos borde donde una implementación errónea pudiera pasar los ejemplos dados.
- **Cumplimiento de reglas duras (`constitucion-software.md`):** Revisé `specs/T9.3.md` frente a `C1`–`C9` (datos sintéticos en ejemplos, ausencia de secretos, sin cambios de persistencia/IDs, sin renderizado/exportación, inclusión de tests según `C7` y sin dependencias externas según `D1`).
- **Chequeos deterministas y tamaño:** Confirmé que la entrada reporta «Sin hallazgos deterministas» y evalué que el alcance (una función pura y 6+ tests en 2 archivos) cabe cómodamente en una sesión.

## Evidencia
```text
Mandato (planner.md §4):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Spec (specs/T9.3.md):
- Archivos:
  - Modificar `src/notas.js`
  - Modificar `tests/notas.test.js`
- Alcance -> Incluye:
  - "Las notas devueltas conservan el orden que tenían en `notas`, y son los mismos objetos recibidos (no copias)."
- Criterio #3:
  - "3. La búsqueda no distingue mayúsculas → test `tests/notas.test.js`: `test_sin_distinguir_mayusculas` · Ejemplo: `buscarNotas([{ titulo: "COMPRAS", cuerpo: "" }], "compras")` → devuelve un arreglo con esa nota."
- Criterio #5:
  - "5. El resultado conserva el orden original de `notas` → test `tests/notas.test.js`: `test_conserva_orden` · Ejemplo: con `[{ titulo: "b", cuerpo: "x" }, { titulo: "a", cuerpo: "x" }]` y la consulta `"x"`, el resultado es `[notas[0], notas[1]]` (no `[notas[1], notas[0]]`)."
- Chequeos deterministas:
  - "Sin hallazgos deterministas."
```

## Qué supuse
- Supuse que el resumen de `D1` («sin dependencias externas») y `D2` («los datos viven solo en memoria») que aparece en la spec coincide con el contenido real de `memoria.md` (descarté marcarlas como decisiones inventadas por falta del archivo fuente).
- Supuse que la forma de una nota en `src/notas.js` garantiza las propiedades `titulo` y `cuerpo` de tipo `string` (descarté exigir validación defensiva contra `null`/`undefined` en esos campos sin conocer el modelo actual).

## Qué no pude verificar
- El texto literal de `D1` y `D2` en `memoria.md`, ya que no se incluyó en el material recibido.
- El contenido actual de `src/notas.js` y `tests/notas.test.js` (estructura de las notas, convenciones de exportación y estilo de tests), ya que no dispongo de herramientas ni de esos archivos.
- Las reglas específicas del proyecto en `constitucion-software.md` que aún contienen marcadores de plantilla (`<...>` en `C1`, `C3`, `C4`, `C5`, `C6`, `C8`, `C9` y `<comando de tests>` en `C7`).
- La ejecución de la suite de tests (todavía no hay código y no dispongo de herramientas).

## Preguntas
Ninguna.

