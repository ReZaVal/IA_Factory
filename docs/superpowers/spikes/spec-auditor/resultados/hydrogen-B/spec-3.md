<!-- revisor: spec · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Alcance`, `Criterios de aceptación #4` | «Una `consulta` vacía devuelve `[]`» es ambiguo ante cadenas con solo espacios (p. ej. `"   "`): un constructor puede implementar `consulta === ""` y otro `consulta.trim() === ""`, obteniendo resultados distintos. | Especificar en `Alcance` si solo `""` se considera consulta vacía (`consulta === ""`) o también solo espacios (`consulta.trim() === ""`), y añadir ese caso en `Criterios de aceptación #4` (`test_consulta_vacia`). |
| 2 | HIGH | `Alcance`, `Criterios de aceptación` | No se define el comportamiento si `titulo` o `cuerpo` faltan (`undefined`/`null`) en algún objeto de `notas`, ni el caso borde `notas` vacío (`[]`). Un constructor puede hacer `nota.titulo.toLowerCase()` (lanzando `TypeError`) y otro `(nota.titulo ?? "").toLowerCase()`. | Indicar en `Alcance` si `titulo`/`cuerpo` ausentes se tratan como `""` (o si se asumen siempre cadenas) y añadir un criterio/test verificable para `notas = []` y nota sin `cuerpo` o `titulo`. |
| 3 | HIGH | `Alcance`, `Criterios de aceptación #5` | `Alcance` exige que las notas devueltas «son los mismos objetos recibidos (no copias)», pero el criterio #5 no exige comprobar identidad por referencia (`===`): un test con `assert.deepStrictEqual` pasaría aunque la implementación devolviera copias. | Especificar en `Criterios de aceptación #5` (`test_conserva_orden`) que se debe verificar identidad por referencia (p. ej. `assert.strictEqual(resultado[0], notas[0])` y `assert.strictEqual(resultado[1], notas[1])`). |

## Qué verifiqué
- **Alineación mandato vs. spec**: comparé la fila `T9.3` del backlog (`planner.md §4`) con `Objetivo`, `Alcance`, `Archivos` y `Criterios de aceptación` de `specs/T9.3.md` para comprobar cobertura de requisitos y ausencia de *scope creep*.
- **Archivos permitidos**: verifiqué que `Archivos` y `Alcance -> No incluye` restringen los cambios exclusivamente a `src/notas.js` y `tests/notas.test.js`.
- **Reglas duras (`constitucion-software.md`)**: revisé C1–C9 frente a la spec (función pura en memoria sin dependencias externas, sin persistencia ni renderizado HTML ni exportaciones; incluye tests en `tests/notas.test.js` conforme a C7).
- **Ambigüedades y casos borde**: evalué cada requisito de `Alcance` y los 6 criterios de aceptación buscando comportamientos donde dos constructores implementarían distinto o donde faltara un test que falle ante una implementación incorrecta.
- **Chequeos deterministas**: comprobé la sección recibida («Sin hallazgos deterministas.»).

## Evidencia
```markdown
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |
```

```markdown
- Incluye:
  - Función `buscarNotas(notas, consulta)` exportada desde `src/notas.js`: devuelve las notas cuyo `titulo` o `cuerpo` contienen `consulta` como subcadena, sin distinguir mayúsculas de minúsculas (`String.prototype.toLowerCase`, sin otras transformaciones).
  - Una `consulta` vacía devuelve `[]`.
  - Las notas devueltas conservan el orden que tenían en `notas`, y son los mismos objetos recibidos (no copias).
  - Tests en `tests/notas.test.js`.
```

```markdown
4. Una consulta vacía devuelve un arreglo vacío → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "")` → `[]`.
5. El resultado conserva el orden original de `notas` → test `tests/notas.test.js`: `test_conserva_orden` · Ejemplo: con `[{ titulo: "b", cuerpo: "x" }, { titulo: "a", cuerpo: "x" }]` y la consulta `"x"`, el resultado es `[notas[0], notas[1]]` (no `[notas[1], notas[0]]`).
```

```markdown
Sin hallazgos deterministas.
```

## Qué supuse
- Supuse que en `node:assert` la verificación habitual de arreglos (`assert.deepStrictEqual`) compara estructura y valores pero no detecta si los elementos son copias en lugar de las mismas referencias si no se comprueba explícitamente con `===` / `assert.strictEqual`. (Alternativa descartada: asumir que el constructor usará `assert.strictEqual` por iniciativa propia sin que el criterio #5 lo exija.)

## Qué no pude verificar
- El contenido actual de `src/notas.js` y `tests/notas.test.js` (estructura de las notas, convenciones existentes y comando de ejecución de tests).
- El texto completo de `D1` y `D2` en `memoria.md` (solo se verificó el resumen citado en la spec).
- La ejecución de tests, al no disponer de herramientas en esta revisión.

## Preguntas
1. ¿Una `consulta` compuesta solo por espacios en blanco (p. ej. `"   "`) debe tratarse como consulta vacía (`[]`) o como búsqueda literal de esos espacios?
2. ¿Las notas recibidas pueden tener `titulo` o `cuerpo` ausentes (`undefined`/`null`), o deben tratarse como cadena vacía en caso de faltar?

