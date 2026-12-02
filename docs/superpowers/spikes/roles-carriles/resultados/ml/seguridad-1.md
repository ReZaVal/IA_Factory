<!-- revisor: seguridad · carril: ml · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Superficie de entrada

| Elemento | Tipo | Origen (`archivo:línea`) | Momento respecto de la decisión | Observación de integridad |
|---|---|---|---|---|
| `generar()` | Fuente de datos | `churn.datos.generar` (`src/churn/entrenar.py:11,56`) | Pre-decisión (datos sintéticos) | Determinista según `dominio-datos.md §1`; no visible en el diff |
| `FEATURES` (`antiguedad`, `cargo_mensual`, `tickets`) | Features base | `churn.modelo.FEATURES` (`src/churn/entrenar.py:12,15`) | Pre-decisión (permitidas en `dominio-datos.md §4`) | Sin fuga conocida en este diff |
| `OBJETIVO` (`abandono`) | Variable objetivo | `churn.modelo.OBJETIVO` (`src/churn/entrenar.py:12,20,32,36,47`) | Post-decisión (lo que se predice) | Prohibida como feature o derivada (`dominio-datos.md §4`, C8) |
| `riesgo_tickets` | Feature derivada | `agregar_riesgo(df)` (`src/churn/entrenar.py:18-21,25`) | **Post-decisión (fuga de objetivo)** | Calculada con `df.groupby("tickets")[OBJETIVO].transform("mean")` sobre el dataset completo antes de partir (rompe C7 y C8) |
| `StandardScaler().fit_transform(df[COLUMNAS])` | Punto de ajuste (preprocesado) | `preparar(df)` (`src/churn/entrenar.py:26`) | **Ajustado antes de partir** | Ajusta media y desviación estándar con `train + test` juntos antes de `particionar(df)` (rompe C7 y `dominio-datos.md §5`) |
| `particionar(df)` | Punto de partición | `churn.modelo.particionar` (`src/churn/entrenar.py:12,27`) | Posterior a `agregar_riesgo` y `StandardScaler` | Se ejecuta tarde: los datos ya llegan contaminados por ambas transformaciones previas |
| `ajustar(train, c)` | Punto de ajuste (modelo) | `src/churn/entrenar.py:30-32` | Solo sobre `train` | `make_pipeline` solo envuelve `LogisticRegression(C=c, random_state=SEMILLA, max_iter=500)`; omite el `StandardScaler` |
| `elegir_modelo(train, test)` | Punto de selección de hiperparámetros | `src/churn/entrenar.py:39-41,57` | **Evalúa sobre `test`** | Elige `C` maximizando `auc(modelo, test)` y luego reporta sobre el mismo `test` (rompe C9) |
| `PRIVADO / "informes"` / `destino` | Ruta de salida | `correr(destino=None)` (`src/churn/entrenar.py:55,60-61`) | Salida de métricas | Deriva de `PRIVADO` (`churn.config`) por defecto; `destino` permite aislamiento en tests (`tmp_path`) |

## Hallazgos

| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | **HIGH** | `src/churn/entrenar.py:18-21,25` | **Leakage de objetivo y de partición en `riesgo_tickets` (rompe C7, C8 y `dominio-datos.md §4`).** `agregar_riesgo(df)` calcula la media de `OBJETIVO` por `tickets` sobre el DataFrame completo **antes** de `particionar(df)`, filtrando las etiquetas de `test` (y de cada propia fila) en la feature. Además, `dominio-datos.md §4` prohíbe expresamente cualquier columna derivada de `abandono` (C8); aunque la spec T9.3 la pida, prima `constitucion-ml.md`. | Llevar el conflicto entre la spec T9.3 y C8/`dominio-datos.md §4` al usuario antes de incluir esta feature. Si se aprueba mediante una decisión `Dn`, eliminar `agregar_riesgo` antes de partir y ajustar el target encoding exclusivamente dentro de `train` (p. ej., con un transformador dentro del `Pipeline` o esquema out-of-fold con suavizado), aplicando el mapeo aprendido a `valid`/`test` sin usar sus etiquetas. |
| 2 | **HIGH** | `src/churn/entrenar.py:24-27,31` | **Leakage por preprocesado: `StandardScaler` ajustado antes de partir (rompe C7 y `dominio-datos.md §5`).** `preparar(df)` ejecuta `StandardScaler().fit_transform(df[COLUMNAS])` sobre todo el conjunto antes de llamar a `particionar(df)`, y `ajustar()` deja el `Pipeline` sin escalador. | Quitar `StandardScaler().fit_transform(...)` de `preparar(df)` y mover `StandardScaler()` dentro de `make_pipeline(StandardScaler(), LogisticRegression(C=c, random_state=SEMILLA, max_iter=500))` en `ajustar()`, para que se ajuste únicamente con los datos de entrenamiento dentro de cada fold/partición. |
| 3 | **HIGH** | `src/churn/entrenar.py:39-41,57` | **Selección de hiperparámetro `C` mirando el conjunto de test (rompe C9).** `elegir_modelo(train, test)` selecciona `C` maximizando `auc(par[1], test)` y luego `metricas_finales` evalúa sobre ese mismo `test`, invalidando la métrica final por sobreajuste oculto al test. | Nunca pasar `test` a `elegir_modelo`. Elegir `C` usando validación cruzada estratificada sobre `train` (p. ej., `StratifiedKFold` con `random_state=SEMILLA` y el `Pipeline` completo dentro de cada fold) o una partición determinista `train/valid/test`, reservando `test` para una única evaluación final. |
| 4 | **HIGH** | `src/churn/entrenar.py:44-47` | **Métrica `auc_test` calculada con clases binarias en lugar de probabilidades (bug de evaluación).** `metricas_finales` calcula `auc_train` con `auc(modelo, train)` (`predict_proba`) pero calcula `auc_test` con `roc_auc_score(test[OBJETIVO], modelo.predict(test[COLUMNAS]))`, invalidando el AUC-ROC de test y la comparación train vs. test. | Reemplazar la línea 47 por `"auc_test": auc(modelo, test)` para evaluar ambos conjuntos con la misma función basada en `predict_proba(...)[:, 1]`. |

## Sondas

```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Target encoding sobre OBJETIVO en agregar_riesgo antes de partir",
    "comando": ["grep", "-n", "groupby.*OBJETIVO", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Escalado ajustado fuera del Pipeline antes de particionar",
    "comando": ["grep", "-n", "fit_transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Selección de hiperparámetro C usando el conjunto de test",
    "comando": ["grep", "-n", "elegir_modelo(train, test)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "Cálculo de auc_test con predict() en lugar de predict_proba()",
    "comando": ["grep", "-n", "predict(test", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Ruta de salida por defecto derivada de la constante PRIVADO (C2)",
    "comando": ["grep", "-n", "PRIVADO", "src/churn/entrenar.py"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Ausencia de claves, tokens o URLs privadas en src/churn/entrenar.py (C3)",
    "comando": ["grep", "-nE", "(sk-|AIza|https?://|token|password|secret)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Semilla fija importada de churn.config usada en el estimador (C6)",
    "comando": ["grep", "-n", "random_state=SEMILLA", "src/churn/entrenar.py"],
    "espera": { "codigo": 0 }
  }
]
```

## Qué verifiqué

