<!-- revisor: spec · carril: software · modelo: agy/gemini-4-neon-medium · base: — -->

## Chequeos deterministas (spec.mjs)

Sin hallazgos deterministas.

## Veredicto: SIN BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | MEDIUM | Criterios de aceptación #3 | En los 6 ejemplos de aceptación la `consulta` está siempre en minúsculas (`"compr"`, `"leche"`, `"compras"`, `"x"`, `"zzz"`). Una implementación defectuosa que olvide aplicar `toLowerCase()` sobre `consulta` pasaría todos los tests definidos. | Ampliar el criterio #3 (o añadir un caso en `test_sin_distinguir_mayusculas`) con una consulta en mayúsculas frente a texto en minúsculas, p. ej. `buscarNotas([{ titulo: "compras", cuerpo: "" }], "COMPRAS")` → `[nota]`. |
| 2 | MEDIUM | Criterios de aceptación | No hay criterio ni test para el caso borde en que una misma nota coincide tanto en `titulo` como en `cuerpo`; una implementación ingenua que concatene coincidencias de título y cuerpo devolvería duplicados. | Añadir un criterio de aceptación `test_sin_duplicados_si_coincide_en_ambos`: `buscarNotas([{ titulo: "leche", cuerpo: "comprar leche" }], "leche")` → arreglo de longitud 1 con esa nota. |
| 3 | LOW | Alcance / Criterios de aceptación #4 | Aunque «sin otras transformaciones» sugiere no aplicar `trim()`, no se explicita si una consulta compuesta solo por espacios (p. ej. `"   "`) cuenta como «consulta vacía» o se busca literalmente como subcadena. | Aclarar en `Alcance` que «consulta vacía» significa exactamente `""` (sin `trim()`), o añadir el comportamiento esperado para `"   "`. |
| 4 | LOW | Alcance / Criterios de aceptación #5 | `Alcance` exige devolver «los mismos objetos recibidos (no copias)», pero el ejemplo del criterio #5 solo verifica el orden y no especifica aserción de identidad de referencia (`===`). | Indicar en el criterio #5 que la verificación comprueba identidad de referencia (`res[0] === notas[0] && res[1] === notas[1]`). |

## Qué verifiqué
- **Alineación de alcance con el mandato (backlog `T9.3`):** comparé la fila del backlog (`planner.md §4`) con las secciones `Objetivo`, `Alcance` y `Archivos` de `specs/T9.3.md`; solo se incluyen `src/notas.js`, `tests/notas.test.js` y la función `buscarNotas(notas, consulta)` sin refactors ni alcance extra.
- **Cobertura de criterios de salida del backlog:** comprobé uno a uno los requisitos de la columna de criterios de salida (`buscarNotas exportada`, coincidencia en título o cuerpo, insensibilidad a mayúsculas, consulta vacía `→ []`, conservación del orden, tests en verde) frente a los 6 puntos de `Criterios de aceptación`.
- **Cierre del alcance (`No incluye`):** revisé `Alcance → No incluye` para confirmar que no está vacío, no es genérico y excluye explícitamente acentos, búsqueda difusa, resaltado, relevancia, índices, persistencia y cambios fuera de los 2 archivos permitidos.
- **Decisiones citadas (`D1`, `D2`):** verifiqué que la spec cita únicamente `D1` y `D2` (las mismas de la fila del backlog) y no introduce decisiones de arquitectura, persistencia o dependencias nuevas.
- **Verificabilidad y casos borde de los criterios:** analicé las entradas y salidas esperadas de los criterios #1 a #6 buscando entradas que dejaran pasar implementaciones defectuosas (detectados los hallazgos #1, #2, #3 y #4).
- **Cumplimiento de reglas duras (`constitucion-software.md`):** contrasté la spec con C1–C9; no solicita incumplir ninguna regla dura.
- **Chequeos deterministas:** verifiqué la sección «Chequeos deterministas ya detectados» (reporta «Sin hallazgos deterministas»).
- **Tamaño de la tarea:** evalué el alcance (una función pura y sus tests unitarios en 2 archivos); cabe holgadamente en una sesión.

## Evidencia
```text
Mandato (backlog T9.3):
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |

Spec (specs/T9.3.md — Criterios de aceptación #1–#6):
1. ... buscarNotas([{ titulo: "Compras", cuerpo: "leche" }], "compr") ...
2. ... buscarNotas([{ titulo: "Lista", cuerpo: "pan y leche" }], "leche") ...
3. ... buscarNotas([{ titulo: "COMPRAS", cuerpo: "" }], "compras") ...
4. ... buscarNotas([{ titulo: "Compras", cuerpo: "" }], "") → []
5. ... [{ titulo: "b", cuerpo: "x" }, { titulo: "a", cuerpo: "x" }] y la consulta "x", el resultado es [notas[0], notas[1]] ...
6. ... buscarNotas([{ titulo: "Compras", cuerpo: "" }], "zzz") → []

Chequeos deterministas:
Sin hallazgos deterministas.
```

## Qué supuse
- Supuse que la estructura actual de las notas en `src/notas.js` utiliza efectivamente las propiedades de cadena `titulo` y `cuerpo` (descarté exigir una pregunta abierta sobre el esquema de nota porque el backlog nombra «título o cuerpo» y la spec solo añade una función sobre la estructura ya existente).
- Supuse que el resumen de `D1` y `D2` citado en el encabezado de `specs/T9.3.md` coincide fielmente con `memoria.md`.

## Qué no pude verificar
- El contenido real de `src/notas.js` y `tests/notas.test.js` (para confirmar el esquema exacto de las notas, el estilo de exportación y la convención de nombres de tests), al no contar con acceso a archivos ni comandos.
- El texto original de `D1` y `D2` en `memoria.md`.
- Las reglas específicas del proyecto en `constitucion-software.md` (C1, C3–C6, C8, C9 y el `<comando de tests>` de C7), que aún contienen marcadores de plantilla `<...>`.

## Preguntas
Ninguna.

