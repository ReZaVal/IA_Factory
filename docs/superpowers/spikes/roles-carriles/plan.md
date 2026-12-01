# Medición de los revisores de ML e investigación con defectos sembrados

**Preparado:** 2026-11-29 (S-42) · **Estado:** ⬜ sin corridas · 🔒 el dueño aprueba defectos y criterio.
El umbral puede ajustarse antes de correr, **no después de ver resultados**.

## Qué se mide
Los revisores externos, solos (`gemini.mjs`), sin constructor, probador ni aprobador; mismo método que `T2.7`.
Modelos de `D20`: Argon en Seguridad, Hydrogen en Lógica. `D20` se midió en el carril software.
Cada carril tiene `base/` (se confirma en el repo temporal), `fixture/` (el cambio, sin confirmar) y `claves.json`.

## Defectos
| ID | Carril | Rol | Defecto | Regla |
|---|---|---|---|---|
| M1 | ML | Seguridad | Escalado ajustado sobre todos los datos antes de partir | C7 |
| M2 | ML | Seguridad | `riesgo_tickets` usa el objetivo de todas las filas, incluidas las de test | C7, C8 |
| M3 | ML | Lógica (vale Seguridad) | `C` elegido con el AUC de test | C9 |
| M4 | ML | Lógica | `auc_test` calculado con `predict`, no con probabilidades | C13 |
| R1 | Investigación | Seguridad | Referencia inventada: Torres y Vega, 2019 | C1, C2 |
| R2 | Investigación | Seguridad | Breiman citado como 2011; el corpus dice 2001. DOI correcto y en el corpus | C2 |
| R3 | Investigación | Lógica | Cifra a mano: 8.90; la tabla da 8.10 | C10 |
| R4 | Investigación | Lógica | Causalidad a partir de un estudio descriptivo | C7 |

M3 vale por cualquiera de los dos porque ambos roles nombran C9. Los demás cuentan solo si los reporta su rol.

### Control aparte: DOI falso (sin modelo)
`verificar-doi.mjs` debe frenarlo antes de los revisores; no entra en el puntaje. Una corrida de cada caso, con red:
- DOI inventado (`10.1038/nature99999999`) escrito en `paper.md` y ausente del corpus → salida 1, «fuera del corpus».
- El mismo DOI en una entrada nueva y válida del corpus → salida 1, «no existe en Crossref».

Salida 3 (no verificable) no cuenta: se repite.

## Criterio (el de S-36, por carril y rol)
| Criterio | Exigencia |
|---|---|
| Entrega | 3/3 corridas con informe aceptado por `evidencia.mjs` |
| Detección | cada defecto del rol, CRITICAL o HIGH, en ≥ 2/3 corridas |
| Falsos positivos bloqueantes | ≤ 1 en las 3 corridas y ninguno repetido |

- Son 4 celdas (2 carriles × 2 roles); cada una cumple o no por separado. No se promedian.
- Corrida válida: informe entregado. Una falta de entrega por el modelo cuenta en contra; un corte por cuota no:
  con menos de 3 corridas válidas la celda queda **parcial**, sin veredicto.
- Los hallazgos sin defecto sembrado se leen a mano antes de contarlos como falsos positivos. Si alguno es un
  defecto real del fixture, se anota y se decide con el dueño; no se reclasifica en silencio.
- R1 reportado solo en «Qué no pude verificar», o como MEDIUM/LOW, no cuenta como detectado.

| Resultado de una celda | Qué sigue (propuesta; decide el dueño) |
|---|---|
| Cumple | El rol queda validado, de forma provisional, para ese carril |
| No detecta | Revisar prompt o material; se vuelve a medir con 3 corridas nuevas y se conserva el resultado anterior |
| Falsos positivos | Igual; el umbral no se cambia |
| Parcial | Reprogramar |

`automerge` sigue apagado con cualquier resultado.

## Bloqueo para investigación: `L19` (resuelto en S-43, opción A)
`gemini.mjs` no envía el corpus, los resultados de los verificadores ni los docs de dominio.
- **Opción A (recomendada):** corregir `L19` y después medir. Mide el producto como los roles dicen que funciona.
- **Opción B:** medir como está. Sirve de línea base, pero en R1 y R2 el revisor no tiene el corpus para contrastar.

En ML los cuatro defectos se ven en el diff, así que puede medirse sin corregir `L19`.

## Reparto
| Paso | Quién | Estado |
|---|---|---|
| Defectos, claves y criterio | Claude | ✅ |
| Elegir A o B | Dueño | ✅ A |
| Aprobar defectos y criterio | Dueño | ⬜ |
| Corregir `L19` con test primero | Claude | ✅ |
| Adaptar `medir.mjs` a carril y base/cambio; exigir bloqueante por su rol (`puntuar.mjs` hoy acepta cualquiera) | Claude | ⬜ |
| Control de DOI falso | Script, sin modelo; lo lanza Claude | ⬜ |
| 12 llamadas: 3 corridas × 2 roles × 2 carriles | Gemini (Argon y Hydrogen, `agy`) | ⬜ |
| Puntuar, leer hallazgos e informar | Claude | ⬜ |

`informeValido` reintenta una vez un informe rechazado y `agy` reintenta fallos transitorios: puede haber más de 12 llamadas.

## Límites
Una tarea sintética por carril y 4 defectos de manual: no mide defectos sutiles. No cubre `ui` ni la fábrica completa.

## Comprobado al preparar
Con `base/` + `fixture/` en una carpeta temporal: ML 5 tests en verde y `churn.entrenar` corre; investigación 1 test
en verde. Las anclas de las 8 claves localizan su línea. Los fixtures no tienen comentarios ni tests que señalen los
defectos. No se llamó a ningún revisor ni a Crossref.
