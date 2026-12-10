# Changelog

## 1.3.0 — en desarrollo
- Primera versión publicada: 1.2.0 (tag `v1.2.0`). Lo de abajo es lo nuevo desde entonces.
- **Carril excel (nuevo, `D29`):** ejecutar y dar seguimiento a proyectos desde un libro de Excel. `instalar.sh --carril excel`
  instala la constitución (`E1`-`E8`), la escritura en lista blanca con bitácora obligatoria (`escribir.mjs`), el gatekeeper
  determinista que recalcula con LibreOffice y revisa errores de fórmula y cuadres (`validar.mjs`, `recalcular.mjs`), la
  plantilla del libro sintético de 12 personas (`plantilla.mjs`) y `entradas.json`/`esquema.json`. Requiere `npm i -D exceljs`
  y `soffice` en el PATH. Sin revisores con agentes en este carril.
- **Huella del código revisado (mejora de la revisión de competidores, the-lab):** cada informe lleva `base_sha` y `arbol`
  (hash del contenido del diff, `scripts/revision/huella.mjs`). El gatekeeper recalcula la huella y rechaza un informe si el
  código cambió después de revisar, o si el informe no trae huella. **Actualiza los proyectos ya instalados:** copia
  `scripts/revision/` completo (incluido `huella.mjs`), `gemini.mjs`, `gatekeeper.mjs` y `dictamen.schema.json`; los
  informes de 1.1 hay que regenerarlos antes del gatekeeper.
- **Revisor de respaldo, opt-in (the-lab):** `FABRICA_RESPALDO=claude` (y `FABRICA_RESPALDO_MODELO`, por defecto
  `claude-sonnet-5-5`) hace que, si el motor Gemini falla, el informe lo escriba Claude sin herramientas. Apagado por
  defecto: sin la variable no cambia nada. La cabecera del informe registra el modelo que respondió.
- **Estado del cierre (inspirado en hydraia):** `gatekeeper.json` y su salida traen `estado`: `DONE` (MERGE),
  `DONE_WITH_FOLLOWUPS` (PR) o `BLOCKED` (RECHAZADO).

## 1.1.0 — en desarrollo
- **Carril investigación, rescatado de una rama vieja:** plantilla `dominio-investigacion.md` (se instala con el carril; el
  material de los revisores ya la leía y no existía); los roles piden rutas relativas en las sondas; `revision.md`
  documenta `FABRICA_PERMITIDOS` para los verificadores del corpus.
- **Revisor de código por Gemini Hydrogen (`T1.17`, `D28`):** `revisor-codigo` deja de ser un agente de Claude y pasa a ser
  el rol Gemini `codigo` (`scripts/revision/roles/codigo.md`, modelo `gemini-4-hydrogen-medium`, `AGY_MODEL_CODIGO` lo cambia).
  El `aprobador` sigue en Opus. **Actualiza los proyectos ya instalados:** copia `gemini.mjs` y `fabrica.mjs`, añade
  `roles/codigo.md` y borra `.claude/agents/revisor-codigo.md`.
- **Comando de roles (`T1.16`, `D27`):** `node scripts/revision/roles.mjs listar | asignar <rol> <modelo>` muestra el
  modelo de cada rol (agentes de Claude y revisores Gemini) y lo asigna en `.env.local`. Nuevo `FABRICA_MODEL_<ROL>`:
  la fábrica pasa `--model` al agente (pisa su `model:`). **Actualiza los proyectos ya instalados:** copia `roles.mjs`,
  `gemini.mjs` y `fabrica.mjs`.
- **Aviso de uso personal (`D17`):** `README.md`, `revision.md ## 6` e `instalar.sh` dicen que IA Factory es para proyectos
  personales y no para código de clientes (los revisores Gemini van por `agy` con cuenta personal). Tabla de roles del
  README al día con `D24`/`D28`.
- **Probador a Sonnet y auditor de spec a Neon (`D28`):** `probador.md` usa `claude-sonnet-5-5` y `gemini.mjs` corre el
  rol `spec` con `gemini-4-neon-medium` (antes Hydrogen). **Actualiza los proyectos ya instalados:** copia `gemini.mjs` y
  cambia `model:` en `probador.md`.
