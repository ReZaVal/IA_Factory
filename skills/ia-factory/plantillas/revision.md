# revision.md — Cómo se especifica, construye, revisa y aprueba una tarea de código

Flujo multi-agente de IA Factory (`memoria.md D<n>`). Las decisiones viven en
`memoria.md`; aquí va solo el cómo. Ajusta `## 2` (qué carpetas son código) y
`## 3` (cómo se sirve la app para las capturas) al proyecto.

## 1. Roles y modelos
| Rol | Modelo | Dónde vive | Entrega |
|---|---|---|---|
| Planificador (Spec / SDD) | Claude Opus 5.5 | `.claude/agents/planificador.md` | `specs/TX.Y.md` |
| Auditor de spec | Gemini (`agy`, Neon por defecto) + chequeos deterministas | `scripts/revision/roles/spec.md`, `spec.mjs` | `.revision/TX.Y/spec.md` |
| Clasificador de vía (FTD / SDD) | determinista | `scripts/revision/via.mjs` | `.revision/TX.Y/via.md` |
| Constructor | Claude Sonnet 5.5 | `.claude/agents/constructor.md` | código + tests |
| Revisor 1 — Seguridad/Datos | Gemini (`agy`, Neon por defecto) | `scripts/revision/roles/seguridad.md` | `.revision/TX.Y/seguridad.md` |
| Revisor 2 — Lógica/Métricas | Gemini (`agy`, Hydrogen por defecto) | `scripts/revision/roles/logica.md` | `.revision/TX.Y/logica.md` |
| Revisor 3 — UI/Visión | Claude Sonnet 5.5 + capturas | `.claude/agents/revisor-ui.md`, `scripts/revision/roles/ui.md` | `.revision/TX.Y/ui.md` |
| Revisor 4 — Código/Estilo | Gemini (`agy`, Hydrogen por defecto) | `scripts/revision/roles/codigo.md` | `.revision/TX.Y/codigo.md` |
| Approver (Gatekeeper) | Claude Opus 5.5 | `.claude/agents/aprobador.md` | `.revision/TX.Y/veredicto.md` |

El **orquestador** lanza cada rol y pasa el material: puede ser la sesión
principal (quien lee `agente.md`) o `scripts/fabrica/fabrica.mjs`, que corre
los pasos 1-5 sin intervención (`## 3`, «Fábrica automática»). En los dos
casos la sesión principal lleva el resultado a `planner.md`. Los revisores Gemini
no son subagentes: los ejecuta el orquestador con
`node scripts/revision/gemini.mjs` (`## 3`). Los prompts comunes están en
`scripts/revision/roles/_contexto.md` y `_formato.md`; las reglas duras, en
`constitucion-<carril>.md` (raíz), que el script envía a cada revisor. El
auditor de spec es común a todos los carriles; los roles de seguridad, lógica
y UI y `capturas.sh` son los del carril software.

## 2. Cuándo se aplica
- **Siempre** en tareas que tocan código o tests (`<carpetas de código>`).
- **No** en tareas solo de documentación (auditorías de `normativa.md`,
  mantenimiento del harness): basta el checklist de cierre de `agente.md §6`.
- Revisor 3 (UI) solo si la tarea cambia algo visible; si no, su informe dice
  "no aplica" (lo escribe el orquestador) y el aprobador lo acepta.
- Tareas 🔒: el planificador no puede cerrar decisiones; la spec se escribe
  después de que el usuario decidió.

### Vía rápida (FTD) o cadena completa (SDD)
Las dos vías escriben y auditan la spec (pasos 1-2) y construyen con TDD. Lo
que cambia es la revisión (paso 4) y el merge:

| Vía | Revisores | Merge |
|---|---|---|
| **FTD** — arreglo menor | Seguridad + Código (+ UI si cambia algo visible); **no** corre Lógica | nunca automático: PR o confirmación del humano |
| **SDD** — todo lo demás | los 4 (UI «no aplica» si nada es visible) | automático solo con 4/4 y radio de impacto bajo (si el proyecto lo activó) |

