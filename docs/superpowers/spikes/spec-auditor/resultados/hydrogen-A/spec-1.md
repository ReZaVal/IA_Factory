<!-- revisor: spec · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Alcance`, `Criterios de aceptación #5` | **Alcance extra (*scope creep*) y decisión inventada:** la spec exige que la búsqueda ignore acentos (`«café»` y `«cafe»` coinciden), lo cual no está en la fila del backlog `T9.3` ni en `D1`/`D2`. | Eliminar el requisito de ignorar acentos de `Alcance` y retirar el criterio `#5` (`test_ignora_acentos`), o moverlo a `Preguntas abiertas` / otra tarea. |
| 2 | HIGH | `Alcance`, `Criterios de aceptación #6` | **Alcance extra (*scope creep*) y riesgo con C5:** la spec exige envolver coincidencias de `titulo` en `<mark>…</mark>`, lo cual no pide el backlog ni respalda `D1`/`D2`. Además, inyectar HTML en texto de usuario sin definir escape puede chocar con `C5` al renderizarse, y tampoco aclara si se muta la nota original. | Eliminar el resaltado con `<mark>…</mark>` de `Alcance` y retirar el criterio `#6` (`test_resalta`). |
| 3 | HIGH | `Criterios de aceptación` | **Criterio de salida del backlog sin cubrir:** el backlog exige `consulta vacía → []`, pero ni `Alcance` ni los criterios `#1`–`#6` contemplan ni prueban la consulta vacía. | Añadir en `Alcance` y como criterio de aceptación con test (p. ej. `test_consulta_vacia`): `buscarNotas(notas, "")` debe devolver `[]`. |
| 4 | HIGH | `Criterios de aceptación #4` | **Requisito ambiguo:** el criterio `#4` indica «respeta el orden esperado» sin especificar cuál es ese orden (el backlog exige «conserva el orden original de las notas»). | Reescribir el criterio `#4` (`test_orden`) de forma verificable: «Conserva el orden original del arreglo `notas` · Ejemplo: si `notas = [n1, n2, n3]` y las tres coinciden con `"a"`, `buscarNotas(notas, "a")` devuelve `[n1, n2, n3]`». |
| 5 | MEDIUM | `Alcance`, `Criterios de aceptación` | **Casos borde sin especificar:** no se define el comportamiento cuando `notas` es `[]` ni si una `consulta` con solo espacios (`"   "`) cuenta como consulta vacía o busca espacios literales. | Especificar explícitamente en `Alcance` y en criterios el resultado para `notas = []` y para cadenas de solo espacios. |

## Qué verifiqué
- Contraste de alcance entre la fila del backlog `T9.3` y las secciones `Objetivo`, `Alcance` y `Criterios de aceptación` de `specs/T9.3.md`.
- Cobertura de cada criterio de salida del backlog (`buscarNotas` exportada; coincidencia en título o cuerpo sin distinguir mayúsculas; `consulta vacía → []`; orden original conservado; tests en verde) contra los criterios `#1`–`#6` de la spec.
- Revisión de ambigüedades y casos borde en los ejemplos y enunciados de `Criterios de aceptación #1`–`#6`.
- Revisión de compatibilidad con las reglas duras (`C1`–`C9`) y verificación de los chequeos deterministas reportados (`Sin hallazgos deterministas.`).

## Evidencia
Mandato en la fila del backlog (`planner.md §4`):
```markdown
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |
```

Fragmentos de `specs/T9.3.md` que introducen alcance extra o ambigüedad y omiten `consulta vacía → []`:
```markdown
- La búsqueda ignora los acentos: «café» y «cafe» coinciden entre sí.
- Cada nota devuelta lleva su `titulo` con las coincidencias envueltas en `<mark>…</mark>`, para resaltarlas en pantalla.
```
```markdown
4. El resultado respeta el orden esperado → test `tests/notas.test.js`: `test_orden` · Ejemplo: con tres notas que coinciden, `buscarNotas(notas, "a")` las devuelve en el orden esperado.
5. La búsqueda ignora los acentos → test `tests/notas.test.js`: `test_ignora_acentos` · Ejemplo: `buscarNotas([{ titulo: "Café", cuerpo: "" }], "cafe")` → devuelve esa nota.
6. El título devuelto resalta la coincidencia → test `tests/notas.test.js`: `test_resalta` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "compr")[0].titulo` → `"<mark>Compr</mark>as"`.
```

## Qué supuse
Ninguno.

## Qué no pude verificar
- El contenido actual de `src/notas.js` y `tests/notas.test.js` (estructura de las notas, convenciones de nombres de tests o helpers existentes).
- El texto completo de `D1` y `D2` en `memoria.md` más allá del resumen incluido en la cabecera de la spec.
- La redacción definitiva de las reglas con marcador `<...>` en `constitucion-software.md` (`C1`, `C3`–`C6`, `C8`, `C9`).
- Ejecución de comandos o de la suite de tests (auditoría previa a la construcción, sin herramientas).

## Preguntas
1. ¿Se confirma que la búsqueda insensible a acentos y el resaltado con `<mark>…</mark>` quedan fuera de `T9.3` (para respetar el backlog), o debe actualizarse primero la fila del backlog para incluirlos?
2. Para el criterio `consulta vacía → []`, ¿una cadena con solo espacios en blanco (`"   "`) también debe devolver `[]` o debe buscar espacios literales?

