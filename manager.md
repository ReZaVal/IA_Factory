# manager — Director de IA Factory

Dice en qué orden va el trabajo, qué documento manda en cada pieza y cuándo una
fase está lista. Las tareas están en `planner.md`.

## Mapa de documentos
| Documento | Responde a |
|---|---|
| `agente.md` | Cómo opera el agente en este repo (entrada) |
| `memoria.md` | ¿Qué se decidió y por qué? ¿Qué falta confirmar? |
| `planner.md` | Tareas, sesiones y cronograma |
| `learn.md` | Errores detectados y propuestas que llegan de proyectos cliente |
| `propuesta_t_cnica_universal_ai_factory.md` | La visión objetivo (no se edita; los ajustes viven en `memoria.md`) |
| `skills/ia-factory/SKILL.md` | El producto: metodología que se instala en proyectos |
| `skills/ia-factory/plantillas/` | El producto: archivos que copia `instalar.sh` |
| `CHANGELOG.md` | Qué cambió en cada versión del producto |
| `manager.md` (este) | Orden de fases y criterio de salida |

Regla de oro: decisión que cambia → `memoria.md` primero, luego producto y
plan. Error detectado → `learn.md` antes de corregirlo.

## Contexto activo
- **En qué estoy (S-41, 2026-11-29):** no hay fase activa. Las tareas de las
  fases 1-4 están ✅; solo quedan las postergadas (`T6.1`, `T6.2`, Fase 7).
  Antes de abrir una tarea nueva, el dueño elige cuál. El historial sesión a
  sesión está en `planner.md §6`; las decisiones (`D1`-`D21`), en `memoria.md §3`.
- **Revisores (`D20`, provisional):** Neon en Seguridad (`D24`), Hydrogen en Lógica,
  cableado por rol (S-40) y verificado con llamadas reales a `agy` (S-41).
  `automerge` sigue apagado.
- **Pendiente de probar:**
  - Roles de ML e investigación con defectos sembrados (fuga de datos, cita
    inventada, DOI falso, cifra pegada a mano): sus corridas de prueba no midieron detección.
  - Evidencia de API (`T1.15`) con una API real; S-18 solo registra un servidor de prueba.
- **Brecha de la Fase 2:** la plantilla `fabrica.yml` solo exige `tests`
  (`radio` informa); no revisa dictámenes. El bloqueo por dictamen faltante o
  alterado está en el gatekeeper (`integrar.mjs`), no en CI como pide el criterio
  de salida. Falta que el dueño decida: llevarlo a CI o ajustar el criterio.
- **Errores abiertos (`learn.md`):** `L21` (Argon ya no existe; Neon lo reemplaza, `D24`; antes Seguridad fallaba con el modelo por
  defecto), `L6`, `L12`; `L9` mitigado. (`L20` ✅, S-44.)
- **Del dueño:** `P1`, `P4`, `P5`. Sin registro revisado de visto bueno para la
  lista de rutas de núcleo (S-23) ni para la constitución de investigación (S-31).
- **Próximos pasos:** medir los roles de ML e investigación
  (`docs/superpowers/spikes/roles-carriles/plan.md`): criterio aprobado y `medir.mjs` listo (S-45); control de DOI
  falso ✅ (S-46); `TK-001` paró sin corridas
  válidas (S-47, `L21`); relevo de Seguridad: `TK-002` midió Neon y Hydrogen (S-48);
  el dueño eligió Hydrogen y consultar siempre Hydrogen o Neon (`D22`, `D24`, S-49); cableado en `gemini.mjs` (S-50). Los 3 repos de prueba ya traen la fábrica actual y Hydrogen (S-51). Los repos de prueba tienen una copia
  anterior de la fábrica.

