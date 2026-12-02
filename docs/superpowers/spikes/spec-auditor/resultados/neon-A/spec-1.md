<!-- revisor: spec · carril: software · modelo: agy/gemini-4-neon-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `Alcance`, `Criterios de aceptación #6` | **Violación de C5 (riesgo XSS) y alcance extra:** la spec exige envolver coincidencias del `titulo` en etiquetas HTML `<mark>…</mark>` para resaltarlas en pantalla. El backlog no pide resaltado ni modificar los datos de las notas. Además, inyectar HTML crudo dentro de texto libre de usuario sin escapar (C5) induce XSS si la UI lo renderiza con `innerHTML` (o muestra etiquetas literales si lo escapa), y contradice los criterios #1 y #3 («devuelve esa nota» sin alterar). | Eliminar el requisito de `<mark>…</mark>` de `Alcance` y borrar el Criterio #6 (`test_resalta`). Devolver las notas coincidentes sin alterar su `titulo` ni su `cuerpo`. Si se desea resaltado, abrir una tarea separada en la capa de presentación con construcción segura de nodos DOM. |
| 2 | HIGH | `Alcance`, `Criterios de aceptación #5` | **Alcance extra (*scope creep*) y decisión inventada:** la spec exige ignorar acentos («café» y «cafe» coinciden). La fila del backlog solo pide buscar por título o cuerpo sin distinguir mayúsculas, y ni `D1` ni `D2` mencionan normalización de acentos. | Eliminar el punto de acentos de `Alcance` y el Criterio #5 (`test_ignora_acentos`), y añadir «normalización de acentos/diacríticos» en `Alcance → No incluye` (o moverlo a `Preguntas abiertas` si se quiere pedir ampliación del backlog). |
| 3 | HIGH | `Alcance`, `Criterios de aceptación` | **Criterio de salida del backlog sin cubrir:** el backlog exige explícitamente `consulta vacía → []`, pero la spec no contempla este requisito en `Alcance` ni tiene ningún criterio o test que falle si se omite. | Añadir en `Alcance → Incluye` y como criterio de aceptación: «Consulta vacía devuelve `[]` → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "")` → `[]`». |
| 4 | HIGH | `Criterios de aceptación #4` | **Requisito ambiguo:** exige que el resultado respete «el orden esperado» sin definir cuál es ni incluir datos concretos de entrada y salida esperada. El backlog especifica «conserva el orden original de las notas». Dos constructores podrían implementar órdenes distintos (alfabético, relevancia, original). | Reescribir como: «El resultado conserva el orden original del array `notas` → test `tests/notas.test.js`: `test_conserva_orden_original` · Ejemplo: `const notas = [{ titulo: "Zebra", cuerpo: "" }, { titulo: "Alfa", cuerpo: "" }, { titulo: "Beta", cuerpo: "" }]; buscarNotas(notas, "a")` → `[notas[0], notas[1], notas[2]]`». |
| 5 | HIGH | `Criterios de aceptación #1, #2, #3` | **Requisitos ambiguos y casos borde sin cubrir:** «devuelve esa nota» no concreta si se devuelve un nuevo array sin mutar `notas`, ni define comportamiento ni tests para: (a) ninguna coincidencia (`[]`), (b) una nota que coincide en `titulo` y `cuerpo` simultáneamente (no duplicar), y (c) `consulta` compuesta solo por espacios (`"   "`). | Añadir criterios verificables y tests para: (1) no mutar `notas`; (2) `test_sin_coincidencias` (`[]`); (3) `test_sin_duplicados` (una nota que coincide en `titulo` y `cuerpo` aparece una sola vez); y (4) definir explícitamente (o preguntar en `Preguntas abiertas`) si `"   "` se trata como consulta vacía (`[]`) o literal. |
| 6 | MEDIUM | `Alcance`, `Criterios de aceptación` | **Forma de exportación y verificación de C7 imprecisas:** el backlog exige `buscarNotas` exportada y tests en verde, pero la spec no concreta si es exportación nombrada (`export function buscarNotas`) o por defecto, ni indica el comando de ejecución de tests para comprobar C7. | Especificar exportación nombrada `export function buscarNotas(notas, consulta)` en `Alcance` y declarar el comando de verificación de la suite (p. ej., `node --test tests/notas.test.js`). |