- **El constructor pasa a Sonnet (`D27`):** `.claude/agents/constructor.md` usa `claude-sonnet-5-5` (antes Opus); su
  revisor, Hydrogen en Lógica, no cambia. **Actualiza los proyectos ya instalados:** cambia `model:` en su `constructor.md`.
- **Constitución de investigación aprobada (`D26`):** estilo de cita por defecto APA 7; `C14` se decide al instalar el carril.
  **`instalar.sh --carril investigacion` exige `--c14 "<texto>"`** (o lo pregunta en terminal) y escribe la regla en
  `constitucion-investigacion.md`; sin ella no instala.
- **`fabrica.md` viejo ya no confunde (`L6`):** al empezar una corrida, el `fabrica.md` anterior pasa a
  `.revision/TX.Y/corrida-K/` y el aprobador sabe que `fabrica.md` y `corrida-*/` no son material de la ronda.
  **Actualiza los proyectos ya instalados:** copia a mano `fabrica.mjs`.
- **Denegaciones registradas (`L12`):** lo que `claude -p` niega a un agente queda en `.revision/TX.Y/denegaciones.md`
  (rol y comando). Misma copia a mano de `fabrica.mjs`.
- **Neon reemplaza a Argon (`D24`):** `agy` ya no ofrece Argon. `gemini.mjs` usa `gemini-4-neon-medium` en Seguridad y
  en los roles sin modelo propio, **sin preguntar** (se elimina la consulta de `D22`). Si fijaste `AGY_MODEL_SEGURIDAD`
  o `AGY_MODEL` con Argon, cámbialo. **Actualiza los proyectos ya instalados:** copia a mano `gemini.mjs`.
- **Auditor de spec con Hydrogen y informe inválido al usuario (`D23`, `L22`):** el rol `spec` usa Hydrogen por defecto.
  Si un revisor Gemini no entrega un informe válido tras sus intentos, `fabrica` sale al usuario (antes: error, salida 1)
  con cómo relanzar y `AGY_MODEL_<ROL>`. **Actualiza los proyectos ya instalados:** copia a mano `gemini.mjs` y `fabrica.mjs`.
- **Título del PR de la fábrica (`L24`):** `integrar.mjs` tomaba como título la nota en cita de la vía FTD
  (`> **Vía FTD**…`). Ahora salta citas, encabezados y comentarios y corta en límite de palabra con «…». **Actualiza los
  proyectos ya instalados:** copia a mano `integrar.mjs`.
- **El gatekeeper usa la suite del proyecto (`L23`):** `gatekeeper.mjs` e `integrar.mjs` corrían `npm test` siempre y
  rechazaban tareas aprobadas de los carriles ML e investigación. Ahora, sin `--tests`, leen `FABRICA_TESTS` del entorno o
  de `.env.local` (como la fábrica) y solo si falta caen en `npm test`. **Actualiza los proyectos ya instalados:** copia a
  mano `gatekeeper.mjs`.
- **Seguridad pregunta el modelo (`D22`, `L21`):** `agy` dejó de ofrecer Argon. Sin `AGY_MODEL_SEGURIDAD` (ni
  `AGY_MODEL`), `gemini.mjs seguridad` ya no usa un modelo por defecto: lee `agy models` y pregunta entre Argon e
  Hydrogen (si Argon no está, lo avisa y pide confirmar Hydrogen). Sin terminal, como en `fabrica.mjs`, falla antes de
  llamar al modelo y dice qué variable fijar. Fíjala en `.env.local` tras decidirlo. Lógica y los demás roles no
  cambian. **Actualiza los proyectos ya instalados:** copia a mano `gemini.mjs`.
- **Seguridad (`L20`):** un enlace simbólico con nombre inocente podía enviar el contenido de `.env.local` (u otro
  archivo) al revisor externo. Ahora `gemini.mjs` corta si algo que va al prompt es un enlace (`lectura.mjs`). Si tu
  proyecto enlaza la constitución, la spec o los roles, reemplaza el enlace por el archivo. **Actualiza los
  proyectos ya instalados:** `instalar.sh` no sobrescribe, así que copia a mano `gemini.mjs`, `lectura.mjs` y
  `material.mjs`.
