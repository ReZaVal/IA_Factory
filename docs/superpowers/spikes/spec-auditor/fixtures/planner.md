# planner.md — cuaderno de notas (fixture de la medición del auditor de spec)

## 4. Backlog de tareas
| ID | Tarea | Dep. | Ses. | Leer | Tocar | Criterio de salida |
|---|---|---|---|---|---|---|
| ⬜ T9.3 | Buscar notas por texto: `buscarNotas(notas, consulta)` | — | 1 | `D1`, `D2` | `src/notas.js`, `tests/notas.test.js` | `buscarNotas` exportada; devuelve las notas cuyo título o cuerpo contienen la consulta, sin distinguir mayúsculas; consulta vacía → `[]`; conserva el orden original de las notas; tests en verde |
