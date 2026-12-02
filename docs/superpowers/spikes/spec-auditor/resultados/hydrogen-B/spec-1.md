<!-- revisor: spec · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Alcance`, `Criterios de aceptación #4` | Ambigüedad en «`consulta` vacía»: la spec solo ejemplifica `""`, pero no define qué hacer con cadenas de solo espacios (`"   "`) ni con `null`/`undefined`. Dos constructores pueden implementar distinto (`consulta === ""` vs `consulta.trim() === ""`). | Especificar en `Alcance` si una consulta con solo espacios devuelve `[]` o busca espacios literalmente, y qué ocurre si `consulta` es `null`/`undefined`; añadir un test en `Criterios de aceptación #4` que falle si se elige la otra opción. |
| 2 | HIGH | `Alcance`, `Criterios de aceptación #1–#3, #5` | El `Alcance` exige que las notas devueltas «son los mismos objetos recibidos (no copias)», pero ningún criterio exige comprobar identidad por referencia (`===` / `assert.strictEqual`). Un constructor que devuelva copias (`{ ...nota }`) pasaría `deepStrictEqual` en todos los criterios. | Añadir en `Criterios de aceptación #5` (o como criterio aparte) la verificación explícita de identidad por referencia (`resultado[0] === notas[0]`, `resultado[1] === notas[1]`). |
| 3 | HIGH | `Alcance` | No se especifica qué ocurre si una nota tiene `titulo` o `cuerpo` `undefined`/`null`, ni si `notas` puede estar vacío (`[]`). Un constructor puede lanzar `TypeError` al llamar `.toLowerCase()` y otro usar `(nota.titulo ?? "")`. | Indicar en `Alcance` si `titulo` y `cuerpo` son siempre strings garantizados o si deben tolerarse valores ausentes, y añadir un criterio/test para `notas` vacío (`buscarNotas([], "algo")` → `[]`). |
| 4 | MEDIUM | `Criterios de aceptación #3` | `test_sin_distinguir_mayusculas` solo prueba `titulo` en mayúsculas y `consulta` en minúsculas (`"COMPRAS"` vs `"compras"`). Una implementación que aplique `.toLowerCase()` solo a la nota y no a `consulta` pasaría ese criterio. | Incluir en el criterio #3 un caso con `consulta` en mayúsculas/mixta (p. ej., `"CoMpR"`) frente a texto en minúsculas. |

## Qué verifiqué
- Contrasté cada columna de la fila `T9.3` del backlog (`planner.md §4`) contra las secciones `Objetivo`, `Alcance`, `Archivos` y `Criterios de aceptación` de `specs/T9.3.md`.
- Revisé que la lista de archivos en `Archivos` y `Alcance` (`src/notas.js`, `tests/notas.test.js`) coincidiera exactamente con el mandato del backlog y que `No incluye` no dejara alcance abierto.
- Evalué cada requisito de `Alcance` y `Criterios de aceptación #1–#6` buscando ambigüedades entre implementaciones posibles, casos borde sin definir y requisitos sin test que falle ante una implementación incorrecta.
- Contrasté la spec contra las reglas de `constitucion-software.md` (`C1`–`C9`), confirmando que no se introduce almacenamiento, HTML sin escapar ni dependencias externas.
- Verifiqué la sección `Chequeos deterministas ya detectados` (sin hallazgos previos).

## Evidencia
```markdown
Mandato (backlog):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Spec (`Alcance`):
- Una `consulta` vacía devuelve `[]`.
- Las notas devueltas conservan el orden que tenían en `notas`, y son los mismos objetos recibidos (no copias).

Spec (`Criterios de aceptación`):
3. La búsqueda no distingue mayúsculas → test `tests/notas.test.js`: `test_sin_distinguir_mayusculas` · Ejemplo: `buscarNotas([{ titulo: "COMPRAS", cuerpo: "" }], "compras")` → devuelve un arreglo con esa nota.
4. Una consulta vacía devuelve un arreglo vacío → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "")` → `[]`.
5. El resultado conserva el orden original de `notas` → test `tests/notas.test.js`: `test_conserva_orden` · Ejemplo: con `[{ titulo: "b", cuerpo: "x" }, { titulo: "a", cuerpo: "x" }]` y la consulta `"x"`, el resultado es `[notas[0], notas[1]]` (no `[notas[1], notas[0]]`).
```

## Qué supuse
- Supuse que las aserciones de igualdad de arreglos/objetos en `node:assert` se escriben habitualmente con `deepStrictEqual`, motivo por el cual devolver copias pasaría los criterios #1–#3 y #5 salvo que se exija explícitamente igualdad por referencia (`strictEqual`).

## Qué no pude verificar
- El contenido actual de `src/notas.js` y `tests/notas.test.js` (estructura real de los objetos nota y convenciones de tests existentes).
- El texto completo de `D1` y `D2` en `memoria.md`, así como las reglas concretas que reemplacen los marcadores `<...>` en `constitucion-software.md`.
- La ejecución de la suite de tests, ya que no hay código implementado ni herramientas disponibles en esta revisión.

## Preguntas
1. ¿Una `consulta` compuesta solo por espacios en blanco (p. ej. `"   "`) debe tratarse como consulta vacía y devolver `[]`, o debe buscar esos espacios literalmente?
2. ¿Se garantiza que toda nota en `notas` tiene `titulo` y `cuerpo` como strings, o `buscarNotas` debe tolerar notas con `titulo` o `cuerpo` `undefined`/`null`?