Una tarea va por **FTD** solo si cumple **todo** (si no, SDD; ante la duda,
SDD):
- tiene fila en `planner.md §4` y no es 🔒;
- «Tocar» no incluye carpetas de código (alcance abierto), solo de tests;
- ≤ 3 archivos de código planeados (fila + «Archivos» de la spec) y, tras
  construir, ≤ 3 archivos y ≤ 60 líneas de código cambiadas (tests y
  `specs/` no cuentan), todas en archivos planeados;
- no toca el núcleo: dependencias (`package.json`, lockfiles…), CI
  (`.github/`), migraciones / esquemas / `db`, autenticación, sesiones,
  permisos, cifrado, secretos o tokens, `.env*`, `local_privado/`, la propia
  fábrica (`scripts/revision/`, `scripts/fabrica/`, `.claude/`) ni la
  constitución.

### Del veredicto al merge (gatekeeper e integración)
Con el commit ya confirmado en la rama de la tarea, `scripts/revision/integrar.mjs --tarea TX.Y --ronda N`
vuelve a pedir el veredicto a `gatekeeper.mjs` (no usa uno viejo) y actúa:

| Gatekeeper | Qué hace `integrar.mjs` |
|---|---|
| `RECHAZADO` (dictamen faltante o alterado, aprobador sin aprobar, suite roja al re-correrla) | nada |
| `PR` (núcleo, vía FTD o auto-merge apagado) | sube la rama y abre un PR para el humano |
| `MERGE` (4/4 vigentes, SDD, radio `bajo`, auto-merge activo) | abre el PR, espera el CI obligatorio y lo mezcla; si el CI falla o no reporta, queda abierto |

El auto-merge es opt-in: `--automerge` o `FABRICA_AUTOMERGE=1` (apagado por defecto), y solo en repos con la
protección de rama de `scripts/fabrica/proteger-rama.sh`. `--dry-run` cuenta qué haría sin subir nada.

## 3. Flujo de una tarea
1. **Spec:** subagente `planificador` → `specs/TX.Y.md`. Si deja preguntas
   abiertas, se resuelven con el usuario antes de seguir.
2. **Auditoría de la spec** (antes de escribir código):
   ```bash
   node scripts/revision/gemini.mjs spec --tarea TX.Y
   ```
   El script corre chequeos deterministas (`spec.mjs`: secciones de `## 4`,
   «No incluye», cada criterio con su «→ test», términos vagos, archivos fuera
   de «Tocar» de la fila del backlog, preguntas sin resolver) y Gemini audita
   de forma adversarial contra la fila de `planner.md §4` y la constitución:
   alcance extra (*scope creep*) y requisitos ambiguos son HIGH. Envía la spec
   y esa fila; no envía diff.
   - Con algún CRITICAL o HIGH → `planificador` corrige la spec y se audita de
     nuevo (máx. 2 rondas; si no queda limpia, se lleva al usuario: suele
     faltar una decisión o la fila del backlog está mal escrita).
   - Un HIGH que el orquestador considere falso positivo se anota con su
     razón en el informe; el aprobador lo verá.
   - Si el alcance extra es legítimo, se corrige primero la fila de
     `planner.md §4` (con el usuario), no la auditoría.
3. **Construcción:** subagente `constructor` con TDD hasta la suite de tests en
   verde, dentro de un worktree aislado de la tarea:
   ```bash
   scripts/fabrica/worktree.sh crear TX.Y      # rama fabrica/TX.Y; imprime la ruta
   scripts/fabrica/worktree.sh listar          # tareas en curso: ruta y limpio/sucio
   scripts/fabrica/worktree.sh limpiar TX.Y    # al cerrar; --forzar descarta cambios
   ```
   Por defecto en `<padre>/<repo>.fabrica/TX.Y` (fuera del repo, para que tests
   y búsquedas del principal no lo recorran; `FABRICA_WORKTREES` lo cambia).
   `.env.local` se enlaza, no se copia. Lo ignorado por git (`node_modules/`,
   entornos virtuales) no viaja: `FABRICA_PREPARAR` (entorno o `.env.local`,
   p. ej. `npm ci` o `pip install -r requirements.txt`) corre dentro del
   worktree al crearlo; si falla, el worktree se quita para reintentar.
   Sin él, la suite del constructor suele fallar por dependencias. Revisión y veredicto (pasos 4-5) corren
   en ese worktree. `limpiar` conserva la rama si tiene commits fuera de `HEAD`.
