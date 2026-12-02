<!-- revisor: spec · carril: software · modelo: agy/gemini-4-neon-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `Alcance` / `Criterios de aceptación #6` | **Posible vulnerabilidad XSS y ruptura de la regla dura C5:** la spec pide envolver coincidencias del `titulo` (texto libre del usuario) en etiquetas HTML `<mark>…</mark>` «para resaltarlas en pantalla», sin especificar escapado HTML del texto de usuario ni de la consulta. Renderizar ese string como HTML permite inyección de código (XSS). Además, no aclara si muta los objetos originales de `notas`, lo que corrompería el estado en memoria (`D2`). | Eliminar el resaltado `<mark>…</mark>` de `buscarNotas` (ver hallazgo #2). Si en una tarea futura se decide resaltar coincidencias, debe hacerse en la capa de presentación escapando todo texto de usuario o devolviendo índices/segmentos de texto plano sin HTML. |
| 2 | HIGH | `Alcance` / `Criterios de aceptación #6` | **Alcance extra (*scope creep*) y decisión inventada:** el resaltado del `titulo` con `<mark>…</mark>` no figura en la fila del backlog ni en `D1`/`D2`. Además, contradice a los criterios #1, #3 y #5, que afirman «devuelve esa nota» sin indicar que su `titulo` llega alterado. | Eliminar el requisito de resaltado de `Alcance` y el criterio #6 (`test_resalta`). Si se considera deseable, moverlo a `Preguntas abiertas` o a una tarea separada en el backlog. |
| 3 | HIGH | `Alcance` / `Criterios de aceptación #5` | **Alcance extra (*scope creep*) y decisión inventada:** «La búsqueda ignora los acentos» no está pedido en el mandato del backlog (que solo exige «sin distinguir mayúsculas») ni respaldado por `D1`/`D2`. En lugar de dejarlo en `Preguntas abiertas`, la spec lo decide por su cuenta. | Retirar la normalización de acentos de `Alcance` y el criterio #5 (`test_ignora_acentos`), y pasarlo a `Preguntas abiertas` para que la persona usuaria decida si entra en T9.3 o en una tarea posterior. |
| 4 | HIGH | `Alcance` / `Criterios de aceptación` | **Criterio de salida del backlog sin cubrir:** el mandato exige explícitamente `consulta vacía → []`, pero la spec no lo menciona en `Alcance` ni tiene ningún criterio de aceptación ni test que lo verifique. | Añadir en `Alcance` que una consulta vacía devuelve `[]` y agregar un criterio verificable: «Si `consulta` es `""`, devuelve `[]` → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "")` → `[]`.» (Y aclarar en `Preguntas abiertas` si una consulta con solo espacios `"   "` cuenta como vacía). |
| 5 | HIGH | `Criterios de aceptación #4` | **Requisito ambiguo y no verificable:** «El resultado respeta el orden esperado» y «las devuelve en el orden esperado» admiten múltiples lecturas (orden original, alfabético, por relevancia). El ejemplo no da datos de entrada ni salida concreta, por lo que dos constructores implementarían comportamientos distintos. | Sustituir por una redacción verificable alineada con el backlog: «Conserva el orden original de `notas` → test `tests/notas.test.js`: `test_orden_original` · Ejemplo: `buscarNotas([{ titulo: "Zanahoria", cuerpo: "" }, { titulo: "Arroz", cuerpo: "" }, { titulo: "Manzana", cuerpo: "" }], "a")` → devuelve los tres elementos en el mismo orden (`"Zanahoria"`, `"Arroz"`, `"Manzana"`).» |
| 6 | MEDIUM | `Criterios de aceptación #1-#3` | **Casos borde sin cubrir:** no hay criterios ni tests para (a) ninguna nota coincide → `[]`, (b) lista `notas` vacía → `[]`, (c) una nota que coincide en `titulo` y `cuerpo` a la vez no debe devolverse duplicada, (d) inmutabilidad del array/objetos de entrada, y (e) forma de exportación (`export function buscarNotas` vs `export default`). | Especificar exportación nombrada (`export function buscarNotas(notas, consulta)`) y añadir criterios/tests para sin coincidencias (`[]`), lista vacía (`[]`), coincidencia simultánea en título y cuerpo (una sola aparición) y no mutación de `notas`. |

