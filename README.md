# IA Factory

**Un proyecto de software que un agente de IA puede llevar a término a lo largo de muchas sesiones, sin memoria entre ellas, con el código construido y revisado por roles separados.**

> **Aviso: para proyectos personales.** IA Factory está pensada y probada para tus propios proyectos y repos de
> prueba, no para código de clientes ni de terceros. Los revisores Gemini corren por `agy` con una cuenta Google
> personal: Google puede usar esas interacciones para mejorar sus productos y su personal puede revisarlas. No envíes
> secretos, datos personales ni código confidencial. Para uso con clientes necesitarías términos empresariales o
> revisores solo Claude; no están construidos.

## El problema

Un agente de IA olvida todo al cerrar la sesión. Eso hace que un proyecto largo se desordene: se repiten errores, se
re-deciden cosas ya decididas y nadie sabe qué sigue. Además, el mismo modelo que escribe el código suele aprobarlo.

## Qué hace IA Factory

1. **Harness multi-sesión.** Cinco documentos con roles separados que el agente lee y mantiene entre sesiones:
   - `agente.md`: contrato de entrada para cualquier modelo (Claude, GPT, Gemini u otro).
   - `manager.md`: fases del proyecto y el mapa de lectura.
   - `memoria.md`: decisiones con sus alternativas rechazadas.
   - `planner.md`: tareas `TX.Y` por sesión, con su bitácora.
   - `learn.md`: errores y las reglas que dejaron, para no repetirlos.
2. **Pipeline de construcción y revisión.** Un planificador escribe la spec, un constructor implementa, y revisores
   independientes (de otro proveedor) auditan seguridad, lógica, código y UI. Un aprobador decide y un gatekeeper
   determinista, que no confía en el agente, decide si la tarea se mezcla, va a PR o se rechaza.

| Rol | Modelo por defecto |
|---|---|
| Planificador (spec) | Claude Opus 5.5 |
| Constructor | Claude Sonnet 5.5 |
| Revisor de spec | Gemini Neon (`agy`) |
| Revisor de seguridad y datos | Gemini Neon (`agy`) |
| Revisor de lógica y métricas | Gemini Hydrogen (`agy`) |
| Revisor de código | Gemini Hydrogen (`agy`) |
| Revisor de UI (con capturas) | Claude Sonnet 5.5 |
| Aprobador | Claude Opus 5.5 |

Cada rol se cambia con `FABRICA_MODEL_<ROL>` (Claude) o `AGY_MODEL_<ROL>` (Gemini), o con
`node scripts/revision/roles.mjs listar`.

### Garantías del gatekeeper (versión 1.3.0)

- **Huella del código revisado.** Cada informe registra el SHA del base y un hash del código que revisó. Si el código
  cambia después, el informe se rechaza. El hash no cambia con el commit.
- **Respaldo opt-in.** Con `FABRICA_RESPALDO=claude`, si el motor Gemini falla, Claude escribe el informe. Está apagado
  por defecto.
- **Estado de cierre.** `DONE` (se mezcla), `DONE_WITH_FOLLOWUPS` (PR para revisar a mano) o `BLOCKED` (se lleva al
  usuario).
- **Ninguna aprobación automática.** Si un informe es inválido se reintenta; si sigue inválido, no se guarda.

## Carril Excel: proyectos que se siguen desde un libro

Para proyectos cuyo estado vive en un libro de Excel en lugar de código, por ejemplo un plan anual de capacitación.
El agente escribe solo en celdas de entrada declaradas (lista blanca), y cada escritura queda en la hoja `Bitácora`
con quién, qué celda y los valores anterior y nuevo. Un gatekeeper determinista recalcula el libro con LibreOffice y
revisa errores de fórmula y cuadres entre resúmenes; si no puede recalcular, rechaza. No envía contenido a ningún
revisor externo y no actúa fuera del libro.

Requisitos en el proyecto: `npm i -D exceljs` y `soffice` (LibreOffice) en el PATH. La plantilla del libro sintético
de 12 personas se genera con `node scripts/excel/plantilla.mjs plan.xlsx`.

## Instalar

**1. Plugin de Claude Code** (trae el skill `ia-factory`, que adapta las plantillas a tu proyecto). En Claude Code:

```
/plugin marketplace add ReZaVal/IA_Personal_Factory
/plugin install ia-factory@ia-factory
```

**2. Copiar las plantillas al proyecto.** Sirve también para Cursor, Codex, Gemini CLI u otros agentes:

```bash
./instalar.sh /ruta/al/proyecto                    # solo el harness
./instalar.sh /ruta/al/proyecto --carril software  # + pipeline de revisión (software)
./instalar.sh /ruta/al/proyecto --carril ml        # + carril de machine learning
./instalar.sh /ruta/al/proyecto --carril investigacion --c14 "<regla propia del dominio>"
./instalar.sh /ruta/al/proyecto --carril excel     # seguimiento desde un libro de Excel (sin revisores con agentes)
```

`instalar.sh` no sobrescribe nada que ya exista.

**3. Adaptar.** Abre el proyecto con tu agente y pide: *"instala IA Factory"*. El agente entrevista lo justo (objetivo,
fases, ritmo, datos sensibles), llena las plantillas y registra las decisiones en `memoria.md`.

**4. Revisores Gemini** (con `--carril software`, `ml` o `investigacion`; el carril `excel` no los usa): inicia sesión una vez en Antigravity CLI (`agy`), sin API key. Luego
llena `scripts/revision/roles/_contexto.md` y `constitucion-<carril>.md` (las reglas duras que reciben los revisores)
y los huecos `<...>` de los roles.

Comprueba los modelos disponibles con `node scripts/revision/gemini.mjs --modelos`. Para la API con clave o para otro
proveedor, ver `revision.md ## 6`.

## Uso típico

```bash
node scripts/revision/gemini.mjs spec --tarea T1.1      # audita la spec contra el backlog antes de construir
node scripts/revision/via.mjs --tarea T1.1              # decide vía rápida (FTD) o completa (SDD) y qué revisores corren
node scripts/fabrica/fabrica.mjs T1.1                   # orquesta planificar, construir, revisar y decidir
```

## Estado

- Versión 1.3.0. Suite de pruebas: 722 tests (`npm test`).
- Probado en repos de prueba con corridas reales de los revisores Gemini por `agy`.
- Todavía sin datos públicos de benchmark. Las mediciones internas de revisores (con defectos sembrados) están en el
  historial del proyecto, no en esta versión.

## Qué no es

- No es un producto para equipos ni para clientes.
- No sustituye la revisión humana: el dueño del proyecto decide alcance, arquitectura y cualquier merge que no sea de
  radio bajo.
- No funciona sin un agente de IA que lea y escriba los documentos; los documentos no se mantienen solos.

## Desarrollo de IA Factory

```bash
npm install
npm test
```

Las mejoras nacen en los proyectos que lo usan: se registran en `learn.md` del proyecto y se incorporan aquí con su
caso real. Cambios por versión en [CHANGELOG.md](CHANGELOG.md).

## Licencia

Apache License 2.0. Ver [LICENSE](LICENSE).