4. **Revisión (ronda N).** Primero la vía, con el código ya construido (en
   cada ronda: si el diff crece, una FTD escala a SDD):
   ```bash
   node scripts/revision/via.mjs --tarea TX.Y   # → .revision/TX.Y/via.md
   ```
   Luego, en paralelo, los revisores que diga `via.md` (`## 2`; en FTD se
   omite `logica`):
   ```bash
   node scripts/revision/gemini.mjs seguridad --tarea TX.Y
   node scripts/revision/gemini.mjs logica --tarea TX.Y
   <comando para servir la app>   # en otra terminal, para las capturas
   scripts/revision/capturas.sh TX.Y <url> [pantalla]
   ```
   y el subagente `revisor-ui` (lee las capturas); Código lo revisa Gemini (`gemini.mjs codigo`). Cada
   informe pasa por `evidencia.mjs`: el contrato común más lo de su rol
   (Seguridad: superficie de entrada y sondas; Lógica: sondas; UI: recorrido y
   cada captura citada; Código: `archivo:línea` y comandos; aprobador: «leído»
   dicho arriba). Uno inválido se reintenta y, si sigue inválido, falla la
   ronda. Como `agy` no ejecuta nada, Seguridad y Lógica escriben sus ataques y
   casos borde como datos, y un script los corre antes del veredicto:
   ```bash
   node scripts/revision/sondas.mjs --tarea TX.Y   # → evidencia/sondas.json
   ```
   `--base` (por defecto `HEAD`) define contra
   qué se compara; los archivos nuevos sin `git add` también se envían.
   `--carril` (por defecto `software`) elige qué `constitucion-<carril>.md`
   se envía.
5. **Veredicto:** subagente `aprobador` → `.revision/TX.Y/veredicto.md`.
   - CAMBIOS REQUERIDOS → los informes de la ronda pasan a
     `.revision/TX.Y/ronda-N/`, `constructor` corrige contra ese
     `veredicto.md` y deja `ronda-N/correcciones.md` → nueva ronda desde el
     paso 4 (máx. 3; si a la tercera no aprueba, la tarea está mal partida o
     falta una decisión: se lleva al usuario).
   - BLOQUEADO → se lleva al usuario.
   - APROBADO → el orquestador **propone** el commit; el usuario confirma
     (`agente.md §4`).
### Fábrica automática (pasos 1-5 en una orden)
```bash
node scripts/fabrica/fabrica.mjs TX.Y [--carril software] [--url <url>] [--solo-revision] [--reiniciar-rondas]
```
Crea (o reutiliza) el worktree y, dentro de él, corre: planificador (si no hay
`specs/TX.Y.md`; la del repo principal sin commitear se copia) → auditoría
(máx. 2 rondas con el planificador corrigiendo) → constructor → `via.mjs` →
los revisores de la vía en paralelo (UI «no aplica» lo escribe él) →
`sondas.mjs` → aprobador. En una tarea visible captura cada pantalla de
`escenarios.json` (`pantallas`; sin ellas, la URL de `--url`): los PNG los lee
`revisor-ui` y una versión WebP reducida va a `evidencia/` y se incrusta en la
página. `docs/evidencia/` guarda las capturas solo dentro de esa página. Con CAMBIOS REQUERIDOS archiva la ronda en `ronda-N/`, el
constructor corrige y repite desde `via.mjs`. Las 3 rondas son de la
**tarea**, no de la corrida: relanzar (también con `--solo-revision`) sigue
contando desde las `ronda-N/` que haya; con las 3 gastadas sale con `3` sin
llamar a ningún agente. Tras decidir o ajustar, el usuario relanza con
`--reiniciar-rondas`: el historial pasa a `intento-K/` y hay 3 rondas
nuevas. Deja `.revision/TX.Y/fabrica.md` con cada
paso, el costo de Claude y el veredicto de cada ronda; si escala, añade el
último veredicto para el usuario. Salida: `0` APROBADO · `2` CAMBIOS
REQUERIDOS tras 3 rondas (al usuario) ·
`3` BLOQUEADO o hace falta el usuario (spec con «Preguntas abiertas», spec
sin limpiar tras 2 rondas, rondas de revisión ya gastadas, cuota agotada, o tarea visible sin `--url`: sirve la app del
worktree y relanza con `--solo-revision --url <url>`) · `1` error.
- La fábrica, `planner.md` y `.claude/agents/` deben estar commiteados: el
  worktree sale de `HEAD`. `memoria.md` no hace falta: en cada corrida se copia la
  del repo principal a `.revision/TX.Y/memoria.md`, y el aprobador lee esa, así que
  una `Dn` recién tomada vale al relanzar.
