# memoria.md — Decisiones y contexto de IA Factory

Fuente de verdad de las decisiones. Nunca re-proponer algo que ya está aquí sin
que el usuario pida revisarlo.

## 1. Contexto del proyecto
- **Qué es:** IA Factory 1.0.0 (2026-11-02) — plugin de Claude Code + 
  `instalar.sh` que instala en otros proyectos el harness multi-sesión (SDD) y
  un módulo de revisión multi-agente (planificador, constructor y approver
  Claude Opus 5.5; revisores de código y UI Claude Sonnet 5.5; auditor de spec
  y revisores de seguridad y lógica con Gemini vía `agy`, `D13`). Nació del skill
  `harness-agente-multisesion` y del caso Supervisión de Contratistas (D15 allí).
- **Repo:** `/home/renzo/IA Factory` (WSL), remoto privado
  `github.com/ReZaVal/IA_Factory`, rama `main`.
- **Objetivo vigente:** implementar la propuesta
  `propuesta_t_cnica_universal_ai_factory.md` ("Universal AI Factory" v2.0)
  con los ajustes de §3.

## 2. Análisis de la propuesta (S-01, 2026-11-02)
Contraste con IA Factory 1.0. Observaciones, no decisiones.
- **H1 — Ya existe:** spec por tarea (SDD), constructor TDD, 4 revisores en
  paralelo, approver con 3 rondas y escalamiento, bloqueo de datos sensibles.
- **H2 — Nuevo y local:** carriles con `constitution.md`, auditoría
  adversarial de la spec antes de construir, vía rápida FTD vs SDD, worktree
  por tarea, script de radio de impacto, tercer proveedor (Codex).
- **H3 — Nuevo con infraestructura:** ingesta por webhooks y motor asíncrono
  (servicio siempre encendido); gatekeeper que bloquee de verdad (un hook local
  se salta con `--no-verify`; hace falta CI con checks obligatorios y
  protección de rama, que en repos **privados** exige GitHub Pro/Team).
- **H4 — Choques con el harness:** el "Brain" `02-DOCS/wiki/` frente a los
  cinco documentos del núcleo; `spec.md`/`plan.md`/`tasks.md` frente a
  `planner.md` + `specs/TX.Y.md`; merge sin humano frente al principio §7 del
  harness.
- **H5 — Modelos de la propuesta desactualizados** (Claude 3.5, Gemini 2.5,
  GPT-4o): se usan los vigentes al implementar.
- **H6 — "Firmas criptográficas" de los revisores:** si la clave de firma está
  en la misma máquina donde corre el agente, el agente puede firmar por su
  cuenta. La garantía real la da que el CI recalcule (tests, gatekeeper) y no
  confíe en lo que el agente declara.

## 3. Decisiones tomadas
### D1 — Se instala el harness en el propio repo de IA Factory
- **Decisión:** IA Factory se dirige con su propio harness (`agente.md`,
  `manager.md`, `memoria.md`, `planner.md`, `learn.md`), con entrada
  `CLAUDE.md`/`AGENTS.md` → `@agente.md`.
- **Razón:** implementar la propuesta lleva decenas de sesiones; además IA
  Factory se valida usándose a sí misma.
- **Alternativas rechazadas:** seguir con un `CLAUDE.md` de notas (sin plan ni
  memoria de decisiones); un tracker externo.
- **Impacto:** documentos de la raíz; las notas de desarrollo previas pasan a
  `agente.md §5`.

### D2 — Idioma: español
- **Decisión:** documentos, plantillas y comunicación en español.
- **Razón:** idioma del usuario y de los proyectos cliente.
- **Alternativas rechazadas:** inglés (fricción para quien mantiene).
- **Impacto:** todo el repo.

### D3 — Se implementa la propuesta "Universal AI Factory" por fases
- **Decisión:** la propuesta es el objetivo del proyecto, con estos ajustes:
  modelos vigentes (H5); el "Brain" se **mapea** al harness en vez de
  reemplazarlo (detalle en `T1.1`); se conserva `planner.md` como único
  backlog.
- **Razón:** pedido del usuario (S-01, 2026-11-02).
- **Alternativas rechazadas:** reescribir el producto con la topología literal
  de la propuesta (`.rsc/`, `01-TOOLS/`, `02-DOCS/wiki/`) — rompería los
  proyectos que ya usan 1.0 y duplicaría fuentes de verdad. *(Inferencia del
  agente; la estructura exacta se cierra en `T1.1`.)*
- **Impacto:** todo el backlog de `planner.md`.

### D4 — Autonomía: merge automático solo con 4/4 y radio de impacto bajo
- **Decisión:** con 4/4 aprobaciones y radio de impacto bajo, la fábrica hace
  merge sola; si el cambio toca el núcleo (definido por carril), abre un PR para
  el humano.
- **Razón:** elegido por el usuario (S-01).
- **Alternativas rechazadas:** humano confirma siempre (recomendación inicial
  del agente; más lento); merge siempre automático (sin freno para cambios de
  núcleo).
- **Impacto:** exige CI con checks obligatorios y protección de rama en el repo
  cliente (`H3`, `P2`); cambia el principio §7 del harness para proyectos que
  activen esta opción (debe ser **opt-in por proyecto**, inferencia a confirmar
  en `T2.1`).

### D5 — Carriles: software, ML, investigación y multimedia (multimedia retirado por `D21`)
- **Decisión:** se implementan los cuatro carriles.
- **Razón:** elegido por el usuario (S-01).
- **Alternativas rechazadas:** solo software.
- **Impacto:** fases 3-5 del plan; software primero porque ya tiene base.

