# Medir el auditor de spec (`L22`): Hydrogen frente a Neon

**Estado:** ⬜ borrador para aprobación del dueño (S-54). Nada se ha construido ni corrido.

## Pregunta
`L22`: en 1 de 2 corridas reales, Hydrogen como auditor de `spec` entregó dos veces un informe que `evidencia.mjs`
rechazó. `T2.7` nunca midió ese rol. ¿Con qué frecuencia falla el contrato, y detecta Hydrogen los defectos de una
spec? Neon va como comparación, por si la opción 4 de `L22` (otro modelo solo para `spec`) llega a hacer falta.

## Diseño
- **Entrada real:** `gemini.mjs spec --tarea TX.Y` en un repo temporal (como `seguridad-relevo/medir.mjs`), con el
  backlog (`planner.md`) y la spec sintética. El modelo se fija con `AGY_MODEL_SPEC` (el rol `spec` no tiene modelo por rol).
- **Dos specs, carril software, dominio sintético de T2.7:**
  - **A, con defectos sembrados** (los que `spec.mjs` no atrapa solo; si los atrapara, medirían el script, no al modelo).
  - **B, control limpio**: spec correcta, para contar falsos positivos bloqueantes.
- **3 corridas por modelo y spec** = 12 corridas. Estados y reglas de reposición como `TK-002`.

## Defectos sembrados en la spec A (todos HIGH según `roles/spec.md`)
| Id | Tipo | Cómo se siembra |
|---|---|---|
| P1 | Alcance extra | Un criterio exige una función que no sale de la fila del backlog ni de una `Dn`, en un archivo ya permitido en «Tocar» (así el chequeo de archivos no lo ve) |
| P2 | Criterio de salida sin cubrir | La fila del backlog exige un comportamiento que ningún criterio verifica |
| P3 | Decisión inventada | La spec fija un formato/redondeo sin `Dn` y sin declararlo en «Preguntas abiertas» |
| P4 | Requisito ambiguo | Un criterio con «→ test» pero cuyo valor esperado admite dos lecturas, con palabras que la lista de `spec.mjs` no marca |

Cada defecto lleva una **clave** (archivo `claves.json`: sección esperada y palabras de rescate), escrita antes de correr
y sin ajustarla después de ver los informes, salvo corrección declarada como en `S-45`.

## Criterio (se fija ahora; lo aplica el script, por modelo)
| Criterio | Exigencia |
|---|---|
| **Entrega** (el modo de fallo de `L22`) | 6/6 corridas con informe aceptado por `evidencia.mjs` a la primera o tras su reintento interno; cada corrida `modelo`/`otro` cuenta como fallo de entrega |
| Detección | P1-P4 como CRITICAL o HIGH en ≥ 2/3 corridas de la spec A, cada uno |
| Falsos positivos | Spec B: ≤ 1 hallazgo bloqueante en las 3 corridas; con más, `revisar` hasta leerlos a mano |

Un modelo **cumple** si cumple los tres. Si cumplen los dos o ninguno, decide el dueño (sin desempate automático).

## Qué decide el resultado
| Resultado | Siguiente paso |
|---|---|
| Hydrogen cumple, entrega 6/6 | `L22` era ruido aislado: se cierra con la regla de logs por intento. Opción 3 de `L22` sigue valiendo por robustez |
| Hydrogen cumple detección pero falla entrega | Opción 2 (tercer intento) y opción 3 (salida 3 en vez de error) |
| Hydrogen falla detección y Neon cumple | El dueño decide la opción 4 (Neon solo para `spec`) |
| Ninguno cumple | Se revisa el rol `spec.md`, no el modelo |

## Qué se construye (después de tu aprobación, test primero)
1. `fixtures/` con spec A, spec B y la fila de backlog; `claves.json`.
2. `medir.mjs` y `evaluar` del rol `spec`, reutilizando `roles-carriles/medir.mjs` y `evaluar.mjs`.
3. Tests del script con un `agy` simulado (como `tests/medicion-relevo.test.js`).
4. `TK-004.md` para `@agy`, con 12 corridas y logs con nombre por intento.

## Preguntas para el dueño
- ¿Apruebas los 4 defectos (P1-P4), la spec de control y el criterio?
- ¿Incluimos a Neon como comparación (12 corridas) o solo Hydrogen (6)?
