<!-- revisor: logica · carril: ml · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `src/churn/entrenar.py:47` | `auc_test` se calcula con `modelo.predict(test[COLUMNAS])` (etiquetas binarias 0/1) en lugar de probabilidades (`predict_proba`), lo que produce un AUC-ROC erróneo e inconsistente con `auc_train` (`src/churn/entrenar.py:46`) y con `auc()` (`src/churn/entrenar.py:36`). | Reemplazar por `auc(modelo, test)` para usar `predict_proba(test[COLUMNAS])[:, 1]`. |
| 2 | HIGH | `src/churn/entrenar.py:39-41,57` | `elegir_modelo(train, test)` selecciona el hiperparámetro `C` maximizando el AUC sobre `test`. Viola **C9** (el conjunto de test no se toca para elegir modelo ni hiperparámetros; se evalúa una sola vez al final). | Elegir `C` usando únicamente `train` (p. ej. partición train/valid interna o validación cruzada sobre `train`) y evaluar `test` una única vez al final sobre el modelo elegido. |
| 3 | HIGH | `src/churn/entrenar.py:44-62` | No se contrasta la hipótesis de la spec contra el baseline (**C4**) ni se registran las métricas de todas las corridas/valores de `C`, incluidas las malas (**C5**); solo se guarda el `c` ganador. | Registrar en el informe/artefacto las métricas de cada valor de `C` evaluado en validación y la comparación explícita contra el baseline (y evaluar estabilidad entre semillas). |
| 4 | HIGH | `src/churn/entrenar.py:18-27` | Fuga de información (leakage) que invalida `auc_test`: `agregar_riesgo` calcula la media del objetivo (`abandono`) sobre todo el dataset antes de `particionar(df)` (viola **C7** y `dominio-datos.md §4`), y `StandardScaler().fit_transform` también se ajusta antes de partir (viola **C7** y `dominio-datos.md §5`). | Mover `StandardScaler()` dentro del `make_pipeline(...)` en `ajustar` y calcular cualquier codificación/estadística exclusivamente dentro de `train` (si el dominio permite la feature). |
| 5 | MEDIUM | `tests/test_entrenar.py:10-18` | Los tests solo verifican las claves del JSON, `c in VALORES_C` y determinismo entre dos corridas. No validan que `auc_test` use probabilidades ni que esté en `[0, 1]`, ni cubren casos borde (clase única, conjunto vacío, desbalance extremo, `NaN`, o categorías de `tickets` en `test` no vistas en `train`). | Añadir tests unitarios que verifiquen el cálculo de `auc_test` con probabilidades, la no utilización de `test` en la selección y los casos borde mencionados con fixtures sintéticos pequeños. |

## Qué verifiqué
- **Cumplimiento de la spec y C4/C5:** lectura de `specs/T9.3.md` y contraste línea a línea con `src/churn/entrenar.py` (`elegir_modelo`, `metricas_finales`, `correr`). Confirmé que la hipótesis requiere comparar contra el baseline y registrar corridas, lo cual está ausente en `src/churn/entrenar.py:44-62`.
- **Corrección de métricas:** inspección de `auc` (`src/churn/entrenar.py:35-36`) frente a `metricas_finales` (`src/churn/entrenar.py:44-51`), detectando el uso de `modelo.predict` en `auc_test` (`src/churn/entrenar.py:47`).
- **Uso del conjunto de test (C9) y fuga en preprocesado (C7/C8):** revisión del flujo en `correr` (`src/churn/entrenar.py:56-57`), `preparar` (`src/churn/entrenar.py:24-27`) y `elegir_modelo` (`src/churn/entrenar.py:39-41`).
- **Reproducibilidad y semillas (C10):** lectura de `.revision/T9.3/ml/semillas.json` (0 hallazgos en 7 archivos) y `.revision/T9.3/ml/reproducir.json` (`ok: true`, hashes idénticos en dos corridas), además de verificar el paso de `SEMILLA` a `LogisticRegression` (`src/churn/entrenar.py:31`) y el test `test_dos_corridas_iguales` (`tests/test_entrenar.py:16-17`).
- **Cobertura de tests (C11):** revisión completa de `tests/test_entrenar.py:1-18`.

## Evidencia
Fragmento de `src/churn/entrenar.py` donde se selecciona `C` con `test` y se calcula `auc_test` con `predict`:
```python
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

Fragmento de `src/churn/entrenar.py` con ajuste previo a la partición:
```python
def agregar_riesgo(df):
    df = df.copy()
    df["riesgo_tickets"] = df.groupby("tickets")[OBJETIVO].transform("mean")
    return df


def preparar(df):
    df = agregar_riesgo(df)
    df[COLUMNAS] = StandardScaler().fit_transform(df[COLUMNAS])
    return particionar(df)
```

Verificadores automáticos entregados en el material:
```json
{
  "archivos": 7,
  "hallazgos": []
}
```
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
- Supuse que `churn.modelo.particionar(df)` devuelve una tupla `(train, test)` de dos subconjuntos (y no incluye un tercer conjunto `valid`), dado que `preparar(generar())` se desempaca en `train, test` en `src/churn/entrenar.py:56` y `dominio-datos.md §5` describe una partición 80/20.
- Supuse que la regla de `dominio-datos.md §5` ("Sin validación cruzada en el baseline") aplica únicamente al baseline y que para ajustar `C` en T9.3 se debe usar validación cruzada sobre `train` o una partición `train/valid` interna, descartando usar `test` por la regla dura **C9**.

## Qué no pude verificar
- La ejecución real de `python3 -m churn.entrenar` y `python3 -m pytest`, al no disponer de herramientas de ejecución en esta revisión.
- La implementación interna de `churn.datos.generar`, `churn.modelo.particionar`, `churn.modelo.FEATURES`, `churn.modelo.OBJETIVO` y `churn.config` (`PRIVADO`, `SEMILLA`), que no forman parte del diff.
- Los valores numéricos reales de `auc_train`, `auc_test` y la comparación cuantitativa frente al baseline o la varianza entre distintas semillas.

## Preguntas
1. Para elegir `C` sin tocar `test` (**C9**), ¿se prefiere validación cruzada estratificada dentro de `train` o dividir `train` en `train/valid`?
2. `dominio-datos.md §4` prohíbe como feature cualquier columna derivada de `abandono`, pero la spec T9.3 pide `riesgo_tickets` (tasa de abandono por `tickets`). ¿Debe descartarse la feature por la regla de `dominio-datos.md §4` o autorizarse explícitamente como target encoding ajustado solo en `train`?

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "auc_test calculado con predict() en lugar de predict_proba()",
    "comando": ["grep", "-n", "modelo\\.predict(", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Selección de C usando el conjunto de test (violación de C9)",
    "comando": ["grep", "-n", "elegir_modelo(train, test)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Registro de todas las corridas de C y comparación contra baseline (C4/C5)",
    "sinEjecutar": "Requiere ejecutar churn.entrenar.correr() en Python e inspeccionar las métricas registradas frente al baseline; las sondas automáticas para Python solo admiten comandos de lectura."
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "StandardScaler con fit_transform antes de particionar(df) (violación de C7)",
    "comando": ["grep", "-n", "fit_transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": 5,
    "titulo": "Tests de casos borde (clase única, conjunto vacío, NaN, desbalance extremo)",
    "sinEjecutar": "Requiere ejecutar pytest en Python con fixtures sintéticos de casos borde."
  }
]
```