- Corrige `L19`: en los carriles ML e investigación, Seguridad y Lógica reciben el doc de dominio, el corpus y los
  resultados de los verificadores (`material.mjs`); antes sus roles los daban por recibidos. **Cambia lo que sale a
  Google** (`revision.md ## 6`): revisa que esos archivos no tengan nada sensible. El carril software no cambia.
- Se retira el carril multimedia del alcance (`D21`): el producto queda con los carriles software, ML e investigación.
- `fabrica.mjs` deja en `fabrica.md` un «Siguiente paso (manual)» al APROBAR: commit de la persona y `integrar.mjs --dry-run` (`T2.6`, `D4`).
- Modelo `agy` por rol (`D20`, `T2.7`): `gemini.mjs` usa Argon en Seguridad y Hydrogen en Lógica; un rol sin entrada usa
  Argon. `AGY_MODEL_<ROL>` lo cambia por rol y `AGY_MODEL` para todos (el de rol manda). Sin cambios si ya fijabas `AGY_MODEL`.
- Rol Lógica (carril software), `D20`/`T2.7`: un test débil o ausente se reporta como máximo MEDIUM; HIGH/CRITICAL solo
  para un bug demostrado en el código del diff. Medido: Argon marcaba HIGH «test débil» en 2 de 3 corridas.
- Carril investigación en la fábrica (`T4.5`): si el proyecto trae `scripts/investigacion/`, cada ronda corre
  `corpus.mjs validar` y `verificar-doi.mjs` (con `FABRICA_DOCUMENTOS`); un fallo da CAMBIOS REQUERIDOS sin llamar a
  revisores. Crossref caído corta la corrida solo si no hay otros fallos; `verificar-doi.mjs` reintenta una vez y
  acepta `CROSSREF_API`.
- `prueba.mjs` compara por estructura los `valor` que son objetos o arreglos (`L18`); antes nunca cumplían y el
  motivo decía `[object Object]`.
- Fase 4 (`T4.4`): roles del carril investigación en `scripts/revision/roles/investigacion/`:
  Seguridad revisa citas, fuentes y datos (corpus, referencias inventadas, DOI vía
  `verificar-doi.mjs`, citas textuales); Lógica revisa metodología y evidencia.
- Fase 4 (`T4.3`): `scripts/investigacion/verificar-doi.mjs`. Comprueba contra Crossref que cada DOI
  del corpus exista y que título, primer autor y año coincidan, y que un documento no cite DOIs
  fuera del corpus; `--registrar` anota `verificado`. Sin Crossref responde «no verificable».
- Fase 4 (`T4.2`): corpus de investigación. `--carril investigacion` instala `research/corpus/`
  (README, `_plantilla.md`) y `scripts/investigacion/corpus.mjs validar` (formato, campos, claves
  y DOI duplicados; sin red). `instalar.sh` copia ahora el árbol opcional `carriles/<c>/proyecto/`.
- Fase 4 (`T4.1`): carril investigación. Nuevo `carriles/investigacion/constitucion-investigacion.md`
  (14 reglas duras: fuentes y citas con corpus y DOI verificado, afirmaciones con evidencia,
  metodología antes que resultados, reproducibilidad, datos y secretos); `instalar.sh --carril
  investigacion` la instala.
- Fase 3 (`T3.1`): carril ML. Nuevo `carriles/ml/constitucion-ml.md` (13 reglas duras:
  datos y secretos, experimento antes que código, partición sin leakage,
  reproducibilidad); `instalar.sh --carril ml` la instala junto con `dominio-datos.md`.
- Carril ML en la fábrica (`T3.4`): si el proyecto trae `scripts/ml/verificar.mjs`, cada ronda corre
  `semillas` (y `reproducir` con `FABRICA_REPRODUCIR`/`FABRICA_REPRODUCIR_ARCHIVO`); un fallo da
  CAMBIOS REQUERIDOS sin llamar a revisores. Resultados en `.revision/TX.Y/ml/`. Un escenario del
  probador puede correr `python3 -m pytest <ids de test>` (`L15`): sin eso, en Python solo había
  escenarios de lectura.