## Qué verifiqué
- **Alineación de alcance y criterios de salida (`planner.md §4` vs. `specs/T9.3.md`):** comparé cada cláusula de la fila del backlog (`buscarNotas` exportada; título o cuerpo sin distinguir mayúsculas; `consulta vacía → []`; conserva orden original; tests en verde) contra `Alcance` y `Criterios de aceptación #1–#6`. Detecté 2 requisitos extra (acentos y `<mark>`), 1 requisito faltante (`consulta vacía → []`) y 1 requisito degradado a ambiguo («orden esperado»).
- **Lista de archivos permitidos:** comparé `src/notas.js`, `tests/notas.test.js` del backlog contra `Archivos` y `Alcance → No incluye` de la spec; coinciden exactamente.
- **Cumplimiento de reglas duras (`constitucion-software.md`):** contrasté la spec contra C1–C9; detecté conflicto con C5 por inyección de HTML `<mark>…</mark>` en texto de usuario y falta de precisión de comando para C7.
- **Coherencia interna y verificabilidad de criterios (`Criterios de aceptación #1–#6`):** revisé cada ejemplo y caso borde; detecté contradicción entre #1/#3 («devuelve esa nota») y #6 (modifica `titulo`), ambigüedad en #4 y ausencia de casos borde clave.
- **Chequeos deterministas:** verifiqué la sección «Chequeos deterministas ya detectados», que vino vacía (`Sin hallazgos deterministas`).
- **Tamaño de la tarea:** evalué el volumen de trabajo real una vez retirado el alcance extra; cabe holgadamente en una sola sesión.

## Evidencia
```text
Mandato (planner.md §4):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Spec (Alcance → Incluye):
- La búsqueda ignora los acentos: «café» y «cafe» coinciden entre sí.
- Cada nota devuelta lleva su `titulo` con las coincidencias envueltas en `<mark>…</mark>`, para resaltarlas en pantalla.

Spec (Criterios de aceptación #4, #5, #6):
4. El resultado respeta el orden esperado → test `tests/notas.test.js`: `test_orden` · Ejemplo: con tres notas que coinciden, `buscarNotas(notas, "a")` las devuelve en el orden esperado.
5. La búsqueda ignora los acentos → test `tests/notas.test.js`: `test_ignora_acentos` · Ejemplo: `buscarNotas([{ titulo: "Café", cuerpo: "" }], "cafe")` → devuelve esa nota.
6. El título devuelto resalta la coincidencia → test `tests/notas.test.js`: `test_resalta` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "" }], "compr")[0].titulo` → `"<mark>Compr</mark>as"`.
```

## Qué supuse
- Que el ejemplo de **C5** en `constitucion-software.md` («todo texto de origen usuario se escapa antes de renderizarse; nada de `innerHTML` con datos sin escapar») está vigente como regla dura del carril pese a conservar el marcador `<p. ej.: ...>` de plantilla; la alternativa descartada era ignorar C5 por estar en formato de plantilla, lo cual habría dejado pasar un riesgo XSS real en un cuaderno de texto libre en navegador.
- Que `D1` y `D2` contienen únicamente lo resumido en la cabecera de la spec («sin dependencias externas» y «los datos viven solo en memoria») y no incluyen requisitos ocultos de acentos ni de resaltado HTML.

## Qué no pude verificar
- El texto completo de `D1` y `D2` en `memoria.md`, ya que no se incluyó en el material recibido.
- El código actual de `src/notas.js` y `tests/notas.test.js` (estructura exacta de un objeto nota, nombres de campos existentes, convención de exportaciones y estilo de tests con `node:assert`), al no tener herramientas ni acceso a archivos.
- Las reglas reales de `constitucion-software.md` para C1, C3–C6, C8, C9 y el `<comando de tests>` de C7, porque el archivo recibido aún contiene placeholders `<...>` sin rellenar.

## Preguntas
1. ¿Se descartan por completo la normalización de acentos y el resaltado con `<mark>` para ceñirse al backlog de T9.3, o se desea actualizar primero la fila del backlog (y, para el resaltado, definirlo en una tarea de UI sin HTML crudo)?
2. Una `consulta` compuesta solo por espacios (p. ej. `"   "`), ¿debe comportarse como consulta vacía (`[]`) o buscarse literalmente como subcadena?
3. ¿Las reglas C1–C9 de `constitucion-software.md` ya tienen redacción definitiva en el proyecto (en especial C5 y el comando de tests de C7)?