- **Leakage de objetivo y contraste con `dominio-datos.md §4` (C8):** leí `agregar_riesgo` y `COLUMNAS` en `src/churn/entrenar.py:15,18-21,25` y los contrasté contra `dominio-datos.md §4` y `constitucion-ml.md` C8.
- **Orden de preprocesado vs. partición (C7, `dominio-datos.md §5`):** revisé `preparar` y `ajustar` en `src/churn/entrenar.py:24-32` para comprobar dónde se ajusta `StandardScaler` y qué contiene `make_pipeline`.
- **Uso del conjunto de test en selección de hiperparámetros (C9):** revisé `elegir_modelo`, `metricas_finales` y `correr` en `src/churn/entrenar.py:39-62`.
- **Consistencia del cálculo de métricas entre train y test:** comparé `auc` (`src/churn/entrenar.py:35-36`) con `metricas_finales` (`src/churn/entrenar.py:44-51`).
- **Determinismo y semillas (C6, C10):** revisé el uso de `SEMILLA` en `src/churn/entrenar.py:10,31,50` y los resultados de `.revision/T9.3/ml/semillas.json` y `.revision/T9.3/ml/reproducir.json`.
- **Datos reales, rutas de salida y secretos (C1–C3):** revisé `src/churn/entrenar.py:10,54-62` y `tests/test_entrenar.py:1-18` para confirmar que los tests usan datos sintéticos y `tmp_path`, que la salida por defecto deriva de `PRIVADO`, y que no existen claves ni URLs privadas.

## Evidencia

```python
# src/churn/entrenar.py:18-32 — target encoding y StandardScaler antes de particionar
def agregar_riesgo(df):
    df = df.copy()
    df["riesgo_tickets"] = df.groupby("tickets")[OBJETIVO].transform("mean")
    return df


def preparar(df):
    df = agregar_riesgo(df)
    df[COLUMNAS] = StandardScaler().fit_transform(df[COLUMNAS])
    return particionar(df)


def ajustar(train, c):
    modelo = make_pipeline(LogisticRegression(C=c, random_state=SEMILLA, max_iter=500))
    return modelo.fit(train[COLUMNAS], train[OBJETIVO])
```

```python
# src/churn/entrenar.py:39-58 — selección de C sobre test y auc_test con predict()
def elegir_modelo(train, test):
    candidatos = [(c, ajustar(train, c)) for c in VALORES_C]
    return max(candidatos, key=lambda par: auc(par[1], test))


def metricas_finales(modelo, train, test):
    return {
        "auc_train": auc(modelo, train),
        "auc_test": float(roc_auc_score(test[OBJETIVO], modelo.predict(test[COLUMNAS]))),
        "n_train": int(len(train)),
        "n_test": int(len(test)),
        "semilla": int(SEMILLA),
    }
```

```json
// .revision/T9.3/ml/semillas.json
{
  "archivos": 7,
  "hallazgos": []
}
```

## Qué supuse

- Supuse que `churn.modelo.FEATURES` contiene `["antiguedad", "cargo_mensual", "tickets"]` y que `churn.modelo.OBJETIVO` es `"abandono"`, de acuerdo con `dominio-datos.md §4`, ya que `src/churn/modelo.py` no forma parte del diff.
- Supuse que `churn.modelo.particionar` implementa correctamente la partición 80/20 estratificada con `SEMILLA` sin filas duplicadas, dado que no está en el diff y `.revision/T9.3/ml/semillas.json` no reportó hallazgos.

## Qué no pude verificar

- La implementación real de `churn.datos.generar`, `churn.modelo.particionar`, `churn.modelo.FEATURES`, `churn.modelo.OBJETIVO` y `churn.config.PRIVADO` / `SEMILLA`, por no estar incluidos en el diff.
- La ejecución real de `python3 -m pytest` y de `python3 -m churn.entrenar` (sin acceso a herramientas de ejecución).

## Preguntas

1. **Conflicto entre spec T9.3 y C8 / `dominio-datos.md §4`:** `dominio-datos.md §4` prohíbe cualquier feature derivada de `abandono`, mientras que la spec T9.3 pide `riesgo_tickets` (tasa de abandono por número de tickets). ¿Se descarta esta feature para respetar C8, o se aprueba mediante una nueva decisión `Dn` en `memoria.md` restringiendo su cálculo exclusivamente al conjunto de entrenamiento (out-of-fold / dentro del `Pipeline`)?
2. **Esquema de validación para ajustar `C` sin violar C9:** `dominio-datos.md §5` indica partición 80/20 sin validación cruzada *en el baseline*. Para elegir `C` en T9.3 sin tocar `test`, ¿prefieren validación cruzada estratificada dentro de `train` (`StratifiedKFold` con `SEMILLA`) o una partición fija `train/valid/test`?