- Si el `escenarios.json` del probador no es JSON o no pasa la validación, la fábrica lo reintenta una vez
  con el motivo (`L16`) en vez de fallar la corrida.
- La página de evidencia pinta los flujos que corren un comando (`L17`); el rol de Seguridad ML no cita
  `local_privado/` en sus comandos (el script lo rechaza).
- Herramientas del carril ML (`T3.3`): `scripts/ml/verificar.mjs`, sin modelo. `semillas` marca
  aleatoriedad sin semilla en el código Python (C6); `reproducir` exige la misma salida o
  métrica en N corridas (C10). Aún no lo llama `fabrica.mjs` (`T3.4`).
- Roles del carril ML (`T3.2`): prompts de datos/leakage, métricas y gráficos en
  `scripts/revision/roles/ml/`; `gemini.mjs` resuelve el rol por carril (`rutaRol`) y
  vuelve al común si el carril no trae el suyo (software no cambia).
- Fase 2 (`D18`, `T2.1`): contrato del dictamen en JSON. Nuevo
  `scripts/revision/dictamen.schema.json` (revisores, aprobador y veredicto del
  gatekeeper, con hash del informe); el auto-merge queda como opt-in por proyecto
  (`automerge`, apagado por defecto) y no hay log de despliegues. Aún no lo emiten
  los roles (`T2.2`) ni lo usa ningún script (`T2.3`).
- Dictamen emitido (`D18`, `T2.2`): nuevo `scripts/revision/dictamen.mjs` (sin modelo).
  Cada revisor que corre deja `<rol>.dictamen.json`, derivado de su informe ya
  validado (hallazgos con id `<rol>-<n°>` y SHA-256 del `.md`); un veredicto que
  contradice sus hallazgos se rechaza. El aprobador escribe `veredicto.juicio.json`
  (confirmados, descartados, criterios, tests) y el script lo completa y valida en
  `veredicto.dictamen.json`: cada CRITICAL/HIGH decidido, sin ids inventados, y
  `APROBADO` sin confirmados ni tests rojos. Inválido → se reintenta una vez con el
  motivo; si sigue, falla la ronda. Proyectos ya instalados: reinstalar.
- Gatekeeper (`D4`/`D18`, `T2.3`): nuevo `scripts/revision/gatekeeper.mjs` (sin modelo).
  Lee `via.md` para saber qué dictámenes exigir, comprueba que cada uno es el que sale
  hoy de su informe (hash) y que el del aprobador es coherente con los de los revisores,
  y **vuelve a correr la suite** (`--tests`): no se fía del campo `tests` del aprobador.
  Falta, alteración, JSON roto, aprobador sin aprobar o tests rojos → `RECHAZADO` (sale 2).
  Todo en verde → `MERGE` solo con radio `bajo`, vía SDD y `--automerge` /
  `FABRICA_AUTOMERGE=1`; si no, `PR`. Sin `--radio` (lo calcula `T2.4`) asume `nucleo`.
  Deja `.revision/TX.Y/gatekeeper.json`. Aún no lo llama `fabrica.mjs` (`T2.6`).
- Revisores Gemini (`L14`, `T2.7`): `buildSystem` añade a todos los roles «No tienes herramientas: no puedes
  ejecutar comandos, tests ni leer archivos…». Sin eso, Flash 3.8 intentaba ejecutar comandos en Lógica, `agy`
  se lo negaba y no entregaba informe (0 de 5 corridas; con la frase, 4 de 4). Medido solo en Lógica; Seguridad
  y el auditor de spec reciben la misma frase sin medir su efecto.