### D6 — OpenAI (Codex) queda fuera por ahora _(reemplazada por `D27`)_
- **Decisión:** Gemini sigue como Revisor 1 en todos los carriles; Codex entra
  en una fase posterior.
- **Razón:** el usuario no tiene aún clave de OpenAI (S-01).
- **Alternativas rechazadas:** incorporarlo ya.
- **Impacto:** el script de revisores debe quedar preparado para un segundo
  proveedor externo sin reescribirse (Fase 6).

### D7 — Ingesta por webhooks y motor asíncrono, al final
- **Decisión:** primero el pipeline local por CLI; webhooks (Sentry, issues) y
  motor asíncrono en la última fase.
- **Razón:** elegido por el usuario (S-01): requieren servidor.
- **Alternativas rechazadas:** diseñar el motor y su hosting desde el inicio.
- **Impacto:** Fase 7 del plan.

### D8 — El "Brain" se mapea sobre el harness; constitución por carril en la raíz
- **Decisión:** en el proyecto cliente no se crea `02-DOCS/wiki/`. Mapeo:
  memoria y reglas → `memoria.md` + docs de dominio; `index.md` → «Mapa de
  documentos» y mapa de extractos de `manager.md`; `spec`/`plan`/`tasks` →
  `specs/TX.Y.md` + `planner.md` (`D3`); carpetas por carril y
  `constitution.md` → **`constitucion-<carril>.md` en la raíz**, uno por carril
  activo, registrado en el «Mapa de documentos» como doc de dominio. La
  constitución es la única fuente de las reglas duras del carril: el script de
  revisores la envía a Gemini y `_contexto.md` deja de repetirlas. `log.md` de
  despliegues: se decide en `T2.1` junto con el dictamen JSON. En el producto,
  lo propio de cada carril (plantilla de constitución, prompts de revisores,
  herramientas) vive en `skills/ia-factory/carriles/<carril>/`; el núcleo de
  revisión compartido sigue en `plantillas/revision/`.
- **Razón:** elegido por el usuario (S-02). Cada hecho en un solo lugar (§3 del
  harness), sin carpetas nuevas en el cliente, compatible con proyectos 1.0.
- **Alternativas rechazadas:** carpeta `carriles/<carril>/constitucion.md` en
  el cliente (una ruta más que recorrer); reglas del carril dentro de
  `memoria.md` (mezcla reglas permanentes con decisiones y engorda la lectura
  de cada sesión); `index.md` propio (duplica el mapa de `manager.md`);
  `fabrica-log.md` ya (aún no hay nada que registrar).
- **Impacto:** `T1.2` (plantilla + `gemini.mjs` + `_contexto.md` +
  `instalar.sh`); `SKILL.md` («Los cinco documentos»); `T2.1` decide el log.
  Riesgo: la constitución sale a la API de Google, así que no puede llevar
  nada sensible (§17).

### D9 — Vía rápida FTD: menos revisores, misma auditoría de spec, nunca merge solo
- **Decisión:** las dos vías (propuesta §5 Fase 1) escriben y auditan la spec
  y construyen con TDD. FTD (arreglo menor) corre Seguridad + Código (+ UI si
  es visible) y se salta Lógica; SDD corre los 4. Una FTD **nunca** hace merge
  automático: los revisores no corridos no cuentan como aprobación, así que no
  llega a 4/4 (`D4`) y siempre va a PR / confirmación humana. Criterios
  deterministas en `revision.md ## 2` (`via.mjs`): fila en el backlog y no 🔒,
  sin carpetas de código en «Tocar», ≤ 3 archivos y ≤ 60 líneas de código
  (sin tests ni `specs/`), todo planeado, nada de núcleo; ante la duda, SDD.
  Se reclasifica en cada ronda con el diff real (una FTD que crece escala).
- **Razón:** elegido por el usuario (S-06, 2026-11-03).
- **Alternativas rechazadas:** FTD sin auditor Gemini de spec y con menos
  revisores (recomendación inicial del agente); FTD sin auditoría pero con los
  4 revisores; contar a los omitidos como «no aplica» aprobado y permitir que
  una FTD entre sola a `main`.
- **Impacto:** `revision.md ## 2-3`, `scripts/revision/via.mjs`, aprobador;
  `T1.6` lo invoca antes de revisar; `T2.x` (radio de impacto) puede mover la
  lista de núcleo a la constitución de cada carril. Umbrales (3 / 60) son
  provisionales del agente: se ajustan con uso real.

### D10 — Agentes amnésicos de la fábrica: acceptEdits + lista blanca de Bash
- **Decisión:** `fabrica.mjs` lanza planificador, constructor, revisor de
  código y aprobador como `claude -p --agent <rol>` dentro del worktree con
  `--permission-mode acceptEdits` y `--permission-prompts none`. Bash solo
  para la suite del proyecto (`FABRICA_TESTS`, por defecto `npm test`), git
  de lectura (`diff`, `status`, `log`, `show`, `ls-files`) y lo que el
  proyecto liste en `FABRICA_PERMITIDOS`; `git commit`, `push`, `merge`,
  `rebase` y `reset` siempre negados. Lo no permitido se niega sin preguntar.
- **Razón:** elegido por el usuario (S-07, 2026-11-03): determinista y
  acotado al worktree; la fábrica no puede integrar nada (`D4` sigue
  pendiente de `T2.x`).
- **Alternativas rechazadas:** `--permission-mode auto` (criterio no
  determinista, depende de la cuenta); `bypassPermissions` (contra las reglas
  del usuario; puede salir del worktree).
- **Impacto:** `revision.md ## 3` («Fábrica automática»); cada proyecto
  declara su comando de tests. Riesgo abierto: si la suite necesita otros
  comandos (build, servidor), el constructor falla hasta que se añadan a
  `FABRICA_PERMITIDOS`; se confirma en la primera corrida real.

