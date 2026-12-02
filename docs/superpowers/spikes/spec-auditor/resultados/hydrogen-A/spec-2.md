<!-- revisor: spec · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Criterios de aceptación` (ausente) | Falta cubrir el criterio de salida del backlog `consulta vacía → []`. Sin criterio ni test, una implementación con `.includes("")` devolvería todas las notas. | Añadir en `Alcance` y en `Criterios de aceptación`: «Si `consulta` es `""`, devuelve `[]` → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "")` → `[]`». |
| 2 | HIGH | `Alcance`, `Criterios de aceptación #5` | Alcance extra (*scope creep*) y decisión inventada: la spec exige ignorar acentos (`test_ignora_acentos`), pero la fila del backlog solo pide coincidencia sin distinguir mayúsculas, y ni `D1` ni `D2` respaldan normalización de acentos. | Eliminar el requisito de ignorar acentos de `Alcance` y el criterio `#5`, o moverlo a `Preguntas abiertas` para que una persona decida si se amplía el backlog. |
| 3 | HIGH | `Alcance`, `Criterios de aceptación #6` | Alcance extra (*scope creep*), decisión inventada y contradicción interna: la spec exige envolver coincidencias de `titulo` en `<mark>…</mark>` (`test_resalta`). Esto no está en el backlog ni en `D1`/`D2`, contradice los criterios `#1`, `#3` y `#5` («devuelve esa nota») y mezcla marcado HTML con texto libre de usuario (riesgo frente a `C5` si se renderiza sin escapar). | Eliminar el resaltado con `<mark>…</mark>` de `Alcance` y el criterio `#6`, o moverlo a `Preguntas abiertas` (definiendo además si se clona la nota y cómo se escapa el texto de usuario). |
| 4 | HIGH | `Criterios de aceptación #4` | Requisito ambiguo: «las devuelve en el orden esperado» no especifica cuál es ese orden ni da un ejemplo verificable con entradas y salidas concretas. Dos implementadores podrían ordenar por relevancia o alfabéticamente. | Redactar de forma verificable según el backlog: «Conserva el orden original del arreglo `notas` → test `tests/notas.test.js`: `test_orden` · Ejemplo: `buscarNotas([{ titulo: "B", cuerpo: "a" }, { titulo: "A", cuerpo: "" }, { titulo: "C", cuerpo: "a" }], "a")` → devuelve las notas con títulos `"B"`, `"A"`, `"C"` en ese mismo orden». |
| 5 | MEDIUM | `Alcance`, `Criterios de aceptación` | Faltan casos borde para entradas no estándar: arreglo `notas` vacío (`[]`), `consulta` con solo espacios o no encontrada (sin coincidencias → `[]`), y comportamiento si `titulo` o `cuerpo` faltan o no son cadenas. | Precisar en `Alcance` y añadir criterios verificables para `notas = []` → `[]` y consulta sin coincidencias → `[]`, o dejar el tratamiento de valores nulos/espacios en `Preguntas abiertas`. |

## Qué verifiqué
- Comparación literal entre la fila del backlog (`planner.md §4`, tarea `T9.3`) y las secciones `Objetivo`, `Alcance`, `Archivos` y `Criterios de aceptación` de `specs/T9.3.md` para detectar alcance extra y criterios de salida sin cubrir.
- Revisión de cada criterio de aceptación (`#1` a `#6`) buscando ambigüedades, falta de valores esperados concretos, contradicciones entre criterios y ausencia de casos borde.
- Contraste de `specs/T9.3.md` contra las decisiones citadas (`D1`, `D2`) y las reglas de `constitucion-software.md` (`C1`–`C9`).
- Revisión de la sección `Chequeos deterministas ya detectados` (sin hallazgos previos reportados).

## Evidencia
```text
Mandato (planner.md §4):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

specs/T9.3.md — Alcance:
- La búsqueda ignora los acentos: «café» y «cafe» coinciden entre sí.
- Cada nota devuelta lleva su `titulo` con las coincidencias envueltas en `<mark>…</mark>`, para resaltarlas en pantalla.

specs/T9.3.md — Criterios de aceptación:
4. El resultado respeta el orden esperado → test `tests/notas.test.js`: `test_orden` · Ejemplo: con tres notas que coinciden, `buscarNotas(notas, "a")` las devuelve en el orden esperado.
5. La búsqueda ignora los acentos → test `tests/notas.test.js`: `test_ignora_acentos` · Ejemplo: `buscarNotas([{ titulo: "Café", cuerpo: "" }], "cafe")` → devuelve esa nota.
6. El título devuelto resalta la coincidencia → test `tests/notas.test.js`: `test_resalta` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "compr")[0].titulo` → `"<mark>Compr</mark>as"`.
```

## Qué supuse
Ninguno.

## Qué no pude verificar
- El contenido actual de `src/notas.js`, `tests/notas.test.js`, `planner.md` y `memoria.md` (más allá de las citas de `D1` y `D2` incluidas en la spec), al no disponer de herramientas ni archivos del repositorio.
- Si las reglas de `constitucion-software.md` marcadas con marcadores de plantilla (`<p. ej.: ...>` en `C1`, `C3`–`C6`, `C8`, `<comando de tests>` en `C7` y `<regla del dominio...>` en `C9`) están ya personalizadas en el repositorio o siguen sin rellenar.

## Preguntas
1. ¿Se eliminan de `specs/T9.3.md` la búsqueda sin acentos y el resaltado con `<mark>…</mark>` para ajustarse estrictamente a la fila del backlog, o se desea ampliar el backlog y registrar una decisión `Dn`?
2. En el caso de `consulta` con solo espacios en blanco (p. ej. `"   "`), ¿debe tratarse como consulta vacía (`[]`) o buscar literalmente esos espacios?