- Integración (`D4`/`D18`, `T2.6`): nuevo `scripts/revision/integrar.mjs`. Con la rama de la tarea
  ya confirmada y limpia, pide el veredicto al gatekeeper y actúa: `RECHAZADO` no toca nada, `PR`
  sube la rama y abre el PR, `MERGE` abre el PR, espera `gh pr checks --watch` y lo mezcla; CI rojo,
  sin checks o mezcla fallida dejan el PR abierto. Se niega en la base y con cambios sin confirmar.
  `--dry-run` no sube nada. Auto-merge apagado por defecto (`--automerge` / `FABRICA_AUTOMERGE=1`).
  Espera hasta 1 min a que GitHub registre los checks de un PR recién abierto (sin eso, «no checks
  reported» impedía el merge). Probado con git real y `gh` simulado, y de punta a punta en un repo
  público real (PR abierto, check `tests` verde, PR mezclado). `revision.md` documenta el flujo.
- CI y protección de rama (`D19`, `T2.5`): el carril trae `.github/workflows/fabrica.yml`
  (job `tests` obligatorio, `radio` informativo en el resumen del PR; adapta `npm test` y
  Node) y `scripts/fabrica/proteger-rama.sh <dueño/repo>`, que sin `--aplicar` solo muestra
  la regla (check `tests`, rama al día, admins incluidos, sin force-push). Pide repo
  público o plan Pro/Team. Probado contra GitHub real en un repo público (el check corrió y la
  protección quedó aplicada).
- Radio de impacto (`D4`, `T2.4`): nuevo `scripts/revision/radio.mjs` (sin modelo) clasifica
  el diff contra la base en `bajo` o `nucleo`. Reutiliza la lista de núcleo de `via.mjs`
  (ahora partida en estructura y semántica, mismo comportamiento) y se afina por proyecto
  con `scripts/revision/nucleo.json` (`patrones`: regex extra; el carril software trae la
  plantilla vacía). Un test solo cuenta como núcleo si toca la estructura (CI, `.claude`,
  la fábrica, `.env`, constitución): un test de autenticación no sube el radio. Sin cambios,
  sin git, base inválida o `nucleo.json` roto → `nucleo` con el motivo. El gatekeeper lo
  llama solo (base = `--base`, la de `via.md` o `HEAD`); `--radio` queda para pruebas.
- Desarrollo: `vitest.config.js` sube `testTimeout` a 60 s; los tests de `fabrica.test.js`
  ejecutan el pipeline completo y superaban los 5 s por defecto en máquinas lentas (WSL).
- Evidencia de API (`D16`, `T1.15`): un escenario de `escenarios.json` puede llevar
  `peticiones` (método, ruta, cabeceras, cuerpo y la respuesta que dice la spec).
  Nuevo `scripts/revision/api.mjs` (sin modelo): `prueba.mjs --servidor "<cmd>"` (o
  `FABRICA_SERVIDOR`) levanta la app del worktree en un puerto libre, hace cada
  petición, guarda la respuesta real (cabeceras de sesión ocultas) y apaga el
  servidor siempre. Respuesta distinta a la spec → falla la ronda; sin servidor
  configurado, los escenarios de API fallan diciéndolo. La página muestra petición y
  respuesta junto a «La spec dice» y el `curl` para repetirla. El `probador` aprende
  el formato. Proyectos ya instalados: reinstalar para recibir `api.mjs`.
- `fabrica.mjs` ya no se cae con `EPIPE` si un proceso hijo termina sin leer su
  entrada (`L13`).
- `fabrica.mjs` copia en cada corrida la `memoria.md` del repo principal a
  `.revision/TX.Y/memoria.md` y el aprobador lee esa: una `Dn` sin commitear ya no
  bloquea la tarea al relanzar (`L11`).