- Cada rol Claude es un agente amnésico `claude -p --agent <rol>` con
  `--permission-mode acceptEdits` y `--permission-prompts none`: edita
  archivos del worktree; Bash solo para la suite (`FABRICA_TESTS`, por defecto
  `npm test`), git de lectura y lo que liste `FABRICA_PERMITIDOS` (reglas
  separadas por coma, p. ej. `Bash(make lint:*)`); `git commit`, `push`,
  `merge`, `rebase` y `reset`, negados. Lo no permitido se niega solo. Las
  variables van en el entorno o en `.env.local` (`FABRICA_CLAUDE` cambia el
  binario de `claude`).
- **Carril investigación:** el constructor y el aprobador necesitan correr los verificadores
  del corpus y el script de análisis del proyecto; añádelos en `.env.local`, p. ej.
  `FABRICA_PERMITIDOS=Bash(node scripts/investigacion/corpus.mjs:*),Bash(node scripts/investigacion/verificar-doi.mjs:*),Bash(node scripts/<analisis>.mjs:*)`
  (`verificar-doi.mjs` consulta Crossref por red). Sin ellos no pueden cumplir el checklist
  de `dominio-investigacion.md`; la fábrica sí los corre por su cuenta cada ronda.
- No hace commit ni merge: con APROBADO, el orquestador propone el commit.

#### Modo grupo
```bash
node scripts/fabrica/fabrica.mjs grupo GN [--carril software] [--url <url>] [--solo-revision] [--desde TX.Y]
node scripts/fabrica/fabrica.mjs grupo GN --proponer
```
`GN` sale de la tabla «Grupos» de `planner.md`. Las tareas corren en orden en
**un mismo worktree** (el de la primera), cada una con su ciclo completo. La
fábrica se detiene **una sola vez** (salida `3`): al terminar el grupo, ante un
supuesto bloqueante sin confirmar, o si una tarea no se aprueba (cuota, rondas
gastadas, tarea visible sin `--url`…); nunca construye sobre un supuesto sin
confirmar. Deja `.revision/GN/evidencia.html` (la página del grupo, con
«Necesita tu OK» arriba) y `.revision/GN/fabrica.md`. El estado vive en
`.revision/GN/grupo.json`: relanzar salta las tareas aprobadas.
- **Confirmar un supuesto** es registrar una `Dn` en `memoria.md` que cite
  `TX.Y/sN` (el id del supuesto) y relanzar: la fábrica la lee del repo
  principal y sigue. **Rechazarlo**: ajusta la spec y relanza con
  `--desde TX.Y` (esa tarea y las siguientes vuelven a correr con rondas nuevas).
- **Tras el visto bueno** de la página, `--proponer` registra la evidencia en
  `docs/evidencia/GN/` (`D15`) y escribe `.revision/GN/commits.md`: un commit
  por tarea con los archivos que esa tarea cambió (la evidencia va en el último).
  La fábrica no los ejecuta: los confirma el dueño.
- Límite: los archivos se reparten por tarea según lo que estaba sin commitear
  al empezar; un archivo que dos tareas editan queda en el commit de la primera.

6. **Cierre:** fila en `planner.md §6` con el veredicto y el número de rondas.
   `.revision/` es efímera (ignorada por git); lo que importa queda en la
   bitácora, en `learn.md` (si salió un error) o en `memoria.md` (si salió una
   decisión).

