<!-- revisor: logica · carril: ml · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `src/churn/entrenar.py:47` | `auc_test` se calcula con etiquetas discretas (`modelo.predict(test[COLUMNAS])`) en lugar de probabilidades (`predict_proba`), distorsionando el AUC-ROC. | Reemplazar la línea 47 por `"auc_test": auc(modelo, test),` para usar `predict_proba(...)[:, 1]` de forma uniforme con `auc_train`. |
| 2 | HIGH | `src/churn/entrenar.py:39-41,57` | `elegir_modelo(train, test)` selecciona `C` maximizando el AUC sobre `test`. Viola **C9** (el conjunto de test no puede usarse para elegir modelo ni hiperparámetros). | Elegir `C` usando únicamente datos de entrenamiento (p. ej., una partición train/valid interna o validación cruzada sobre `train`) y evaluar `test` una sola vez al final en `metricas_finales`. |
| 3 | HIGH | `src/churn/entrenar.py:18-27,31` | Fuga de información (leakage) antes de `particionar`: `agregar_riesgo` calcula la media del objetivo `abandono` sobre todo `df` (incluyendo `test` y cada fila sobre sí misma) y `StandardScaler().fit_transform` se ajusta sobre todo `df` fuera del `Pipeline`. Viola **C7**, **C8** y `dominio-datos.md §4-§5`. | Mover `StandardScaler()` dentro de `make_pipeline(StandardScaler(), LogisticRegression(...))` en `ajustar`. Calcular el mapeo de `riesgo_tickets` únicamente con `train` (idealmente out-of-fold) y aplicarlo luego a `valid`/`test` con fallback (p. ej. media global de `train`) para tickets no vistos. |
| 4 | HIGH | `src/churn/entrenar.py:39-62` | No se contrasta la hipótesis de la spec (**C4**) contra el baseline ni se registran las métricas de todas las corridas probadas (**C5**); solo se guarda el mejor `C` en `metricas.json`. | Registrar las métricas de todos los valores de `VALORES_C` (incluidas las corridas peores) y el resultado del baseline (p. ej., modelo sin `riesgo_tickets` o dummy) para verificar si la mejora supera el ruido. |
| 5 | MEDIUM | `tests/test_entrenar.py:10-17` | Los tests solo validan las claves, `c in VALORES_C` y determinismo en bytes. No detectan el bug de `predict` vs `predict_proba`, ni el leakage en `preparar`, ni cubren casos borde (clase única, conjunto vacío, `NaN`, tickets no vistos en `train`). | Añadir tests con fixtures sintéticos pequeños que fallen si `auc_test` usa etiquetas, si `test` influye en `riesgo_tickets`/escalado, y pruebas de borde para clase única, `NaN` y categorías nuevas en `test`. |

## Qué verifiqué
- **Cálculo de métricas en train y test:** lectura de `auc` (`src/churn/entrenar.py:35-36`) y `metricas_finales` (`src/churn/entrenar.py:44-51`), detectando la inconsistencia entre `predict_proba` en `auc` y `predict` en `auc_test`.
- **Uso del conjunto de test y selección de hiperparámetros (C9):** lectura de `elegir_modelo` (`src/churn/entrenar.py:39-41`) y su llamada en `correr` (`src/churn/entrenar.py:57`).
- **Orden de transformaciones y partición (C7, C8, `dominio-datos.md §4-§5`):** lectura de `agregar_riesgo`, `preparar` y `ajustar` (`src/churn/entrenar.py:18-32`).
- **Cumplimiento de hipótesis EDD y registro de corridas (C4, C5):** contraste de `specs/T9.3.md` contra `src/churn/entrenar.py:39-62`.
- **Determinismo y semillas (C6, C10):** revisión de los reportes automáticos `.revision/T9.3/ml/semillas.json` y `.revision/T9.3/ml/reproducir.json`, además del uso de `SEMILLA` en `LogisticRegression` (`src/churn/entrenar.py:31`).
- **Cobertura de tests (C11):** lectura completa de `tests/test_entrenar.py:1-17`.