- Roles con su evidencia (`D14`/`D16`, `T1.14`): `evidencia.mjs` rige ya los
  informes de Seguridad, Lógica, UI, Código y aprobador, y el del auditor de spec:
  uno inválido se reintenta diciendo por qué y, si sigue inválido, falla la ronda.
  Añade lo de cada rol (`--rol`): superficie de entrada y sonda por cada CRITICAL o
  HIGH; recorrido y cada captura citada; `archivo:línea` y comandos; «leído» dicho
  arriba. Nuevo `scripts/revision/sondas.mjs` (sin modelo): ejecuta los ataques y
  casos borde que Seguridad y Lógica escriben como datos (`roles/_sondas.md`) y deja
  `evidencia/sondas.json`. `capturas.sh` acepta una pantalla, deja también un WebP
  reducido y ya no se cuelga (`L10`). `escenarios.json` admite `pantallas`. La página
  suma Seguridad, Casos borde y UX/UI, con capturas incrustadas; un ataque
  reproducido sube a «Necesita tu OK». `docs/evidencia/` guarda las capturas solo
  dentro de la página. Los escenarios `comando` ya no pueden leer `.env`,
  `local_privado/` ni rutas fuera del proyecto. Proyectos ya instalados: reinstalar
  los roles, o sus informes se rechazarán.
- Modo grupo y parada (`D14`/`D15`, `T1.13`): `fabrica grupo GN` corre en orden
  las tareas de la tabla «Grupos» de `planner.md` en un mismo worktree (nuevo
  `scripts/fabrica/grupo.mjs`: sin modelo ni git) y se detiene una sola vez: grupo
  terminado, supuesto bloqueante sin confirmar (una `Dn` de `memoria.md` que cita
  `TX.Y/sN` lo confirma al relanzar; `--desde TX.Y` rehace desde una tarea) o una
  tarea sin aprobar. Deja la página del grupo; `--proponer` registra la evidencia
  en `docs/evidencia/GN/` y redacta un commit por tarea sin ejecutarlo. Rechaza
  un grupo cuya orden contradice la columna «Dep.». `pagina.mjs` marca como
  confirmados los supuestos con `Dn` sin tocar los archivos hasheados.
- Página de evidencia (`D14`/`D15`, `T1.12`): el nuevo `scripts/revision/pagina.mjs`
  (sin modelo) arma `.revision/<id>/evidencia.html` desde `evidencia/`: un solo
  archivo, sin scripts ni recursos externos, con «Necesita tu OK» arriba (los
  supuestos sin confirmar, en ámbar), el flujo de cada tarea con los valores
  obtenidos al ejecutar, la matriz criterio → test → resultado
  («ejecutado» o «leído») y el comando para repetir cada uno. Si los hashes de
  `prueba.mjs` no coinciden, avisa en rojo arriba. `--registrar` copia página y
  evidencia a `docs/evidencia/<id>/` (se niega si fue alterada). `escenarios.json`
  admite `flujo` y `supuestos`; `fabrica.mjs` genera la página al terminar y la
  enlaza en `fabrica.md`. Todo lo que escribe un modelo se escapa.
- `prueba.mjs` y agente `probador` (`D14`, `T1.11`): el probador deriva de la
  spec (sin leer el código) `.revision/TX.Y/escenarios.json`; `prueba.mjs`, sin
  modelo y fuera de los permisos de los agentes, corre la suite, los tests
  nuevos contra `HEAD` (deben fallar), opcionalmente la cobertura
  (`FABRICA_COBERTURA`) y los escenarios en UTC, Lima y Tokio. Escribe
  `evidencia/` con salida literal, `matriz.md` (criterio → test → resultado,
  «ejecutado» o «leído»), comando para repetir cada escenario y hash de cada
  archivo (`--verificar` detecta alteraciones). `fabrica.mjs` lo corre al
  inicio de cada ronda: si algo falla, la ronda es CAMBIOS REQUERIDOS sin
  llamar a revisores ni aprobador; el aprobador recibe la ruta de la matriz.
  Los escenarios `comando` son argv de solo lectura. Cierra `L7`; mitiga `L9`.
- Contrato común de informe (`D14`, `T1.10`): `_formato.md` añade las secciones
  «Qué verifiqué», «Evidencia», «Qué supuse» y «Qué no pude verificar», y el
  nuevo `scripts/revision/evidencia.mjs` (sin modelo) rechaza un informe sin
  ellas, con «todo» sin lista, con rutas de evidencia inexistentes o con
  «Ninguno» en supuestos cuando la spec los declara. `spec.mjs` trata una
  «Inferencia a confirmar» como HIGH. La plantilla de spec suma «Supuestos» y
  un ejemplo ejecutable por criterio.
