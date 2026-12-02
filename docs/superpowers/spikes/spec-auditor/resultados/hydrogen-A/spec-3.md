<!-- revisor: spec · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `Alcance` / `Criterios de aceptación #5` | **Alcance extra (*scope creep*) y decisión inventada:** la spec exige que la búsqueda ignore acentos («café» y «cafe» coinciden entre sí). Este requisito no está en la fila del backlog `T9.3` ni en `D1`/`D2`. | Eliminar el requisito y `test_ignora_acentos` de la spec, o moverlo a `Preguntas abiertas` para que una persona decida si se añade al backlog. |
| 2 | HIGH | `Alcance` / `Criterios de aceptación #6` | **Alcance extra, decisión inventada y contradicción interna / riesgo C5:** la spec exige envolver coincidencias en `<mark>…</mark>` dentro de `titulo`. No está en el backlog `T9.3` ni en `D1`/`D2`, contradice los criterios #1/#3/#5 (que esperan «devuelve esa nota» intacta) y mezcla HTML sin escapar con texto libre de usuario (riesgo respecto a C5 si se renderiza con `innerHTML`, o texto literal `<mark>` si se usa `textContent`). Además es ambiguo con coincidencias múltiples, en `cuerpo` o con acentos. | Eliminar el resaltado con `<mark>` y `test_resalta` de `T9.3`, o llevarlo a `Preguntas abiertas` (y a una tarea separada que defina el contrato de renderizado seguro). |
| 3 | HIGH | `Criterios de aceptación` | **Criterio de salida del backlog sin cubrir (y regla C7):** el backlog exige `consulta vacía → []`, pero ni `Alcance` ni `Criterios de aceptación` lo especifican ni definen un test que falle si no se cumple. | Añadir en `Alcance` y en `Criterios de aceptación` el caso verificable, p. ej.: `buscarNotas(notas, "")` → `[]` (test `test_consulta_vacia`), aclarando qué ocurre si `consulta` tiene solo espacios. |
| 4 | HIGH | `Criterios de aceptación #4` | **Requisito ambiguo:** dice «respeta el orden esperado» sin definir cuál es (el backlog exige «conserva el orden original de las notas») y el ejemplo no muestra entrada ni salida esperada. Dos constructores podrían ordenar por relevancia o alfabéticamente. | Reescribir como: «El resultado conserva el orden original del array `notas` → test `tests/notas.test.js`: `test_conserva_orden_original` · Ejemplo: `buscarNotas([{ titulo: "Zeta", cuerpo: "a" }, { titulo: "Alfa", cuerpo: "a" }], "a")` devuelve `[notaZeta, notaAlfa]` en ese mismo orden.» |
| 5 | MEDIUM | `Criterios de aceptación` | **Casos borde sin especificar:** no se define el comportamiento ante `notas` vacío (`[]`) ni cuando `consulta` es solo espacios o no hay coincidencias. | Añadir criterios/tests explícitos para `buscarNotas([], "algo")` → `[]` y sin coincidencias → `[]`. |

## Qué verifiqué
- **Alineación backlog ↔ spec:** comparé cada requisito de la fila `T9.3` del backlog con `Objetivo`, `Alcance` y `Criterios de aceptación` de `specs/T9.3.md`.
- **Detección de alcance extra y decisiones inventadas:** revisé `Alcance` y `Criterios de aceptación` frente al mandato del backlog y las decisiones citadas (`D1`, `D2`).
- **Verificabilidad y ambigüedades:** revisé cada uno de los 6 puntos de `Criterios de aceptación` comprobando si tienen entrada, salida esperada inequívoca y test asociado.
- **Reglas duras (`constitucion-software.md`):** contrasté la spec con las reglas C1–C9 incluidas en el prompt (en especial C5 y C7).
- **Chequeos deterministas:** verifiqué la sección «Chequeos deterministas ya detectados», que reporta «Sin hallazgos deterministas».

## Evidencia
Mandato en la fila del backlog:
```markdown
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |
```

Alcance extra en `specs/T9.3.md`:
```markdown
  - La búsqueda ignora los acentos: «café» y «cafe» coinciden entre sí.
  - Cada nota devuelta lleva su `titulo` con las coincidencias envueltas en `<mark>…</mark>`, para resaltarlas en pantalla.
```

Criterio ambiguo en `specs/T9.3.md`:
```markdown
4. El resultado respeta el orden esperado → test `tests/notas.test.js`: `test_orden` · Ejemplo: con tres notas que coinciden, `buscarNotas(notas, "a")` las devuelve en el orden esperado.
```

## Qué supuse
- Que el texto de `constitucion-software.md` conserva marcadores de plantilla (`<p. ej.: ...>`) en C5, por lo que evalué la regla C5 según su enunciado literal de ejemplo sobre no renderizar texto de usuario sin escapar.

## Qué no pude verificar
- El contenido actual de `src/notas.js`, `tests/notas.test.js` y `memoria.md` (definición completa de `D1` y `D2`), ni la ejecución de tests, al no tener acceso al repositorio ni a herramientas.

## Preguntas
1. ¿Se deben eliminar de `T9.3` la normalización de acentos y el resaltado con `<mark>…</mark>` para ceñirse al backlog, o se desea ampliar explícitamente el backlog?
2. Para `consulta vacía → []`, ¿una cadena solo con espacios (p. ej. `"   "`) debe tratarse también como consulta vacía y devolver `[]`?

