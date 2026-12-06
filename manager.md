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
- **En qué estoy (S-62, 2026-12-02):** no hay fase activa. Las tareas de las
  fases 1-4 están ✅; quedan `T1.16` (comando de roles, `D27`) y `T1.17` (aprobador y revisor de código a Hydrogen, `D28`) y la Fase 7 postergada.
  Antes de abrir una tarea nueva, el dueño elige cuál. El historial sesión a
  sesión está en `planner.md §6`; las decisiones (`D1`-`D28`), en `memoria.md §3`.
- **Revisores (`D20`, provisional):** Neon en Seguridad (`D24`), Hydrogen en Lógica,
  cableado por rol (S-40) y verificado con llamadas reales a `agy` (S-41).
  `automerge` sigue apagado.
- **Medición de roles (`TK-005`, S-62):** ML e investigación con defectos
  sembrados: 12/12 corridas ok, 8/8 defectos detectados 3/3 (Neon y Hydrogen).
  Investigación/Seguridad quedó en `cumple` tras corregir la fixture (`TK-005b`).
- **Evidencia de API (`T1.15`):** probada con una API real (Mokpeon, S-63): pasa lo que cumple la spec y falla el defecto sembrado. Falta: cookies entre peticiones y el pipeline completo con el probador sobre una API.
- **Brecha de la Fase 2:** cerrada (`D25`, S-61): el criterio de salida se ajustó a lo que hay (tests en CI, dictamen en el gatekeeper).
- **Errores abiertos (`learn.md`):** ninguno 🔴. `L12` mitigado (ahora se registran las denegaciones; cierra al leer las de una corrida real); `L9` mitigado (falta pedir llamadas en UTC, Lima y Tokio a la suite del proyecto); `L22` mitigado (`D23`). `L21` y `L6` ✅ (S-61).
- **Del dueño:** `P1`-`P9` resueltas. Lista de núcleo (S-23) y constitución de investigación (S-31) aprobadas (`D26`). `instalar.sh` exige `C14` en el carril investigación (S-62).
- **Pendiente de decidir:** si `.claude/` se ignora en `.gitignore` o se versiona.
- **Próximo paso:** abrir `T1.16` y `T1.17` cuando el dueño lo indique; `.claude/` ya se ignora (`54f34ab`), pendiente quitar la línea de «Pendiente de decidir».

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
| T1.16-T1.17 | `memoria.md D17`, `D20`, `D24`, `D27`, `D28`; `revision.md ## 6`; `gemini.mjs` (`loadConfig`, `listModels`) | Ver columna «Tocar» de `planner.md §4` |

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
lo bloquea aunque el agente diga lo contrario: el test rojo, en CI (`fabrica.yml`); el dictamen
faltante o alterado, en el gatekeeper (`integrar.mjs`), antes de abrir el PR o integrar (`D25`).

### Fase 3 — Carril ML · Fase 4 — Investigación
(La Fase 5, multimedia, se retiró: `D21`.)
Criterio de salida de cada uno: constitución del carril, revisores y
herramientas propios, y el pipeline completo en verde sobre un proyecto de
prueba del carril.

### Fase 6 — Codex (retirada, `D27`) · Fase 7 — Ingesta asíncrona (postergada)
Fase 6 sale del plan; Fase 7 se define al activarse (`D7`).

## Estado actual
| Fase | Estado |
|---|---|
| 0 — Harness | ✅ (`D1`-`D7`) |
| 1 — Núcleo del pipeline | ✅ con salvedades (S-11), `T1.1`-`T1.15`; `T1.16`-`T1.17` ⬜ |
| 2 — Gatekeeper y auto-merge | 🟡 `T2.1`-`T2.7` ✅; criterio de salida ajustado (`D25`); `automerge` apagado (`D20`) |
| 3 — ML | ✅ con salvedades (S-30) |
| 4 — Investigación | ✅ con salvedades (S-35) |
| 5 — Multimedia | ❌ retirada (`D21`) |
| 6 — Codex | ⬜ postergada |
| 7 — Ingesta | ⬜ postergada |

## Cómo retomar
`agente.md` → «Contexto activo» → `memoria.md §5` → `planner.md §3-§4`.