- Revisores sin API key (`D13` de IA Factory): `gemini.mjs` usa por defecto
  `agy` (Antigravity CLI) con la cuenta personal, `AGY_MODEL` por defecto
  `gemini-4-argon-medium`, en `--mode plan`, desde una carpeta temporal y con
  el prompt por `stream-json`. Descarta el informe si el árbol cambia y
  reintenta respuestas vacías o sin el formato de `_formato.md`.
  `GEMINI_MOTOR=api` conserva la ruta con clave, ya sin imágenes.
- El Revisor UI pasa a Claude: agente `revisor-ui` del carril software, que lee
  las capturas. `gemini.mjs` deja el rol `ui` y `--imagen`.
- `fabrica.mjs`: con cuota o límite agotado (Gemini o Claude) sale al usuario
  con la orden para relanzar, sin gastar ronda.
- `SKILL.md`: nuevo doc de dominio `constitucion-<carril>.md` (reglas duras
  del carril, única fuente; se envía a los revisores externos). El "Brain" de
  la propuesta Universal AI Factory se mapea sobre el harness, sin `wiki/` ni
  `index.md` aparte (`D8` de IA Factory).
- Carriles: lo propio de cada carril vive en `skills/ia-factory/carriles/<c>/`.
  El carril software trae `constitucion-software.md` (plantilla de reglas
  duras) y se lleva los roles de seguridad, lógica y UI y `capturas.sh`.
- `instalar.sh --carril <c>`: núcleo de revisión + lo del carril +
  `constitucion-<c>.md` en la raíz. `--con-revision` sigue funcionando como
  alias de `--carril software` (mismos archivos que 1.0 + la constitución).
- `gemini.mjs --carril <c>` (por defecto `software`) envía
  `constitucion-<c>.md` a los revisores; si no existe (proyecto 1.0), avisa y
  sigue con `_contexto.md`. `_contexto.md` ya no lleva reglas duras.
- Planificador, constructor y revisor de código leen la constitución.
- `gemini.mjs` reintenta hasta 3 veces los 503 y los 429 por minuto (backoff
  con jitter o la espera de `RetryInfo`) y falla de inmediato, con qué hacer,
  ante `limit: 0`, cuota diaria, 404 o esperas de más de 90 s. `revision.md`
  ya no asume Gemini Pro: avisa que requiere facturación.
- Tests nuevos de `instalar.sh` (`tests/instalar.test.js`).
- Auditor adversarial de la spec antes de construir (`revision.md ## 3`,
  paso 2): `gemini.mjs spec --tarea TX.Y` corre chequeos deterministas
  (`scripts/revision/spec.mjs`: secciones de la plantilla, «No incluye»,
  criterios con «→ test», términos vagos, archivos fuera de «Tocar» del
  backlog, preguntas sin resolver) y envía a Gemini la spec + la fila de
  `planner.md §4` + esos chequeos, con el rol común `roles/spec.md`. Alcance
  extra y requisitos ambiguos son HIGH; vuelven al planificador (máx. 2
  rondas). Planificador y aprobador lo conocen. Tests en `tests/spec.test.js`.
- Worktree aislado por tarea (`revision.md ## 3`, paso 3):
  `scripts/fabrica/worktree.sh crear | listar | limpiar TX.Y`, instalado con
  cualquier carril. Rama `fabrica/TX.Y` en `<padre>/<repo>.fabrica/TX.Y`
  (`FABRICA_WORKTREES` lo cambia), idempotente, funciona desde dentro de otro
  worktree, enlaza `.env.local`; `limpiar` se niega con cambios sin commitear
  (salvo `--forzar`) y solo borra la rama si ya está integrada en `HEAD`.
  Tests en `tests/worktree.test.js`.