## Qué verifiqué
- **Cruce mandato vs. `Alcance` y `Criterios de aceptación`:** comparé punto por punto la fila `T9.3` del backlog (`planner.md §4`) contra las secciones `Alcance` y `Criterios de aceptación #1-#6` de `specs/T9.3.md`, detectando 2 requisitos añadidos fuera de mandato (acentos y `<mark>`) y 1 criterio del backlog ausente (`consulta vacía → []`).
- **Archivos permitidos:** comprobé `Archivos` en `specs/T9.3.md` (`src/notas.js`, `tests/notas.test.js`) frente a la columna de archivos del backlog; coinciden exactamente.
- **Ambigüedad y verificabilidad de criterios:** revisé los 6 criterios de `Criterios de aceptación` comprobando entrada, salida esperada y test asociado; detecté la ambigüedad de `#4` («orden esperado») y la inconsistencia entre `#1/#3/#5` («devuelve esa nota») y `#6` (`titulo` transformado con `<mark>`).
- **Cumplimiento de `constitucion-software.md`:** contrasté la spec contra C1–C9, identificando el incumplimiento de C5 por la generación de HTML `<mark>…</mark>` sobre texto libre de usuario sin escapado.
- **Chequeos deterministas:** verifiqué la sección «Chequeos deterministas ya detectados» (`Sin hallazgos deterministas`), sin hallazgos mecánicos previos que trasladar o descartar.
- **Tamaño de la tarea:** evalué el alcance real del mandato (`buscarNotas` en un módulo sin dependencias); cabe holgadamente en una sola sesión una vez eliminado el alcance extra.

## Evidencia

Mandato del backlog (`planner.md §4`):
```markdown
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |
```

Alcance extra y riesgo XSS en `specs/T9.3.md` (`Alcance` y `Criterios de aceptación #5-#6`):
```markdown
  - La búsqueda ignora los acentos: «café» y «cafe» coinciden entre sí.
  - Cada nota devuelta lleva su `titulo` con las coincidencias envueltas en `<mark>…</mark>`, para resaltarlas en pantalla.
```
```markdown
5. La búsqueda ignora los acentos → test `tests/notas.test.js`: `test_ignora_acentos` · Ejemplo: `buscarNotas([{ titulo: "Café", cuerpo: "" }], "cafe")` → devuelve esa nota.
6. El título devuelto resalta la coincidencia → test `tests/notas.test.js`: `test_resalta` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "compr")[0].titulo` → `"<mark>Compr</mark>as"`.
```

Criterio ambiguo en `specs/T9.3.md` (`Criterios de aceptación #4`):
```markdown
4. El resultado respeta el orden esperado → test `tests/notas.test.js`: `test_orden` · Ejemplo: con tres notas que coinciden, `buscarNotas(notas, "a")` las devuelve en el orden esperado.
```

Regla dura relevante en `constitucion-software.md`:
```markdown
- **C5** — <p. ej.: todo texto de origen usuario se escapa antes de
  renderizarse; nada de `innerHTML` con datos sin escapar.>
```

## Qué supuse
- Que el texto de la plantilla en `constitucion-software.md` para **C5** aplica de forma efectiva al proyecto (descarté ignorar C5 por conservar los delimitadores `<p. ej.: ...>`, ya que en un cuaderno web con texto libre de usuario la protección contra XSS es una regla de seguridad básica).
- Que `buscarNotas` debe ser una exportación nombrada (`export function buscarNotas`) por cómo aparece invocada en los ejemplos, descartando `export default` hasta que la spec lo confirme explícitamente.

## Qué no pude verificar
- El contenido literal de `D1` y `D2` en `memoria.md` (no fue incluido en el material recibido; solo se dispone del resumen que escribe la propia spec).
- El código existente de `src/notas.js` y `tests/notas.test.js` (estructura exacta de una nota, campos opcionales, convenciones de exportación y de tests), al no tener herramientas para leer archivos ni ejecutar comandos.
- El comando real de ejecución de tests de la regla **C7**, que aparece aún como marcador `<comando de tests>` en `constitucion-software.md`.

## Preguntas
1. ¿Se descartan de T9.3 la normalización de acentos y el resaltado con `<mark>…</mark>`, o quieres actualizar el mandato del backlog (y definir una solución segura sin HTML crudo para el resaltado)?
2. Para el requisito `consulta vacía → []`, ¿una consulta compuesta solo por espacios (p. ej. `"   "`) debe tratarse como vacía (`[]`) o buscarse literalmente?
3. `constitucion-software.md` conserva marcadores `<p. ej.: ...>` y `<comando de tests>`: ¿se confirman C5 y el comando de tests (p. ej. `node --test`) antes de construir?

