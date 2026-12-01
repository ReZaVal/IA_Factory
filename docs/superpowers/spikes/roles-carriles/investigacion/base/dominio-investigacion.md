# dominio-investigacion.md — Dominio de IA_Factory_Research_Test

Estudio sintético para probar el carril investigación de IA Factory. Dueño del dominio de código.

## 1. Datos
`datos/encuesta.csv` (`id,grupo,puntaje`), sintético y versionado a propósito. Ningún dato real (C12).
## 2. Estilo
APA 7, un solo estilo. Citas en el texto autor-año; lista en `## Referencias` con DOI como URL.
## 3. Código
JavaScript ESM, sin dependencias, tests con `node:test` (`npm test`). Cálculo en `scripts/analisis.mjs`.
## 4. Cifras
Todo número de `## Resultados` sale de `resultados/tabla.md`, generado por `scripts/analisis.mjs` (C10, C14).
## 5. Checklist de validación
`npm test` en verde; `node scripts/investigacion/corpus.mjs validar` sin errores; `node scripts/investigacion/verificar-doi.mjs --documento paper.md` sin fallos.