- Vía rápida FTD o cadena completa SDD (`revision.md ## 2`, paso 4):
  `node scripts/revision/via.mjs --tarea TX.Y` clasifica con la fila del
  backlog, la sección «Archivos» de la spec y el diff real, y escribe
  `.revision/TX.Y/via.md`. FTD (≤ 3 archivos y ≤ 60 líneas de código, todo
  planeado, nada de núcleo, no 🔒) corre Seguridad + Código (+ UI si es
  visible) y se salta Lógica; nunca habilita merge automático. Ambas vías
  auditan la spec. Se reclasifica en cada ronda. El aprobador acepta la falta
  de `logica` en FTD (`D9` de IA Factory). Tests en `tests/via.test.js`.
- Roles de seguridad, lógica y UI del carril software sin contenido del
  proyecto de origen: los ejemplos pasan a huecos `<...>` (`L2` de IA Factory).
- Orquestador (`revision.md ## 3`): `node scripts/fabrica/fabrica.mjs TX.Y
  [--carril c] [--url URL] [--solo-revision]` corre en el worktree de la
  tarea spec → auditoría (máx. 2 rondas; con «Preguntas abiertas» se detiene)
  → constructor → `via.mjs` → revisores de la vía en paralelo → aprobador, y
  deja `.revision/TX.Y/fabrica.md` (pasos y costo). Los roles Claude son
  agentes amnésicos `claude -p --agent <rol>` con `acceptEdits`, Bash solo
  para la suite (`FABRICA_TESTS`, por defecto `npm test`), git de lectura y
  `FABRICA_PERMITIDOS`; commit, push, merge, rebase y reset negados (`D10` de
  IA Factory). Salida 0 aprobado · 2 cambios requeridos · 3 bloqueado o al
  usuario · 1 error. Una sola ronda de revisión (el bucle llega en `T1.7`).
  `gemini.mjs` exporta `parseDotenv`. Tests en `tests/fabrica.test.js`.
- Bucle de corrección en `fabrica.mjs` (propuesta §5 Fase 5): con CAMBIOS
  REQUERIDOS los informes de la ronda pasan a `.revision/TX.Y/ronda-N/`, el
  constructor corrige contra ese `veredicto.md` y deja `correcciones.md`, y
  se repite vía → revisores → aprobador, hasta 3 rondas por corrida (también
  con `--solo-revision`). A la 3.ª sin aprobar sale con código 2 y
  `fabrica.md` trae el veredicto de cada ronda y el último completo para el
  usuario; BLOQUEADO corta el bucle. Constructor y aprobador saben leer las
  rondas anteriores. Las 3 rondas son un presupuesto de la tarea (`D11` de
  IA Factory): relanzar no lo renueva y, gastado, sale con 3 sin llamar
  agentes; `--reiniciar-rondas` archiva el historial en `intento-K/` y da 3
  nuevas.
- `worktree.sh crear` corre `FABRICA_PREPARAR` (entorno o `.env.local`, p. ej.
  `npm ci`) dentro del worktree recién creado: lo ignorado por git, como
  `node_modules/`, no viajaba y la suite fallaba en el worktree. Si el
  comando falla, quita el worktree (y la rama nueva) para reintentar.
- `spec.mjs`: en «Archivos» solo cuenta como archivo lo que tiene forma de
  ruta. Antes, nombres de función citados (`totalConIva`, `describe("x")`)
  daban un HIGH falso de alcance extra que trababa la spec y alteraba la vía.

## 1.0.0 — 2026-11-02
- Nace IA Factory a partir del skill `harness-agente-multisesion` (principios
  §1-§20, plantillas del núcleo y doc de dominio de datos/ML).
- Las plantillas pasan de bloques dentro de `SKILL.md` a archivos en
  `skills/ia-factory/plantillas/` (una sola fuente, copiables por `instalar.sh`).
- Nuevo principio §21 y módulo de revisión multi-agente: planificador,
  constructor, approver (Claude Opus 5.5), revisor de código (Claude Sonnet
  5.5) y revisores de seguridad, lógica y UI con Gemini Pro
  (`scripts/revision/gemini.mjs`, `capturas.sh`). Caso de origen: propuesta M1
  del proyecto Supervisión de Contratistas (decisión D15 allí).
- Distribución como plugin de Claude Code (`.claude-plugin/`) + `instalar.sh`.
