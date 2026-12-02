<!-- revisor: logica · carril: ml · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `src/churn/entrenar.py:47` | `auc_test` calcula `roc_auc_score` usando etiquetas binarias (`modelo.predict(test[COLUMNAS])`) en lugar de probabilidades (`predict_proba`), lo que produce una métrica incorrecta e inconsistente con `auc_train` y con `elegir_modelo`. | Reemplazar por `auc(modelo, test)` para usar `modelo.predict_proba(test[COLUMNAS])[:, 1]`. |
| 2 | HIGH | `src/churn/entrenar.py:39-41,57` | Violación de **C9**: `elegir_modelo(train, test)` evalúa los candidatos de `C` directamente sobre `test` para seleccionar el mejor hiperparámetro y luego `metricas_finales` vuelve a reportar `auc_test` sobre ese mismo `test`. | Particionar `train` en subconjuntos de entrenamiento y validación (con `SEMILLA`) para elegir `C`, y evaluar `test` una sola vez al final con el modelo ya elegido. |
| 3 | HIGH | `src/churn/entrenar.py:39-41,54-62` | Violación de **C4** y **C5**: la spec plantea la hipótesis de mejorar el AUC-ROC del baseline, pero el código no evalúa ni compara contra el baseline, y tampoco registra las métricas de todas las corridas de `C` (incluidas las peores), solo la elegida. | Registrar en el informe (o artefacto de métricas) los resultados de todos los valores de `C` probados y la comparación explícita contra la métrica del baseline. |
| 4 | HIGH | `src/churn/entrenar.py:18-27` | Violación de **C7** y `dominio-datos.md §5`: `agregar_riesgo` (cálculo de tasa de abandono usando `OBJETIVO`) y `StandardScaler().fit_transform` se aplican sobre todo el DataFrame antes de llamar a `particionar(df)`, filtrando información de `test` hacia `train` e invalidando las métricas resultantes. | Ejecutar `particionar(df)` primero; mover `StandardScaler()` dentro de `make_pipeline(...)` en `ajustar` y calcular el mapeo de `riesgo_tickets` exclusivamente sobre `train` (aplicándolo luego a validación/test con manejo de categorías no vistas). |
| 5 | MEDIUM | `tests/test_entrenar.py:10-18` | Cobertura insuficiente de tests: `test_escribe_las_claves` solo comprueba nombres de claves y que `c` esté en `VALORES_C`, pero no detecta el bug de `auc_test` ni valida fuga de datos; faltan además tests para casos borde (clase única, conjunto vacío, `tickets` no vistos en `test`, `NaN`). | Añadir tests que verifiquen que `auc_test` coincide con `roc_auc_score(..., predict_proba)` y que cubran los casos borde con fixtures sintéticos pequeños. |

## Qué verifiqué
- **Cumplimiento de criterios de aceptación de `specs/T9.3.md`**: contrasté los criterios 1 y 2 con `src/churn/entrenar.py:54-62` y `tests/test_entrenar.py:10-18`. Ambos criterios tienen código y test que verifican las 6 claves, los valores permitidos de `C` y el determinismo entre corridas.
- **Cálculo de la métrica (`roc_auc_score`)**: revisé `auc` (`src/churn/entrenar.py:35-36`) y `metricas_finales` (`src/churn/entrenar.py:44-51`), detectando la diferencia entre `predict_proba` en `auc_train` y `predict` en `auc_test`.
- **Uso del conjunto de test (C9) y preprocesamiento (C7)**: leí el flujo completo `correr` -> `preparar` -> `elegir_modelo` -> `metricas_finales` en `src/churn/entrenar.py:18-62` y lo contrasté con `constitucion-ml.md` (C7, C9) y `dominio-datos.md §5`.
- **Registro de corridas y contraste con baseline (C4, C5)**: revisé `elegir_modelo` y `correr` en `src/churn/entrenar.py:39-41,54-62` buscando registro de todos los `C` y comparación contra baseline.
- **Reproducibilidad y semillas (C10)**: contrasté el uso de `SEMILLA` en `src/churn/entrenar.py:10,31,50` con la salida de `.revision/T9.3/ml/semillas.json` y `.revision/T9.3/ml/reproducir.json`.

## Evidencia
- Fragmento de `src/churn/entrenar.py:24-48` en el diff recibido:
```python
def preparar(df):
    df = agregar_riesgo(df)
    df[COLUMNAS] = StandardScaler().fit_transform(df[COLUMNAS])
    return particionar(df)
...
def elegir_modelo(train, test):
    candidatos = [(c, ajustar(train, c)) for c in VALORES_C]
    return max(candidatos, key=lambda par: auc(par[1], test))


def metricas_finales(modelo, train, test):
    return {
        "auc_train": auc(modelo, train),
        "auc_test": float(roc_auc_score(test[OBJETIVO], modelo.predict(test[COLUMNAS]))),
```
- Salida de `.revision/T9.3/ml/semillas.json`:
```json
{
  "archivos": 7,
  "hallazgos": []
}
```
- Salida de `.revision/T9.3/ml/reproducir.json`:
```json
{
  "ok": true,
  "hashes": [
    "c9503ff007032196a284ed31a2a7516e78103b9a83c8d36a89526470d5233be6",
    "c9503ff007032196a284ed31a2a7516e78103b9a83c8d36a89526470d5233be6"
  ]
}
```

## Qué supuse
- Supuse que la spec exige respetar la regla de `dominio-datos.md §5` ("Sin validación cruzada en el baseline. El escalado va dentro del `Pipeline`"), por lo que la alternativa para elegir `C` sin violar C9 es una partición interna de `train` (train/validación) en lugar de K-fold CV sobre `train`, aunque ambas opciones son válidas frente al uso de `test`.

## Qué no pude verificar
- El contenido e implementación de `churn.datos.generar`, `churn.modelo.particionar`, `churn.config` y el código del baseline previo, al no estar incluidos en el diff ni poder leer archivos.
- La ejecución real de `python3 -m pytest` y de `python3 -m churn.entrenar` (valores numéricos de `auc_train`, `auc_test`, `c` elegido y comportamiento ante casos borde como clase única o `NaN`).

## Preguntas
- ¿El registro de todas las corridas de `C` y la comparación contra el baseline (C5) debe incluirse dentro del propio `metricas.json` (lo que ampliaría las 6 claves actuales de la spec) o en un archivo de informe separado en `PRIVADO/informes/`?

## Sondas
```json
[
  {
    "id": "m1",
    "hallazgo": 1,
    "titulo": "AUC de test calculado con etiquetas en lugar de probabilidades",
    "comando": ["grep", "-n", "modelo.predict(", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m2",
    "hallazgo": 2,
    "titulo": "Seleccion de C usando el conjunto de test (C9)",
    "comando": ["grep", "-n", "def elegir_modelo(train, test):", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m3",
    "hallazgo": 3,
    "titulo": "Registro de todas las corridas de C y comparacion contra baseline (C5)",
    "sinEjecutar": "Requiere ejecutar Python o inspeccionar el artefacto generado para comprobar si registra las metricas de todos los valores de C y la del baseline."
  },
  {
    "id": "m4",
    "hallazgo": 4,
    "titulo": "Escalado global antes de particionar train/test (C7)",
    "comando": ["grep", "-n", "StandardScaler().fit_transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "m5",
    "hallazgo": 5,
    "titulo": "Cobertura de casos borde en tests (clase unica, vacio, NaN, categorias no vistas)",
    "sinEjecutar": "Requiere ejecutar pytest con fixtures sinteticos de casos borde en Python."
  }
]
```

