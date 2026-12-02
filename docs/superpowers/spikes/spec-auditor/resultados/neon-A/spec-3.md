<!-- revisor: spec · carril: software · modelo: agy/gemini-4-neon-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Alcance`, `Criterios de aceptación #5` | **Alcance extra (*scope creep*):** la spec exige ignorar acentos (`"Café"` coincide con `"cafe"`), requisito que no figura en la fila del backlog de `T9.3` ni en las decisiones `D1`/`D2`. | Eliminar el requisito de ignorar acentos de `Alcance` y el criterio `#5`, y mover «Búsqueda sin distinción de acentos/diacríticos» a «No incluye» (o abrir una tarea aparte si se desea). |
| 2 | HIGH | `Alcance`, `Criterios de aceptación #6` | **Alcance extra (*scope creep*):** la spec exige devolver cada nota con `titulo` modificado envolviendo coincidencias en `<mark>…</mark>`. El backlog solo pide devolver las notas coincidentes, no alterar sus campos ni generar marcado HTML. | Eliminar el resaltado con `<mark>…</mark>` de `Alcance` y el criterio `#6`, y añadir en «No incluye»: «Resaltado de coincidencias o modificación del contenido de las notas devueltas». |
| 3 | HIGH | `Alcance`, `Criterios de aceptación #6` | **Incumplimiento de regla dura (C5):** insertar etiquetas HTML (`<mark>…</mark>`) dentro de texto libre del usuario (`titulo`) «para resaltarlas en pantalla» presupone renderizar `titulo` como HTML sin escapar el resto del texto de origen usuario, introduciendo riesgo de XSS. | No devolver HTML mezclado con texto de usuario desde `buscarNotas`; devolver las notas intactas. Si en el futuro se añade resaltado en UI, hacerlo en la capa de presentación escapando el texto o creando nodos DOM de texto. |
| 4 | HIGH | `Alcance`, `Criterios de aceptación` | **Criterio de salida del backlog sin cubrir:** el backlog exige explícitamente `consulta vacía → []`, pero ni `Alcance` ni ninguno de los criterios `#1`–`#6` especifica o prueba este comportamiento. | Añadir en `Alcance` que `consulta === ""` devuelve `[]` y agregar un criterio verificable: «Consulta vacía devuelve arreglo vacío → test `tests/notas.test.js`: `test_consulta_vacia` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "")` → `[]`». |
| 5 | HIGH | `Criterios de aceptación #4` | **Requisito ambiguo sin valor esperado:** redactado como «respeta el orden esperado» y «las devuelve en el orden esperado», sin indicar que debe conservar el orden original del arreglo `notas` ni dar entrada y salida concretas. Dos constructores podrían ordenar alfabéticamente o por relevancia. | Redactar de forma verificable: «Conserva el orden original de `notas` → test `tests/notas.test.js`: `test_conserva_orden_original` · Ejemplo: `buscarNotas([{ titulo: "Zebra", cuerpo: "a" }, { titulo: "Alfa", cuerpo: "a" }, { titulo: "Beta", cuerpo: "a" }], "a").map(n => n.titulo)` → `["Zebra", "Alfa", "Beta"]`». |
| 6 | HIGH | `Criterios de aceptación #1, #2, #3, #4` | **Tests que no fallan ante una implementación errónea:** los ejemplos `#1`–`#3` pasan una sola nota coincidente y `#4` pasa tres notas todas coincidentes; una función que simplemente devuelva `notas` sin filtrar pasaría todos los criterios válidos del backlog. | Incluir al menos una nota no coincidente en los ejemplos de `#1`–`#4` para verificar el filtrado, y añadir un criterio de sin coincidencias: «Si ninguna nota coincide, devuelve `[]` → test `tests/notas.test.js`: `test_sin_coincidencias` · Ejemplo: `buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "pan")` → `[]`». |
| 7 | MEDIUM | `Alcance`, `Criterios de aceptación`, `Preguntas abiertas` | **Casos borde sin especificar:** no se define el resultado cuando `notas` es `[]`, si `buscarNotas` no debe mutar el arreglo original ni cómo tratar una `consulta` de solo espacios (`"   "`). | Añadir en `Criterios de aceptación` el caso `notas = []` → `[]` y la no mutación de `notas`; mover el caso de `consulta` con solo espacios a «Preguntas abiertas» (o definir explícitamente su resultado esperado). |