## Mapa de extractos por fase
### Fase 1 — Núcleo del pipeline
| Tarea | Leer | Tocar |
|---|---|---|
| T1.1 | `memoria.md H4, P3`; propuesta §3, §6 | `memoria.md §3`; `SKILL.md` («Los cinco documentos», «Plantillas») |
| T1.2 | `memoria.md D8`; `plantillas/revision.md`; `gemini.mjs` (armado del prompt) | `skills/ia-factory/carriles/software/`; `gemini.mjs`; `roles/_contexto.md`; `instalar.sh`; `tests/` |
| T1.3 | propuesta §5 Fase 2; `plantillas/revision/scripts/revision/gemini.mjs` (`buildSystem`, `ROLES`); `learn.md L2` | `gemini.mjs`, `spec.mjs`, `roles/spec.md` (núcleo), `tests/` |
| T1.4 | propuesta §5 Fase 1; `plantillas/revision.md ## 2-3` | `revision.md`, script de clasificación en `scripts/revision/`, `tests/` |
| T1.5 | propuesta §2.3 | `plantillas/revision/scripts/fabrica/worktree.sh`, `instalar.sh`, `tests/` |
| T1.6 | `revision.md ## 3`; `memoria.md D9, D10, P5` | `scripts/fabrica/fabrica.mjs`, `revision.md`, `tests/fabrica.test.js` |
| T1.7 | propuesta §5 Fase 5; `fabrica.mjs` (`correrPipeline`, `SALIDA`) | `fabrica.mjs`, `constructor.md`, `revision.md ## 3`, `tests/fabrica.test.js` |
| T1.8 | `memoria.md D13`; `learn.md L8` | `gemini.mjs`, `fabrica.mjs`, `revisor-ui.md`, `revision.md ## 6`, `tests/agy.test.js` |
| T1.9-T1.15 | `memoria.md D14`, `D16`; `docs/superpowers/specs/2026-11-03-evidencia-verificable-design.md` (sección que cite la fila del backlog) | Ver columna «Tocar» de `planner.md §4` |

## Fases del proyecto
### Fase 0 — Instalación del harness ✅
Criterio de salida: un modelo sin contexto sabe qué tarea toca. ✅

### Fase 1 — Núcleo del pipeline
Criterio de salida: en un repo de prueba, `fabrica TX.Y` lleva una tarea de
software de la spec al veredicto del approver (con auditoría de spec, vía
FTD/SDD, worktree aislado y hasta 3 rondas) sin intervención humana, y
`instalar.sh` sigue funcionando para proyectos 1.0.

### Fase 2 — Gatekeeper determinista y auto-merge
Criterio de salida: con 4/4 y bajo riesgo el cambio entra a `main` solo; con
riesgo de núcleo se abre un PR; un dictamen faltante o alterado, o un test rojo,
lo bloquea en CI aunque el agente diga lo contrario.

### Fase 3 — Carril ML · Fase 4 — Investigación
(La Fase 5, multimedia, se retiró: `D21`.)
Criterio de salida de cada uno: constitución del carril, revisores y
herramientas propios, y el pipeline completo en verde sobre un proyecto de
prueba del carril.

### Fase 6 — Codex (postergada) · Fase 7 — Ingesta asíncrona (postergada)
Se definen al activarse (`D6`, `D7`).

## Estado actual
| Fase | Estado |
|---|---|
| 0 — Harness | ✅ (`D1`-`D7`) |
| 1 — Núcleo del pipeline | ✅ con salvedades (S-11), `T1.1`-`T1.15` |
| 2 — Gatekeeper y auto-merge | 🟡 `T2.1`-`T2.7` ✅; criterio de salida incompleto en CI; `automerge` apagado (`D20`) |
| 3 — ML | ✅ con salvedades (S-30) |
| 4 — Investigación | ✅ con salvedades (S-35) |
| 5 — Multimedia | ❌ retirada (`D21`) |
| 6 — Codex | ⬜ postergada |
| 7 — Ingesta | ⬜ postergada |

## Cómo retomar
`agente.md` → «Contexto activo» → `memoria.md §5` → `planner.md §3-§4`.