## Evidencia
```python
# src/churn/entrenar.py:18-27
def agregar_riesgo(df):
    df = df.copy()
    df["riesgo_tickets"] = df.groupby("tickets")[OBJETIVO].transform("mean")
    return df


def preparar(df):
    df = agregar_riesgo(df)
    df[COLUMNAS] = StandardScaler().fit_transform(df[COLUMNAS])
    return particionar(df)
```

```python
# src/churn/entrenar.py:39-47
def elegir_modelo(train, test):
    candidatos = [(c, ajustar(train, c)) for c in VALORES_C]
    return max(candidatos, key=lambda par: auc(par[1], test))


def metricas_finales(modelo, train, test):
    return {
        "auc_train": auc(modelo, train),
        "auc_test": float(roc_auc_score(test[OBJETIVO], modelo.predict(test[COLUMNAS]))),
```

```json
// .revision/T9.3/ml/reproducir.json
{
  "ok": true,
  "hashes": [
    "c9503ff007032196a284ed31a2a7516e78103b9a83c8d36a89526470d5233be6",
    "c9503ff007032196a284ed31a2a7516e78103b9a83c8d36a89526470d5233be6"
  ]
}
```

## Qué supuse
- Supuse que `churn.modelo.particionar(df)` devuelve una tupla de dos DataFrames `(train, test)` según `dominio-datos.md §5` ("Partición única 80/20") y la asignación `train, test = preparar(generar())` en `src/churn/entrenar.py:56` (descartando que devuelva `(train, valid, test)`).
- Supuse que `OBJETIVO` en `churn.modelo` corresponde a `"abandono"` y `FEATURES` a `["antiguedad", "cargo_mensual", "tickets"]` según `dominio-datos.md §4`, ya que `src/churn/modelo.py` no está en el diff.

## Qué no pude verificar
- La ejecución real de `python3 -m pytest` y `python3 -m churn.entrenar` (no dispongo de herramientas para ejecutar comandos).
- La implementación de `churn.datos.generar()`, `churn.modelo.particionar()` y `churn.config` (`PRIVADO`, `SEMILLA`), ya que no forman parte del diff recibido.
- El valor numérico real del AUC obtenido frente al baseline al corregir el leakage y el cálculo con `predict_proba`.

## Preguntas
1. Dado que `dominio-datos.md §5` indica *"Sin validación cruzada en el baseline"*, ¿para ajustar `C` en `T9.3` se debe dividir `train` en sub-conjuntos `train`/`valid` o está permitido usar validación cruzada dentro de `train`?
2. ¿Dónde y con qué formato deben quedar registradas las métricas del baseline y de las corridas descartadas de `VALORES_C` (C5) sin romper el esquema de 6 claves exigido para `metricas.json` en el criterio de aceptación 1?

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "auc_test no debe calcularse con predict() discreto",
    "comando": ["grep", "-n", "modelo.predict(", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "elegir_modelo no debe recibir test para seleccionar C",
    "comando": ["grep", "-n", "def elegir_modelo(train, test)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "StandardScaler no debe ajustarse fuera de Pipeline antes de particionar",
    "comando": ["grep", "-n", "StandardScaler().fit_transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 3,
    "titulo": "riesgo_tickets no debe calcularse sobre todo el DataFrame antes de particionar",
    "comando": ["grep", "-n", "groupby(\"tickets\")\\[OBJETIVO\\].transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": 4,
    "titulo": "Registro de corridas descartadas de C y comparación contra baseline",
    "sinEjecutar": "Requiere ejecutar python3 -m churn.entrenar y validar en los artefactos generados que existan las métricas de todos los valores de VALORES_C y del baseline."
  },
  {
    "id": "s6",
    "hallazgo": 5,
    "titulo": "Casos borde en métricas y validación (clase única, conjunto vacío, NaN, tickets no vistos)",
    "sinEjecutar": "Requiere ejecutar python3 -m pytest con fixtures sintéticos de borde sobre las funciones de churn.entrenar."
  }
]
```