### D11 — Tope de rondas de revisión por tarea, con reinicio explícito
- **Decisión:** las 3 rondas de revisión (`RONDAS_REVISION`) son un
  presupuesto de la **tarea**, no de la corrida. El contador son las
  carpetas `.revision/TX.Y/ronda-N/` del worktree (la ronda que cerró la
  corrida anterior se archiva al relanzar). Con el presupuesto gastado,
  `fabrica TX.Y` sale con 3 (al usuario) sin llamar a ningún agente. Solo
  `--reiniciar-rondas`, que el humano usa tras intervenir, mueve el
  historial a `intento-K/` y da 3 rondas nuevas; queda anotado en
  `fabrica.md`.
- **Razón:** elegido por el usuario (S-08, 2026-11-03) tras comparar
  prácticas: *retry budget* por cliente (Google SRE, cap. 22), no apilar
  reintentos entre capas (AWS Builders' Library), `backoffLimit` de los Job de
  Kubernetes (el contador vive en el recurso, no en el intento) y el circuit
  breaker que queda abierto hasta una acción explícita (Nygard, Fowler). La
  propuesta llama a este paso «Circuit Breaker».
- **Alternativas rechazadas:** por corrida (relanzar se salta el
  escalamiento: 3 rondas se vuelven infinitas); por tarea sin reinicio
  (bloquea para siempre la tarea aunque el humano ya decidió); reinicio
  automático si cambia el hash de la spec (un cambio cosmético lo dispara;
  se puede revisar más adelante).
- **Impacto:** `fabrica.mjs` (`--reiniciar-rondas`), `revision.md ## 3`,
  `tests/fabrica.test.js`.

### D12 — Modelo de los revisores Gemini: Flash 3.5 para validar; medir antes del auto-merge (modelo reemplazado por `D13`)
- **Decisión:** para cerrar la Fase 1 en el repo sintético,
  `GEMINI_MODEL=gemini-3.5-flash` (capa gratuita). Antes de la Fase 2
  (auto-merge, `D4`) se mide la cobertura de los revisores con defectos
  sembrados (`T2.7`) y se elige el modelo con esos números.
- **Razón:** elegido por el usuario (S-08, 2026-11-03). La clave está en la
  capa gratuita: `gemini-3.1-pro-preview` tiene cuota 0 (429 `limit: 0`),
  `gemini-2.5-pro` está retirado (404) y `gemini-3.8-flash` respondió 503
  por demanda en tres intentos (`L5`). Flash 3.5 respondió y su auditoría de
  `T1.1` encontró un caso borde real. El aprobador filtra falsos positivos,
  pero no ve los bugs que un revisor no reporta: ese riesgo se mide, no se
  supone.
- **Alternativas rechazadas:** Pro con facturación ya (costo antes de saber
  si la diferencia importa); 3.8 Flash (saturado hoy, sin reintento).
- **Impacto:** `.env.local` del repo de prueba; `T2.7` bloquea `T2.6`. Código
  de clientes: no con la capa gratuita (Google puede usar el contenido,
  `revision.md ## 6`).

### D13 — Sin API keys: revisores externos con la cuenta personal vía Antigravity CLI
- **Decisión:** el usuario no tiene API keys; usa sus cuentas personales
  (Claude Pro y Google AI Pro). Auditor de spec, Seguridad y Lógica corren por
  defecto con `agy` (Antigravity CLI), `AGY_MODEL` = `gemini-4-argon-medium`,
  siempre en `--mode plan`, desde una carpeta temporal y con todo el material
  en el prompt. El **Revisor UI pasa a Claude** (agente `revisor-ui`, Sonnet),
  porque `agy` en `plan` no lee imágenes. `GEMINI_MOTOR=api` conserva la ruta
  por clave para quien la tenga, sin imágenes. Si se agota una cuota, la
  fábrica sale al usuario y dice cómo relanzar.
- **Razón:** elegido por el usuario (S-10, 2026-11-03). Probado en real
  (`learn.md L8`): corre sin intervención, fija modelo y procesa 166 KB por
  `stream-json`. Conserva la revisión cruzada Claude + Gemini sin clave.
- **Alternativas rechazadas:** solo Claude (se pierde la familia cruzada);
  relevo manual entre cuentas (hasta 11 pasos por tarea, rompe el criterio de
  la Fase 1 y `D4`); Gemini CLI (no instalado; `agy` ya tenía sesión); UI con
  clave gratuita (20 peticiones al día); `agy` sin `plan` para leer imágenes
  (escribió fuera de la carpeta de trabajo).
- **Impacto:** reemplaza a `D12` en el modelo de validación; `T2.7` compara
  Argon y Flash por `agy`. `D6` sigue vigente, aunque GPT-OSS 120B en la
  cuenta queda como candidato sin probar. El Revisor UI pierde la revisión
  cruzada. Código de clientes: **no** por `agy` (`D17`). Cuota de `agy` sin medir.

### D14 — Evidencia verificable por el humano antes de seguir
- **Decisión:** se adopta `docs/superpowers/specs/2026-11-03-evidencia-verificable-design.md`.
  Todo agente que ejecuta tareas (incluidos Seguridad y UX/UI) entrega evidencia
  que el dueño puede ver o repetir, y declara sus supuestos. La evidencia
  numérica la produce un script, no un modelo. La fábrica se detiene ante el
  dueño al terminar una tarea o un grupo de tareas dependientes, y antes si un
  supuesto bloqueante afecta a las que siguen.
- **Razón:** elegido por el usuario (S-12, 2026-11-04). `T1.2` se aprobó en la
  ronda 1 sobre una suposición sin confirmar (descuento mayor que el subtotal
  da `0`), que el veredicto solo avisó al final, y con dos criterios verificados
  leyendo código.
- **Alternativas rechazadas:** detenerse tarea por tarea o antes de construir;
  dashboard o servidor permanente; un agente nuevo por tipo de evidencia (solo
  se crea el probador).
- **Impacto:** tareas `T1.9`-`T1.14`, antes de `T2.1` porque cambia el contrato
  de los dictámenes. `D4`, `D10` y `D11` no cambian. `prueba.mjs` resuelve
  `L7` al correr fuera de los permisos del agente. Abiertas: `P7` y `P8` (esta última resuelta en `D15`).

### D15 — La evidencia aprobada se guarda en el repo
- **Decisión:** al aprobar un grupo, la página y `evidencia/` se registran en
  `docs/evidencia/<id>/` (`pagina.mjs --registrar`) y viajan en los commits que
  la fábrica propone; `.revision/` sigue ignorado y efímero.
- **Razón:** elegida por el usuario (S-15, 2026-11-04), con la recomendación del
  agente: queda trazable qué se aprobó y con qué valores (`N-20`).
- **Alternativas rechazadas:** descartarla al aprobar (el dueño no podría
  volver a ver qué se le mostró).
- **Impacto:** `T1.12` (`registrarEvidencia`, se niega si los hashes no
  coinciden); `T1.13` lo invoca antes de proponer los commits. El repo del
  cliente crece con cada tarea: revisar el tamaño si se versionan capturas (`T1.14`).

### D16 — Entrega visual: pantallas y APIs; capturas reducidas en la página
- **Decisión:** los próximos proyectos tendrán pantallas y APIs, así que se
  construyen las dos entregas de la spec de evidencia §8. Las capturas de la
  ronda aprobada se versionan reducidas (WebP) e incrustadas en `evidencia.html`;
  los PNG originales no entran en `docs/evidencia/`.
- **Razón:** elegida por el usuario (S-17, 2026-11-04). Cierra `P7` y la revisión
  de tamaño que dejó abierta `D15`.
- **Alternativas rechazadas:** solo pantallas, solo APIs o solo el contrato;
  versionar los PNG completos (el repo del cliente crece más rápido); no
  versionar capturas (no se podría volver a ver lo aprobado).
- **Impacto:** `T1.14` hace pantallas; las APIs pasan a `T1.15`, que necesita
  levantar el servidor del worktree, y `T2.1` depende ahora de `T1.15`.
- **[decisión del agente, reversible] Sondas:** `agy` corre en `--mode plan` y no
  ejecuta nada (`D13`), así que Seguridad y Lógica no pueden reproducir un ataque
  por sí mismas. Escriben el ataque como escenario en la sección «Sondas» de su
  informe y `sondas.mjs` (sin modelo) lo ejecuta con el motor de `prueba.mjs`.
  Rechazadas: aceptar ataques solo descritos en texto (contradice la spec §7) y
  mover los revisores a Claude (cambia `D13`).

### D17 — `agy` solo en proyectos propios; nunca código de clientes
- **Decisión:** la fábrica con `agy` (`D13`) se usa solo en proyectos propios
  del usuario y en repos de prueba. No se le pasa código de clientes, y no hay
  carril alternativo para clientes porque el usuario no tiene ese caso.
- **Razón:** elegida por el usuario (S-19, 2026-11-08) tras leer los términos
  (`antigravity.google/terms`, README de `antigravity-cli`). Con Google AI Pro
  personal, Google usa las interacciones para mejorar sus productos, personal
  y contratistas pueden revisarlas, sigue usando datos aunque se apague la
  telemetría y pide no enviar información confidencial. La garantía de «zero
  model training» es del nivel Enterprise (términos de Google Cloud), no de Pro.
  El uso automatizado con el propio `agy -p` está permitido: lo prohibido es
  acceder con software de terceros (p. ej. reutilizar su OAuth).
- **Alternativas rechazadas:** revisores solo Claude cuando el proyecto es de
  un cliente (no hace falta: no habrá clientes); Gemini por Workspace / Google
  Cloud con términos empresariales (de pago, `§4` de `agente.md`; queda como
  opción si algún día hay clientes).
- **Impacto:** cierra `P6`. El código propio igual se comparte con Google y
  puede ser revisado por personas: no poner secretos ni datos personales en los
  prompts (`agente.md §4`). `settings.json` de `agy` no tiene opt-out
  configurado (nombre del ajuste sin documentar). Cuota: renovación cada 5 h
  más tope semanal, sin cifras publicadas; se mide con uso real (`T2.7`).

### D18 — Dictamen JSON, gatekeeper determinista y auto-merge opt-in
- **Decisión:** (A) cada revisor y el aprobador dejan un `dictamen.json` junto a
  su informe `.md`; el `.md` lo lee la persona y el JSON lo lee el gatekeeper
  (`T2.3`). El esquema está en `§4`. El gatekeeper no se fía del campo `tests` del
  aprobador: vuelve a correr la suite (`H6`). (B) El auto-merge es **opt-in por
  proyecto**: clave `automerge` apagada por defecto; solo se enciende con `T2.5`
  hecha, el modelo de revisores decidido en `T2.7` y una `Dn` del usuario en la
  `memoria.md` de ese proyecto. La vía FTD nunca hace merge (`D9`). (C) No hay log
  de despliegues por ahora: el veredicto del gatekeeper se guarda en
  `docs/evidencia/` (`D15`).
- **Razón:** elegida por el usuario (S-20, 2026-11-09) tras la propuesta del
  agente. Un JSON con hash del informe permite detectar informes alterados sin
  confiar en el agente; el opt-in confirma la inferencia de `D4`.
- **Alternativas rechazadas:** seguir con Markdown + regex como entrada del
  gatekeeper (frágil, sin hash); auto-merge activo por defecto (contradice
  `agente.md §4`); `fabrica-log.md` ya (aún no hay despliegues que registrar,
  cierra lo que `D8` dejó a `T2.1`).
- **Impacto:** `T2.2` hace que los roles emitan el JSON y lo validen; `T2.3`
  implementa el gatekeeper; `T2.5` y `T2.7` son requisitos para activar
  `automerge`. Cierra la parte de `T2.1`; `D4` ya no tiene inferencia pendiente.

### D19 — Repos públicos para el auto-merge; protección de rama con un check `tests`
- **Decisión:** el merge automático (`D4`) solo se activa en repos **públicos**
  (o con GitHub Pro/Team, si algún día se tiene). La protección de rama exige el
  check `tests` y rama al día, incluye a los admins y prohíbe force-push y borrado.
  No exige revisión humana: en el núcleo el gatekeeper abre un PR y lo mezcla la
  persona. Se entrega como plantilla (`.github/workflows/fabrica.yml`, job `tests`
  obligatorio y `radio` informativo) y `scripts/fabrica/proteger-rama.sh`, que sin
  `--aplicar` solo muestra la regla.
- **Razón:** elegida por el usuario (S-24, 2026-11-09), cierra `P2`. Los repos
  privados en plan gratuito no admiten checks obligatorios.
- **Alternativas rechazadas:** GitHub Pro/Team (de pago, `agente.md §4`); repos
  privados sin protección (el merge automático quedaría sin freno); que el
  gatekeeper corra en CI (`.revision/` no se versiona, así que no tendría los
  dictámenes).
- **Impacto:** un repo público no puede contener secretos ni código de clientes:
  `automerge` solo en proyectos propios, coherente con `D17`. `T2.5` se probó en
  `ReZaVal/CoLLMena` (S-24, a pedido del usuario); `T2.6` depende de `T2.7`.

### D20 — Argon revisor de Seguridad, Hydrogen revisor de Lógica; `automerge` sigue apagado (provisional)
- **Decisión:** revisor de **Seguridad** = Argon (`gemini-4-argon-medium`); revisor de **Lógica** =
  Hydrogen (`gemini-4-hydrogen-medium`), ambos por `agy`. El rol `logica.md` del carril software limita a
  MEDIUM los hallazgos sobre tests débiles o ausentes. **`automerge` (`D18`) no se activa** en ningún repo:
  queda como opt-in del dueño, proyecto por proyecto y solo propios (`D17`).
- **Razón (S-37 y S-39, 2026-11-23, decidida por el usuario: «Argon no ve lógica, Hydrogen puede»):** con
  3 corridas por celda en dos tareas sintéticas (5 defectos cada una), el umbral de S-36 se cumple: Argon en
  Seguridad (`S1`-`S3` bloqueantes 3/3 en ambas, ≤ 1 falso positivo bloqueante, no repetido) y Hydrogen en
  Lógica (`L1`/`L2` bloqueantes 3/3 en ambas, 0 falsos positivos). Argon en Lógica, sin la regla de MEDIUM,
  falló por falsos positivos repetidos (HIGH «test débil»); `puntuar.mjs` ahora admite rangos y rescata
  por palabras clave los hallazgos con líneas desfasadas (el modelo cuenta mal las líneas).
- **Alternativas rechazadas:** Argon también en Lógica (el usuario prefirió Hydrogen, aunque con la regla de
  MEDIUM también cumplió); Claude en paralelo (más caro y no medido en esta tanda); descartar a Argon.
- **Impacto:** **provisional**: dos tareas sintéticas de defectos de manual. Hydrogen en Seguridad y Argon en
  Lógica con otra tarea no se midieron en la misma medida. Cableado en `gemini.mjs` (S-40): modelo por rol, `AGY_MODEL_<ROL>` > `AGY_MODEL` > defecto por rol. `T2.6` deja de depender de `T2.7`.

### D29 — Carril Excel: ejecutar y dar seguimiento a proyectos desde un libro (opción B, alcance acotado)
- **Decisión (S-67, 2026-12-09, dueño):** se construye un carril `excel` para ejecutar y seguir proyectos cuyo estado vive
  en un libro de Excel. Diseño: **opción B** de `docs/propuesta-carril-excel.md` (el libro es la fuente de verdad; un
  gatekeeper determinista, sin revisor LLM, valida estructura, errores de fórmula, cuadre de resúmenes y registra cada
  cambio en una hoja `Bitácora`). Alcance:
  1. **Sin datos de terceros.** El carril es para desarrollar el producto, no para operar una base de datos de personas.
     No se procesan nombres, calificaciones ni datos personales reales de terceros; los pruebas usan el libro sintético
     del spike (`spikes/excel-capacitacion/`).
  2. **Solo dentro del libro.** El carril no envía recordatorios, no crea eventos y no genera PDF ni otros entregables
     fuera del libro. Escribe únicamente en celdas de entrada en lista blanca; no toca fórmulas ni hojas de resumen.
- **Razón:** el caso de referencia produce datos, no código, así que el pipeline de código (A) no le aporta valor, y el
  estado en dos sitios (C) introduce sincronización. El alcance acotado evita que Gemini (D17) o permisos externos
  (`agente.md` §4) entren en juego.
- **Alternativas rechazadas:** opción A (libro como lista de tareas para el pipeline de código); opción C (Excel como
  vista sincronizada con `planner.md`); manejar datos personales de terceros con revisores Gemini (D17) o locales;
  acciones externas al libro (permisos y confirmaciones adicionales, fuera de alcance).
- **Impacto:** nueva fase en `planner.md` (Fase 8) con tareas `T8.X`; constitución `constitucion-excel.md` registrada en
  el mapa de documentos cuando exista; `instalar.sh --carril excel` y CHANGELOG/versión al cerrar la primera entrega.

### D30 — Motor de cálculo del carril excel: LibreOffice headless
- **Decisión (S-70, 2026-12-09, dueño):** el gatekeeper recalcula el libro con `soffice --headless` sobre una copia
  temporal. Si no se puede recalcular, el dictamen es RECHAZADO (falla cerrado).
- **Razón:** es libre y es el mismo motor que usa el skill de xlsx; da resultados fieles a Excel.
- **Alternativas rechazadas:** HyperFormula (software propietario, exige clave de licencia); la librería `formulas` de
  Python (añade Python como dependencia y su licencia no se revisó); un evaluador propio en Node (el cuadre quedaría
  validado por código propio).
- **Impacto:** requiere `soffice` en el PATH de la máquina donde corra el carril (`FABRICA_SOFFICE` cambia el binario).
  Los tests que lo necesitan se saltan si no está.

## 4. Contrato de datos / estructura
Esquema formal: `skills/ia-factory/plantillas/revision/scripts/revision/dictamen.schema.json`
(JSON Schema 2020-12). Resumen (`D18`):

**Dictamen de revisor** (`seguridad`, `logica`, `ui`, `codigo`) — `.revision/TX.Y/<rol>.dictamen.json`
- `version` (1), `tarea`, `ronda`, `rol`.
- `veredicto`: `SIN BLOQUEANTES` | `CON BLOQUEANTES` (CON si hay CRITICAL o HIGH).
- `hallazgos[]`: `id`, `severidad` (CRITICAL|HIGH|MEDIUM|LOW), `ubicacion`
  (`archivo:línea`), `descripcion`, `correccion`.
- `evidencia[]`: rutas de `evidencia/`.
- `hash_informe`: SHA-256 del `.md` del rol.

**Dictamen del aprobador** — `.revision/TX.Y/veredicto.dictamen.json` (el agente escribe
`veredicto.juicio.json` con `hallazgos_*`, `criterios` y `tests`; el script añade el resto)
- Los campos base, con `veredicto`: `APROBADO` | `CAMBIOS REQUERIDOS` | `BLOQUEADO`.
- `hallazgos_confirmados[]` y `hallazgos_descartados[]`: `id` + `razon`.
- `criterios[]`: `numero`, `modo` (`ejecutado`|`leído`), `evidencia`.
- `tests`: `comando`, `salida` (código), `fecha`.
- `dictamenes_vistos[]`: `rol` + `hash` de cada dictamen de revisor.

**Veredicto del gatekeeper** (lo escribe un script, sin modelo) — `.revision/TX.Y/gatekeeper.json`
- `tarea`, `ronda`, `resultado`: `MERGE` | `PR` | `RECHAZADO`.
- `radio`: `bajo` | `nucleo` (`T2.4`); `motivos[]`.
- `MERGE` solo si: 4/4 dictámenes válidos y con hash vigente, aprobador
  `APROBADO` sin CRITICAL/HIGH confirmados, suite en verde re-ejecutada por el
  script, `radio = bajo`, vía no FTD y `automerge` activo en el proyecto.

### D21 — Se retira el carril multimedia (Fase 5)
- **Decisión (S-37, 2026-11-23):** el carril multimedia deja de ser parte del proyecto.
  Salen `T5.1`-`T5.5` (constitución, FFmpeg, frames, safe zones, prueba en un video).
  Quedan tres carriles: software, ML e investigación.
- **Razón:** elegida por el usuario: «eso ya no irá en el proyecto».
- **Alternativas rechazadas:** dejarlo postergado como `D6`/`D7` (se descarta, no se
  pospone).
- **Impacto:** reemplaza lo dicho en `D5` sobre multimedia; cierre estimado de las
  fases 1-4 en 2027-04-05. `propuesta_t_cnica_universal_ai_factory.md` conserva el texto
  original (es el documento de partida).

### D22 — Hydrogen, relevo de Seguridad si Argon no está; siempre se consulta al usuario
- **Decisión (S-49, 2026-12-01):** cuando `agy` no ofrece Argon, el relevo del revisor de Seguridad es
  `gemini-4-hydrogen-medium`. **El agente nunca elige entre Hydrogen y Argon en silencio:** antes de cada revisión de
  Seguridad pregunta al usuario; si Argon no está en `agy models`, avisa de que no está y confirma Hydrogen.
- **Razón:** `TK-002` (12 corridas, 2 tareas × 3 por modelo): Neon y Hydrogen cumplen el umbral de `T2.7` en las dos
  tareas (entrega 6/6, detección S1-S3 18/18, 1 candidato a falso positivo cada uno: el mismo `JSON.parse` sin
  `try/catch` en `importar`, observación real que Argon también hizo una vez). Hydrogen tarda casi la mitad (128/153 s
  frente a 238/350 s). Es el elegido por el dueño. Muestra pequeña: no prueba que Hydrogen sea mejor que Neon.
- **Alternativas rechazadas:** Neon (misma calidad, más lento); elegir sin consultar (el dueño exige la consulta).
- **Impacto:** complementa `D20` (Argon sigue siendo el revisor de Seguridad preferido cuando exista). Cierra `L21`.
  Cableado en `gemini.mjs` en S-50.

### D23 — El auditor de spec usa Hydrogen; un informe inválido va al usuario, no es error (`L22`)
- **Decisión (S-59, 2026-12-01):** el rol `spec` usa `gemini-4-hydrogen-medium` (Argon ya no está en `agy`). Si un
  revisor Gemini agota sus intentos sin un informe que `evidencia.mjs` acepte, `fabrica.mjs` sale al usuario (no
  error) con cómo relanzar y la variable `AGY_MODEL_<ROL>` para probar otro modelo.
- **Razón:** `TK-004` (12 corridas): Neon y Hydrogen entregan 6/6 informes y detectan P1-P4 3/3; Hydrogen es más estricto
  (8 bloqueantes en el control, todos huecos reales leídos a mano) y el fallo de `L22` no se repitió. Neon queda como alternativa.
- **Alternativas rechazadas:** Neon (misma calidad, el dueño prefirió Hydrogen por consistencia con `D22`); un tercer intento del informe.
- **Impacto:** `L22` pasa a mitigado. Copiar a mano `gemini.mjs` y `fabrica.mjs` a los proyectos ya instalados.

### D24 — Neon reemplaza a Argon en todo el producto
- **Decisión (S-60, 2026-12-01, dueño):** Argon ya no existe en `agy`; Neon ocupa su lugar siempre: revisor de
  Seguridad por defecto (`MODELO_AGY_POR_ROL`) y modelo de los roles sin entrada propia (`MODELO_AGY`). La consulta
  de `D22` se **elimina** (S-60, dueño): Seguridad usa Neon directo; `AGY_MODEL_SEGURIDAD`/`AGY_MODEL` siguen mandando. Lógica y `spec` siguen en Hydrogen (`D20`, `D23`).
- **Razón:** `TK-002` midió Neon en Seguridad: cumple el umbral de `T2.7` (6/6 entregas, 18/18 detecciones).
- **Impacto:** reemplaza lo dicho de Argon en `D20` y `D22`. Los registros de medición históricos (`spikes/T2.7`) no se tocan.

### D25 — Se cierran P1, P4 y P5; el criterio de la Fase 2 se ajusta a lo construido
- **Decisión (S-61, 2026-12-01, dueño):** (1) `P1`: se confirma el ritmo provisional (1 sesión por semana de 1-2 h, sin
  deadline). (2) `P4`: se cierra; cada carril se valida en su repo sintético (`IA_Factory_Test`, `IA_Factory_ML_Test`,
  `IA_Factory_Research_Test`). (3) `P5`: se confirma `RONDAS_SPEC = 2` y que el rol `spec` es común a todos los
  carriles. (4) El criterio de salida de la Fase 2 pasa a «un test rojo lo bloquea en CI; un dictamen faltante o alterado
  lo bloquea en el gatekeeper (`integrar.mjs`)», en vez de pedir ambos en CI.
- **Razón:** es lo que ya está construido y probado; llevar los dictámenes a CI exigiría que el CI conociera la fábrica.
- **Alternativas rechazadas:** llevar el bloqueo por dictamen a `fabrica.yml`.
- **Impacto:** `manager.md` (criterio de la Fase 2). Sin cambios de código.

### D26 — Lista de núcleo del carril software y constitución de investigación aprobadas
- **Decisión (S-62, 2026-12-02, dueño):** (1) Se aprueba la lista de núcleo del carril software tal como está en
  `via.mjs` (`NUCLEO_ESTRUCTURA` + `NUCLEO_SEMANTICO`); cada proyecto la amplía con `nucleo.json`. (2) Se aprueba la
  constitución de investigación (`C1`-`C14`). Estilo de cita por defecto: **APA 7**. (3) `C14` (regla propia del
  dominio) se decide al instalar el carril en cada proyecto, no en la plantilla.
- **Razón:** la lista y las reglas ya se ejercitaron (`T1.1` de Investigación aprobada con `C2`, `C3`, `C4`, `C7`, `C10`, `C12`).
- **Instalación (S-62):** `instalar.sh --carril investigacion` exige `--c14 <texto>` (pregunta en terminal si falta; sin terminal falla antes de copiar) y reemplaza el hueco de `C14`.
- **Alternativas rechazadas:** acotar el patrón de acceso (`auth|session|token…`) para evitar falsos positivos; IEEE por defecto.
- **Impacto:** `constitucion-investigacion.md` (estilo APA 7, nota de `C14`). Rutas de núcleo de ML/investigación: por `nucleo.json`.

### D27 — OpenAI se descarta del plan; queda como proveedor opcional configurable
- **Decisión (S-64, 2026-12-05, dueño):** OpenAI/Codex sale del plan: se retiran `T6.1` y `T6.2` y la Fase 6 (el ID no
  se reutiliza). Queda como opción que otro usuario puede configurar él mismo; la fábrica no escribe el adaptador ni
  pide clave. Además, el usuario debe poder **ver los modelos disponibles y asignar el modelo de cada rol** (todos:
  revisores Gemini `spec`/`seguridad`/`logica` y agentes de Claude `constructor`, `probador`, `aprobador`,
  `revisor-ui`, `revisor-codigo`) → nueva tarea `T1.16`.
- **Modelos por rol (S-64, dueño):** quien escribe código (`constructor`) usa **Sonnet** (`claude-sonnet-5-5`) y su
  revisor es **Hydrogen** (revisor de Lógica, `D20`, ya era el defecto). Antes `constructor` era Opus. `planificador`,
  `probador` y `aprobador` siguen en Opus; `revisor-codigo` y `revisor-ui`, en Sonnet. `T1.16` incluye `planificador`.
- **Razón:** el dueño no usa OpenAI; preparar la interfaz es barato, mantener un adaptador sin uso no.
- **Alternativas rechazadas:** dejar la Fase 6 postergada (`D6`); escribir el adaptador sin clave con que probarlo.
- **Impacto:** reemplaza `D6`. `revision.md ## 6` documentará cómo añadir un proveedor. `D7` (ingesta asíncrona) sigue
  postergada. Las asignaciones se guardan en `.env.local` (no versionado); los defectos de `D20`/`D23`/`D24` no cambian.

### D28 — Modelo por rol: Sonnet construye y prueba, Neon audita spec y seguridad, Hydrogen revisa lógica y código
- **Decisión (S-64, 2026-12-05, dueño):** `constructor` y `probador` → Sonnet (`claude-sonnet-5-5`); revisor de
  Lógica → Hydrogen (revisa al constructor); auditor de spec (planificación) y Seguridad → Neon. **Hecho:**
  `constructor.md` y `probador.md` a Sonnet; `MODELO_AGY_POR_ROL.spec` pasa de Hydrogen a Neon (reemplaza lo de `D23`
  sobre el modelo; lo demás de `D23` sigue). Después se pidió `aprobador` y `revisor-codigo` → Hydrogen (ver abajo).
- **Revisión posterior (S-66, dueño):** `revisor-codigo` → Hydrogen como rol Gemini nuevo (`codigo`, `T1.17`, hecho).
  **`aprobador` se queda en Opus** (`claude-opus-5-5`), a pedido del dueño. Se descartó el diseño de aprobador Gemini
  (el script corre los tests y sella el juicio) que se había aprobado y empezado a construir: no queda código de eso. `planificador` sigue en Opus y su revisor (auditor de spec) es Neon.
- **Alternativas rechazadas:** `aprobador` en Hydrogen (S-66); cambiarlo a ciegas sin comprobar que Gemini pueda ejecutar los tests.
- **Impacto:** `revisor-codigo.md` desaparece de la plantilla y `codigo` pasa a `roles/codigo.md` + `gemini.mjs`.
  **Actualiza los proyectos ya instalados:** copia `gemini.mjs` y `fabrica.mjs`, añade `roles/codigo.md` y borra
  `.claude/agents/revisor-codigo.md`.

## 5. Preguntas abiertas
- [x] **P1 — Ritmo, duración de sesión y deadline.** Provisional: 1 sesión por
  semana de 1-2 h, sin deadline (como Supervisión de Contratistas). Confirmar;
  cambia el cronograma de `planner.md §5`. → Resuelta (S-61): se confirma lo provisional, `D25`.
- [x] **P2 — Protección de rama en repos privados.** ¿GitHub Pro/Team, o repos
  públicos? → Resuelta (S-24): repos públicos, `D19`.
- [x] **P3 — Estructura del Brain.** Cómo se mapean `02-DOCS/wiki/` (index, log,
  carpetas por carril) y `constitution.md` sobre el harness. → Resuelta en
  `D8` (S-02).
- [x] **P4 — Proyecto de prueba por carril.** Qué repo de prueba usa cada carril
  para validarse (software: ¿Supervisión de Contratistas o uno sintético?).
  Bloquea el cierre de cada fase de carril. Software (S-08): repo sintético
  `/home/renzo/IA_Factory_Test` (carrito: IVA y cupones), elegido por el
  usuario; una copia de un proyecto real queda como segunda prueba. Corrida
  real hecha (S-11): `T1.1` y `T1.2` aprobadas por la fábrica con `agy`. Carril ML (S-28): repo sintético
  `/home/renzo/IA_Factory_ML_Test` (churn, sklearn), creado a pedido del usuario. Corrida real ML (S-30): `T1.1` APROBADO con Flash. Investigación
  (S-35): `/home/renzo/IA_Factory_Research_Test`, `T1.1` APROBADO. Multimedia
  retirado (`D21`). → Resuelta (S-61): cerrada, `D25`.

- [x] **P5 — Rondas y paso del auditor de spec.** `T1.3` dejó provisional:
  máx. 2 rondas planificador ↔ auditor y luego al usuario; el rol `spec` es
  común a todos los carriles (núcleo), no del carril software. Confirmar o
  ajustar; lo consume `T1.6`/`T1.7` (orquestador y bucle). `T1.6` (S-07)
  lo implementó con el valor provisional (`RONDAS_SPEC = 2` en `fabrica.mjs`).
  `T1.7` (S-08) añadió `RONDAS_REVISION = 3` (propuesta §5 Fase 5); su
  forma (presupuesto por tarea) quedó decidida en `D11`. Sigue abierto solo
  lo del auditor de spec. → Resuelta (S-61): se confirma `RONDAS_SPEC = 2` y que `spec` es núcleo común, `D25`.

- [x] **P6 — Términos y cuota de Antigravity CLI.** ¿Permiten uso automatizado
  y código de clientes con Google AI Pro? ¿Cuánta cuota da por día? La FAQ de
  Gemini CLI no aplica a esta herramienta. Bloquea usar `agy` con código de
  clientes (`D13`) → Resuelta (S-19): solo proyectos
  propios, `D17`.

- [x] **P9 — Tope en `0` de `T1.2`.** ¿Un descuento mayor que el subtotal da
  `0` o un error? → Resuelta (S-12): da `0`. Registrada como `D5` en
  `IA_Factory_Test/memoria.md`, porque solo afecta al repo de prueba.

- [x] **P7 — Tipos de producto de los próximos proyectos.** → Resuelta (S-17):
  pantallas y APIs, `D16`.

- [x] **P8 — Destino de la evidencia aprobada.** → Resuelta (S-15): se guarda
  en el repo, `D15`.

> Ninguna pregunta bloquea la fase activa. P1 afecta solo fechas; P4, el cierre de cada fase de carril.
