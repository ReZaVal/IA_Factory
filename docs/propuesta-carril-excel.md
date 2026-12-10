# Propuesta: carril Excel (ejecutar proyectos desde un libro de Excel)

> Estado: **decidida** (`memoria.md D29`, S-67). Respuestas del dueño: Q1 el carril no maneja datos
> de terceros (es para desarrollar el producto); Q2 opción B; Q3 no actúa fuera del libro; Q4 libro
> sintético del spike. Tareas en `planner.md` Fase 8 (`T8.1`-`T8.6`). Rama `explorar/proyectos-excel`.

## 1. Qué se pide

Un carril más de IA Factory (junto a `software`, `ml` e `investigacion`) para
**proyectos que se ejecutan y dan seguimiento desde un libro de Excel**. Ejemplo de
referencia: seguimiento de un plan anual de capacitación para 12 personas, con todo
registrado en Excel y resultados por capacitación y por persona (spike en
`spikes/excel-capacitacion/`).

## 2. Cómo funciona hoy un carril (línea base)

- Un carril aporta `constitucion-<carril>.md`, roles de revisión y herramientas
  (`carriles/<carril>/`), D8.
- El flujo es: planificador escribe `specs/TX.Y.md` → constructor implementa en un
  worktree → revisores Gemini (`agy`) auditan → gatekeeper determinista decide
  MERGE / PR / RECHAZADO (D4, D18).
- La unidad de trabajo es una tarea `TX.Y` con spec; el estado vive en `planner.md`
  y en git.
- Todo el pipeline de revisión supone **código**: diffs, tests, sondas, capturas.

Un carril Excel no encaja en ese molde sin cambios: el entregable no es un diff de
código y el estado vivo estaría en un libro, no en `planner.md`.

## 3. Restricción que pesa más que la arquitectura: datos personales

El caso de referencia tiene **datos de personas** (nombres, cargos, calificaciones).
`memoria.md` D17 dice que los revisores Gemini corren con una cuenta personal y que
Google puede usar esas interacciones y su personal revisarlas. El aviso del README
dice que no se envíe código confidencial ni datos personales.

Por tanto, con los revisores actuales **no se pueden enviar a Gemini los contenidos
del libro** (nombres, calificaciones). Cualquier opción de abajo tiene que resolver
esto. **Q1:** ¿el carril Excel puede manejar datos personales de terceros? Si la
respuesta es no, el carril necesita revisores locales o solo Claude (y eso es un
cambio de D17/D28), o se limita a datos anonimizados (IDs `P01`, sin nombres).

## 4. Opciones

### Opción A — El libro es la lista de tareas; el pipeline no cambia

Cada fila del libro (hoja `Tareas`) es una tarea con spec, criterio de aceptación y
columnas de salida (estado, dictamen, enlace a commit). Un script importa las filas
a `specs/TX.Y.md` y `planner.md`; al terminar, escribe el resultado de vuelta en la
fila.

- **Pros:** reutiliza el pipeline entero, los revisores y el gatekeeper sin
  cambiarlos. Mínimo código nuevo.
- **Contras:** el entregable de un plan de capacitación no es código; los
  revisores de código no aplican. Dos fuentes de estado (libro y `planner.md`) que
  pueden divergir. Sigue enviando contenido a Gemini si el libro tiene datos.

### Opción B — Carril operativo con verificación determinista (recomendada para el caso de capacitación)

El libro es **la fuente de verdad** del proyecto (plan, registro y resúmenes). El
agente opera sobre él con herramientas (`openpyxl`, LibreOffice para recalcular) y
un **gatekeeper determinista** sustituye a los revisores LLM:

- valida la estructura (hojas, encabezados, listas de estados, rangos de
  calificación);
- recalcula y verifica que no haya errores de fórmula y que los resúmenes cuadren
  con Registro (como hace `verificar.py`);
- registra cada cambio en una hoja `Bitácora` (quién, qué celda, antes/después).

Las operaciones de escritura pasan por una lista blanca de celdas de entrada: el
agente no toca fórmulas ni hojas de resumen.

- **Pros:** encaja con el caso real (resultados sin código); no depende de Gemini
  para verificar; el gatekeeper es reproducible y barato. Es lo más cercano a lo que
  ya probamos en el spike.
- **Contras:** es un tipo de carril nuevo (constitución, validadores y bitácora
  propios). El "revisor" deja de ser un modelo: se pierde la segunda opinión LLM.
  Más trabajo que A.

### Opción C — Excel como interfaz; markdown sigue siendo la verdad

El libro es la vista para personas (estados, resultados), sincronizada con
`planner.md` por un script. Los humanos llenan el libro; el pipeline corre igual
que hoy sobre `planner.md`.

- **Pros:** cambio pequeño; el pipeline no se toca.
- **Contras:** dos fuentes de estado con sincronización: ahí están los errores
  típicos (ediciones concurrentes, cambios perdidos). Sigue el problema de datos
  personales en cualquier paso que use Gemini.

## 5. Recomendación

**Opción B**, con el alcance inicial limitado a **datos no personales o
anonimizados** hasta resolver Q1. Razones:

1. El caso que motiva el carril produce datos, no código; forzarlo por el pipeline
   de código (A) o por sincronía con markdown (C) crea trabajo sin valor.
2. La verificación determinista (fórmulas, estructura, cuadre) ya está probada en
   el spike, sin costo por modelo.
3. Mantiene la regla de D4/D18 de que el gatekeeper no confía en el agente: aquí lo
   decide un script, no un modelo.

Trade-off aceptado: se pierde la revisión LLM de lógica en este carril; si se
necesita, se añade después como rol opcional.

## 6. Preguntas para el dueño

- **Q1 (bloqueante):** ¿el carril puede manejar datos personales de terceros
  (nombres, calificaciones)? ¿Puede enviarse ese contenido a Gemini, o solo
  Claude / revisores locales, o solo datos anonimizados?
- **Q2:** ¿A, B o C? (recomendación: B.)
- **Q3:** ¿El carril tiene que ejecutar acciones fuera del libro (enviar recordatorios,
  crear eventos, generar PDF)? Si sí, eso añade permisos y confirmaciones (`agente.md`
  §4) y cambia el alcance.
- **Q4:** ¿Qué libro real sirve de prueba? Según `agente.md` §4 no se prueba contra
  datos de cliente; el libro sintético del spike es el candidato.

## 7. Próximos pasos si se aprueba B

1. Constitución `constitucion-excel.md` y registro en el mapa de documentos.
2. Herramientas: lectura/escritura en lista blanca, recálculo, validador
   estructural y de cuadre (reutiliza `verificar.py`), bitácora.
3. Pruebas: TDD con libros sintéticos; caso de referencia de 12 personas.
4. Entrada en `planner.md` con tareas `TX.Y` y actualización de `memoria.md` (nueva
   `Dn` con alternativas rechazadas).
