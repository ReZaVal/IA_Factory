<!-- revisor: spec · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Alcance` / `Criterios de aceptación #4` | Ambigüedad en `consulta` con solo espacios en blanco (p. ej. `"   "`): un constructor puede implementar `if (!consulta)` (busca un espacio literal) y otro `if (!consulta.trim())` (la trata como consulta vacía y devuelve `[]`). No hay valor esperado ni test que lo fije. | Especificar explícitamente en `Alcance` si una `consulta` con solo espacios devuelve `[]` o busca el espacio literal, y añadir el criterio/test `test_consulta_solo_espacios` con el resultado esperado. |
| 2 | HIGH | `Alcance` / `Criterios de aceptación #1–#6` | No se define el comportamiento ante valores `null`/`undefined` o faltantes en `nota.titulo`, `nota.cuerpo` o `consulta`. Un constructor puede llamar `.toLowerCase()` directo (lanzando `TypeError`) y otro normalizar con `?? ""` o devolver `[]`. | Definir en `Alcance` cómo tratar campos ausentes/`null`/`undefined` (p. ej., tratar `titulo`/`cuerpo` ausentes como `""` y `consulta` nula/indefinida como `[]`, o exigir cadenas válidas) y añadir un test que lo verifique. |
| 3 | MEDIUM | `Criterios de aceptación` | Falta un criterio y test para el caso en que tanto `titulo` como `cuerpo` de una misma nota contienen `consulta`: una implementación que recorra campos por separado sin deduplicar devolvería la nota duplicada. | Añadir el criterio #7: si `titulo` y `cuerpo` coinciden con `consulta`, la nota aparece una sola vez en el resultado (`test_coincide_en_titulo_y_cuerpo`). |

## Qué verifiqué
- Cobertura del mandato del backlog (`T9.3`) frente a la spec: comparé cada cláusula de la columna de criterios de salida de `planner.md §4` (`buscarNotas exportada`, coincidencia en título o cuerpo sin distinguir mayúsculas, `consulta vacía → []`, conserva orden original, tests en verde) contra `Alcance` y `Criterios de aceptación 1–6`.
- Alcance extra y alcance abierto: revisé `Objetivo`, `Alcance` (`Incluye` / `No incluye`) y `Archivos` verificando que no haya refactors, dependencias ni archivos fuera de `src/notas.js` y `tests/notas.test.js`, ni listas abiertas con «etc.».
- Ambigüedades y casos borde: evalué los 6 criterios de aceptación y la definición en `Alcance` buscando entradas límite (`"   "`, `null`/`undefined`, coincidencia simultánea en título y cuerpo) que dos constructores implementarían distinto.
- Cumplimiento de `constitucion-software.md`: contrasté la spec contra `C2` (sin secretos/URLs) y `C7` (cada cambio lleva tests que fallan sin el cambio).

## Evidencia
```text
Mandato (planner.md §4):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Spec (specs/T9.3.md):
- "Una `consulta` vacía devuelve `[]`."
- "4. Una consulta vacía devuelve un arreglo vacío → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "")` → `[]`."
```

## Qué supuse
- Que en el cuaderno una nota puede representarse en runtime sin alguno de los campos (`titulo` o `cuerpo`) o con `null`/`undefined`, dado que ni la spec ni el backlog fijan el esquema exacto del objeto nota.
- Que `C7` se satisface con los tests unitarios en `tests/notas.test.js` usando `node:assert`, según el stack indicado en el contexto común.

## Qué no pude verificar
- El contenido actual de `src/notas.js` y `tests/notas.test.js` (para confirmar el formato exacto de las notas y la convención de nombres de tests).
- El texto completo de `D1` y `D2` en `memoria.md` (solo se leyó el resumen citado en la spec).
- El comando exacto de ejecución de tests (`<comando de tests>` en `C7`) y las reglas específicas `C1`, `C3`–`C6`, `C8`, `C9` (aparecen como plantillas `<...>` en la constitución recibida).

## Preguntas
1. ¿Una `consulta` compuesta solo por espacios (p. ej. `"   "`) debe devolver `[]` o buscar literalmente esos espacios?
2. ¿Cómo debe comportarse `buscarNotas` si una nota tiene `titulo` o `cuerpo` `undefined`/`null`, o si `consulta` es `null`/`undefined`?