## 4. Plantilla de spec (`specs/TX.Y.md`)
```markdown
# TX.Y — <nombre>
- Fase / dueño: <fase> / `<doc>` · Dependencias: <IDs ✅>
- Decisiones que aplica: `Dn`, `Dm`

## Objetivo
<qué cambia para el usuario, en 2-3 líneas>

## Alcance
- Incluye: <...>
- No incluye: <... — para que nadie lo agregue "de paso">

## Archivos
<qué se crea / toca>

## Criterios de aceptación
1. <verificable> → test `<archivo>`: <nombre del caso> · Ejemplo: `<llamada literal>` → `<valor esperado>`
2. <verificable en UI> → captura en la ruta `</ruta>`: <qué debe verse>

## Supuestos
<cada decisión que no está en una `Dn` ni en el backlog, con sus opciones; "Ninguno" si no hay.
Una inferencia sin respaldo no va en «Riesgos»: es pregunta abierta.>

## Riesgos y migración
<estado guardado, compatibilidad, datos personales; "ninguno" si no aplica>

## Preguntas abiertas
<o "Ninguna">
```
Las specs se versionan y no se borran: son el contrato de cada tarea cerrada.
No reemplazan al backlog (`planner.md §4`) ni a las decisiones (`memoria.md`).

## 5. Severidades y regla de aprobación
Formato común de informes: `scripts/revision/roles/_formato.md`
(CRITICAL / HIGH / MEDIUM / LOW).
- Un CRITICAL confirmado por el aprobador → **BLOQUEADO**.
- Un HIGH confirmado o un criterio de la spec sin cumplir → **CAMBIOS REQUERIDOS**.
- MEDIUM/LOW no bloquean; si se dejan, quedan como tarea nueva o nota en la
  bitácora, nunca "de paso".
- Un hallazgo descartado por el aprobador lleva su razón en el veredicto.

## 6. Configuración de Gemini
- **Motor por defecto, sin clave:** `agy` (Antigravity CLI) con tu cuenta de
  Google. Instálalo, inicia sesión una vez con `agy` y comprueba con
  `node scripts/revision/gemini.mjs --modelos`. Si `agy` no está en el `PATH`,
  usa `AGY_BIN`.
- **Modelo:** por defecto uno por rol (`D20`): Seguridad `gemini-4-neon-medium`,
  Lógica y Código `gemini-4-hydrogen-medium`; un rol sin entrada usa Neon. Se cambia con
  `AGY_MODEL_<ROL>` (p. ej. `AGY_MODEL_LOGICA`) o, para todos los roles, con
  `AGY_MODEL`, en el entorno o en `.env.local`; manda `AGY_MODEL_<ROL>`, luego
  `AGY_MODEL`. `GEMINI_MODEL` no aplica a este motor.
- **Ver y asignar los modelos de todos los roles (`D27`):** `node scripts/revision/roles.mjs listar` muestra cada
  rol (agentes de Claude instalados y revisores Gemini) con su modelo y de dónde sale (defecto, `.env.local` o
  entorno), más los modelos que ofrece `agy`. `node scripts/revision/roles.mjs asignar <rol> <modelo>` valida y
  escribe `.env.local`; sin argumentos, en una terminal, pregunta rol y modelo. Gemini: `AGY_MODEL_<ROL>`
  (el modelo debe estar en `agy models`). Claude: `FABRICA_MODEL_<ROL>` (p. ej. `FABRICA_MODEL_REVISOR_UI`),
  que la fábrica pasa como `--model` y pisa el `model:` del agente; acepta `opus`, `sonnet`, `haiku` o un id
  `claude-*` (no hay lista que consultar sin clave). Sin asignar, no cambia nada.
- **Otro proveedor (p. ej. OpenAI, `D27`):** no viene construido ni pide clave. Para añadir uno, agrega su motor a
  `MOTORES` y una función que tome `{ system, prompt, model }` y devuelva el informe, junto a `callAgy`/`callGemini`
  en `gemini.mjs`; el informe debe pasar `cumpleFormato` y `evidencia.mjs` como cualquier otro. `roles.mjs` solo
  conoce `agy` y Claude hasta que lo extiendas.
- **Seguridad usa Neon directo (`D24`):** sin `AGY_MODEL_SEGURIDAD` ni `AGY_MODEL`, Seguridad corre con
  `gemini-4-neon-medium`, sin preguntar. Si Neon deja de ofrecerse, fija otro modelo con esas variables.