## Qué verifiqué
- **Correspondencia backlog ↔ spec (`Alcance` y `Archivos`):** comparé cada elemento de la fila `T9.3` del backlog (`planner.md §4`) contra las secciones `Alcance` y `Archivos` de `specs/T9.3.md`; confirmé que los archivos coinciden (`src/notas.js`, `tests/notas.test.js`) y detecté dos requisitos no solicitados (ignorar acentos y `<mark>…</mark>`).
- **Cobertura de criterios de salida del backlog:** contrasté los 5 requisitos de salida de la fila `T9.3` (`buscarNotas` exportada; coincidencia en título o cuerpo sin distinguir mayúsculas; `consulta vacía → []`; orden original; tests en verde) contra los criterios `#1`–`#6` de `specs/T9.3.md`; detecté la omisión total de `consulta vacía → []` y la ambigüedad en `#4`.
- **Verificabilidad de criterios de aceptación (`#1`–`#6`):** revisé cada criterio buscando valores esperados concretos, casos negativos y posibilidad de interpretaciones divergentes; detecté que `#1`–`#4` no incluyen notas no coincidentes y `#4` no concreta el orden.
- **Cumplimiento de `constitucion-software.md`:** contrasté la spec contra las reglas C1–C9; detecté conflicto con **C5** por la inserción de `<mark>…</mark>` en `titulo` sin escape de texto de usuario.
- **Chequeos deterministas:** verifiqué la sección «Chequeos deterministas ya detectados» (sin hallazgos previos que arrastrar a la tabla).
- **Tamaño y alcance de sesión:** evalué la complejidad de `T9.3` (una función pura en `src/notas.js` y sus tests en `tests/notas.test.js`); cabe en una sola sesión una vez retirado el alcance extra.

## Evidencia
```text
Mandato (fila del backlog T9.3):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Fragmentos relevantes de specs/T9.3.md:
- Alcance > Incluye:
  - "La búsqueda ignora los acentos: «café» y «cafe» coinciden entre sí."
  - "Cada nota devuelta lleva su `titulo` con las coincidencias envueltas en `<mark>…</mark>`, para resaltarlas en pantalla."
- Criterios de aceptación:
  - "1. ... Ejemplo: buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "compr") → devuelve esa nota."
  - "4. El resultado respeta el orden esperado → test tests/notas.test.js: test_orden · Ejemplo: con tres notas que coinciden, buscarNotas(notas, "a") las devuelve en el orden esperado."
  - "5. La búsqueda ignora los acentos → test tests/notas.test.js: test_ignora_acentos · Ejemplo: buscarNotas([{ titulo: "Café", cuerpo: "" }], "cafe") → devuelve esa nota."
  - "6. El título devuelto resalta la coincidencia → test tests/notas.test.js: test_resalta · Ejemplo: buscarNotas([{ titulo: "Compras", cuerpo: "" }], "compr")[0].titulo → "<mark>Compr</mark>as"."
- Preguntas abiertas:
  - "Ninguna."
```

## Qué supuse
- Supuse que las decisiones `D1` y `D2` de `memoria.md` contienen únicamente lo resumido en la cabecera de la spec (`D1`: sin dependencias externas; `D2`: los datos viven solo en memoria) y no autorizan ignorar acentos ni insertar `<mark>…</mark>`. Descarté asumir que alguna de ellas amparaba esas funcionalidades sin texto que lo respalde.
- Supuse que la regla **C5** de `constitucion-software.md` está vigente para este proyecto (cuaderno personal con texto libre de la persona usuaria en el navegador), pese a que en el documento recibido aún conserva el formato de plantilla `<p. ej.: ...>`. Descarté ignorarla porque el contexto confirma que el texto es libre de origen usuario.

## Qué no pude verificar
- El texto literal de `D1` y `D2` en `memoria.md` (no fue incluido en el material recibido).
- La estructura actual de las notas (nombres exactos de propiedades como `titulo` y `cuerpo`) en `src/notas.js` y las convenciones existentes en `tests/notas.test.js`.
- El comando exacto de ejecución de la suite de tests (en `constitucion-software.md` C7 aparece `<comando de tests>`).

## Preguntas
1. ¿Una `consulta` compuesta únicamente por espacios en blanco (p. ej. `"   "`) debe tratarse como consulta vacía (`[]`) o buscar literalmente esos espacios en `titulo` y `cuerpo`?
2. ¿Se desea abrir tareas posteriores separadas para búsqueda sin distinción de acentos y para resaltado seguro en la capa de UI, o quedan descartadas por ahora?

