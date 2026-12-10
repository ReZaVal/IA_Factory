# constitucion-excel.md — Reglas duras del carril Excel

<!-- IA Factory: reemplaza cada <...> al instalar y borra los ejemplos que no
apliquen. Es la ÚNICA fuente de las reglas duras del carril Excel (memoria.md
D29): el planificador la lee al escribir la spec, el constructor la respeta y
`scripts/revision/gemini.mjs` la envía a los revisores externos. Sale a
Google: nada sensible aquí (nombres de hojas reales, rutas privadas, claves). -->

Una regla dura es la que un cambio **nunca** puede romper, aunque la spec lo
pida: si choca con la spec, gana la constitución y el choque se lleva al
usuario. Cambiar o quitar una regla es una decisión `Dn` en `memoria.md`.

## 1. Datos
- **E1** — El carril es para desarrollar el producto, no para operar datos de
  terceros. Ningún dato personal real de terceros (nombres, calificaciones,
  salud, datos de contacto) entra al libro, a los tests ni a los ejemplos. Los
  libros de prueba son sintéticos.
- **E2** — Los revisores externos no reciben el contenido de los libros: solo
  la spec, el dictamen de la herramienta y la constitución.

## 2. Escritura
- **E3** — El agente escribe solo en las celdas de entrada declaradas en
  `entradas.json` del libro (lista blanca por hoja y rango). Cualquier otra
  celda se rechaza, sin escribir nada.
- **E4** — Nunca se escriben fórmulas ni se modifican fórmulas existentes, y
  ninguna hoja de resumen se toca. Un valor que empiece por `=` se rechaza.
- **E5** — Cada escritura deja una fila en la hoja `Bitácora` (quién, cuándo,
  hoja, celda, valor anterior, valor nuevo). Si la bitácora no se puede
  escribir, la escritura no se hace.

## 3. Alcance
- **E6** — Nada fuera del libro: el carril no envía correos ni mensajes, no crea
  eventos, no genera PDF ni otros entregables, y no llama a servicios externos.
- **E7** — El gatekeeper determinista decide si el libro está correcto. El
  agente no puede marcar su propio trabajo como aprobado.

## 4. Verificación
- **E8** — Antes de dar un cambio por bueno: la estructura coincide con
  `entradas.json`, no hay errores de fórmula al recalcular y los resúmenes
  cuadran con su hoja de registro.