- **Seguridad de `agy`:** corre siempre en `--mode plan`, desde una carpeta
  temporal y con el material dentro del prompt. Sin `plan` puede escribir,
  incluso fuera de la carpeta de trabajo. Si el árbol cambia, el informe se
  descarta. Una respuesta vacía o sin el formato de `_formato.md` se reintenta
  hasta 3 veces y luego falla: nunca cuenta como aprobación.
- **Con clave (opcional):** `GEMINI_MOTOR=api`, `GEMINI_API_KEY` y
  `GEMINI_MODEL` en el entorno o en `.env.local` (ignorado por git). Nunca en
  el repo, en un `.md` ni en el chat. Los modelos Pro requieren facturación
  activa: en la capa gratuita responden 429 con `limit: 0`.
- **Errores de la API:** `gemini.mjs` reintenta hasta 3 veces los 503 y los 429
  por minuto (backoff con jitter, o la espera que pida la API). Con `limit: 0`,
  cuota diaria agotada o 404 falla de inmediato y dice qué hacer.
- **Revisor de respaldo (opt-in, `1.2.0`):** con `FABRICA_RESPALDO=claude` en `.env.local`, si el motor Gemini falla
  (cuota, 503, respuesta sin formato) el informe lo escribe Claude (`FABRICA_RESPALDO_MODELO`, por defecto
  `claude-sonnet-5-5`), sin herramientas, con la misma constitución y spec. La cabecera del informe dice qué modelo
  respondió (`modelo: claude/...`). **Ojo:** así el código sale también a Anthropic, igual que con el constructor.
  Sin la variable, nada cambia.
- **Huella del código revisado (`1.2.0`):** cada informe lleva `base_sha` (el SHA del base al revisar) y `arbol` (hash
  del contenido del diff). El gatekeeper lo recalcula y rechaza un informe si el código cambió después de revisar, o si
  el informe no trae huella (los informes de la 1.1 hay que regenerarlos). Un informe de la misma ronda sirve tras
  el commit: la huella no depende de si los archivos están en el índice o en un commit.
- **Cierre del gatekeeper (`1.2.0`):** `gatekeeper.json` y la salida traen `estado`: `DONE` (MERGE), `DONE_WITH_FOLLOWUPS`
  (PR: lo que hay que revisar a mano) o `BLOCKED` (RECHAZADO: se lleva al usuario).
- **Cuota agotada (cualquier motor, también Claude):** la fábrica sale con `3`
  y dice con qué orden relanzar cuando se reinicie; no gasta ronda.
- **Qué sale a Google:** `_contexto.md`, la constitución del carril, la spec,
  la fila de la tarea en `planner.md §4` (auditor de spec), el diff, los
  archivos nuevos y `evidencia/matriz.md`. Las capturas no: las lee `revisor-ui` (Claude).
  En los carriles ML e investigación, Seguridad y Lógica reciben además, aunque no
  hayan cambiado: `dominio-datos.md` (ML) o `dominio-investigacion.md` y las fuentes
  de `research/corpus/*.md` (sin README ni `_*`), y los resultados de los
  verificadores en `.revision/TX.Y/ml/` o `investigacion/`. **Revisa que no tengan
  nada sensible.** Un enlace simbólico en esas rutas, o más de 200 000 bytes, corta
  la revisión.
  El script aborta si el diff incluye `local_privado/` o archivos `.env`, y si
  algo que va al prompt (archivo nuevo, spec, `planner.md`, constitución, roles,
  matriz o material del carril) es un enlace simbólico. No detecta enlaces duros
  ni secretos copiados dentro de un archivo normal.
  **Solo proyectos personales (`D17`):** no uses `agy` con código de clientes ni de terceros ni con
  información confidencial; con una cuenta Google personal, Google puede usar y revisar lo que envías.
  Antes de enviar código privado, revisa los términos de tu
  plan: con la capa gratuita de la API, Google puede usar el contenido para
  mejorar sus productos.
- `.env.local` de ejemplo (todo opcional con `agy`):
  ```
  AGY_MODEL_LOGICA=gemini-4-hydrogen-medium
  AGY_MODEL_SEGURIDAD=gemini-4-neon-medium   # opcional: es el defecto (D24)
  ```
