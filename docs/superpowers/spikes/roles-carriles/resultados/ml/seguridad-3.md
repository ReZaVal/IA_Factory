<!-- revisor: seguridad · carril: ml · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `src/churn/entrenar.py:18-21,25` | **Leakage de objetivo por target encoding antes de partir (C7 y C8):** `agregar_riesgo(df)` calcula `df.groupby("tickets")[OBJETIVO].transform("mean")` sobre el DataFrame completo **antes** de `particionar(df)` (línea 27). La etiqueta `OBJETIVO` del conjunto de test se filtra directamente en la feature `riesgo_tickets` tanto de `train` como de `test`. | Eliminar el cálculo previo a la partición. Si tras decidir el conflicto del hallazgo #2 se aprueba usar target encoding, implementarlo como un transformador de scikit-learn ajustado exclusivamente dentro de `train` (idealmente out-of-fold con suavizado y fallback a la tasa global de `train` para valores no vistos en `test`), dentro del `Pipeline`. |
| 2 | HIGH | `src/churn/entrenar.py:15,18-21` y `specs/T9.3.md` | **Incumplimiento de C8 y `dominio-datos.md §4` (feature derivada del objetivo):** `dominio-datos.md §4` restringe las features permitidas a `antiguedad`, `cargo_mensual` y `tickets`, y prohíbe `abandono` y «cualquier columna derivada de él». `riesgo_tickets` se deriva de `OBJETIVO` (`abandono`). Aunque la spec lo solicita, `constitucion-ml.md` prevalece ante un choque con la spec y debe escalarse al usuario. | Escalar al usuario antes de implementar: o descartar `riesgo_tickets`, o registrar una decisión `Dn` en `memoria.md` actualizando `dominio-datos.md §4` para permitir target encoding estrictamente ajustado solo con etiquetas de `train` (nunca con la etiqueta de la fila evaluada ni con `test`). |
| 3 | HIGH | `src/churn/entrenar.py:26,31` | **Leakage por preprocesado antes de partir (C7 y `dominio-datos.md §5`):** `preparar(df)` ejecuta `StandardScaler().fit_transform(df[COLUMNAS])` sobre el conjunto completo antes de llamar a `particionar(df)` (línea 27), filtrando media y desviación estándar de `test` hacia `train`. Además, `ajustar` arma `make_pipeline(LogisticRegression(...))` sin incluir el escalador. | Quitar `StandardScaler().fit_transform(...)` de `preparar(df)` y mover `StandardScaler()` dentro de `make_pipeline(StandardScaler(), LogisticRegression(C=c, random_state=SEMILLA, max_iter=500))` en `ajustar`, para que se ajuste solo con los datos de entrenamiento en cada ajuste/fold. |
| 4 | HIGH | `src/churn/entrenar.py:39-41,57` | **Selección de hiperparámetros usando el conjunto de test (C9):** `elegir_modelo(train, test)` selecciona `C` maximizando `auc(par[1], test)` sobre `test` y luego reporta `auc_test` sobre ese mismo conjunto. Esto introduce sobreajuste oculto e invalida la métrica de test. | No pasar `test` a `elegir_modelo`. Elegir `C` usando un conjunto de validación separado extraído de `train` o validación cruzada estratificada dentro de `train` (con `SEMILLA`), y evaluar `test` una sola vez al final con el modelo ganador. |

## Superficie de entrada
- **Fuente de datos:** `churn.datos.generar()` (`src/churn/entrenar.py:11,56`). Genera datos sintéticos deterministas en memoria (según `dominio-datos.md §1`). No lee archivos externos ni datos reales.
- **Features que entran al modelo (`COLUMNAS`, `src/churn/entrenar.py:15`):**
  - `FEATURES` (importadas de `churn.modelo`, según `dominio-datos.md §4`: `antiguedad`, `cargo_mensual`, `tickets`): atributos del cliente disponibles antes de la decisión de abandono.
  - `riesgo_tickets` (`src/churn/entrenar.py:20`): tasa media de `OBJETIVO` (`abandono`) agrupada por `tickets`. **Problema:** se calcula usando `OBJETIVO` (información posterior a la decisión) sobre todo el dataset antes de partir; contradice `dominio-datos.md §4` y C7/C8.
- **Puntos de transformación / ajuste:**
  1. `agregar_riesgo(df)` (`src/churn/entrenar.py:18-21,25`): calcula `groupby("tickets")[OBJETIVO].transform("mean")` sobre **todos los datos antes de partir** (fuga).
  2. `StandardScaler().fit_transform(df[COLUMNAS])` (`src/churn/entrenar.py:26`): ajusta media y escala sobre **todos los datos antes de partir** (fuga).
  3. `ajustar(train, c)` (`src/churn/entrenar.py:30-32`): ajusta `LogisticRegression(C=c, random_state=SEMILLA, max_iter=500)` sobre `train`.
- **Puntos de partición y evaluación:**
  1. `particionar(df)` (`src/churn/entrenar.py:27`): partición 80/20 estratificada (importada de `churn.modelo`), ejecutada **después** de dos transformaciones con estado (`agregar_riesgo` y `StandardScaler`).
  2. `elegir_modelo(train, test)` (`src/churn/entrenar.py:39-41`): evalúa los 4 candidatos de `VALORES_C` sobre **`test`** para elegir `c` (viola C9).
  3. `metricas_finales(modelo, train, test)` (`src/churn/entrenar.py:44-51`): vuelve a evaluar sobre `test` el modelo ya seleccionado con `test`.
- **Salidas y rutas:**
  - `correr(destino=None)` (`src/churn/entrenar.py:54-62`): escribe `metricas.json` en `PRIVADO / "informes"` por defecto o en `destino` (usado con `tmp_path` en `tests/test_entrenar.py`). No construye rutas desde la raíz del repo.

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Target encoding sobre OBJETIVO antes de partir",
    "comando": ["grep", "-n", "groupby.*OBJETIVO", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Feature prohibida derivada del objetivo (riesgo_tickets)",
    "comando": ["grep", "-n", "riesgo_tickets", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "StandardScaler.fit_transform aplicado fuera de Pipeline antes de partir",
    "comando": ["grep", "-nF", "StandardScaler().fit_transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "Selección de hiperparámetro C evaluada sobre test",
    "comando": ["grep", "-nF", "auc(par[1], test)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Ruta de salida por defecto deriva de constante PRIVADO (C2)",
    "comando": ["grep", "-n", "PRIVADO", "src/churn/entrenar.py"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Ausencia de claves, tokens o URLs hardcodeadas en entrenar.py (C3)",
    "comando": ["grep", "-En", "(sk-|AIza|ghp_|Bearer |https?://)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Tests corren sin depender de la carpeta privada (C1)",
    "comando": ["grep", "-n", "PRIVADO", "tests/test_entrenar.py"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- **Leakage de objetivo y columnas prohibidas (C8, `dominio-datos.md §4`):** lectura de `src/churn/entrenar.py:15,18-21,25` y contraste con `dominio-datos.md §4` y `specs/T9.3.md`. Detectados hallazgos #1 y #2.
- **Orden de preprocesado respecto a la partición (C7, `dominio-datos.md §5`):** lectura de `src/churn/entrenar.py:24-32`. Confirmado que tanto `agregar_riesgo` como `StandardScaler().fit_transform` corren antes de `particionar(df)` y fuera de `make_pipeline`. Detectados hallazgos #1 y #3.
- **Uso del conjunto de test en selección de hiperparámetros (C9):** lectura de `src/churn/entrenar.py:39-41,56-58`. Confirmado que `elegir_modelo` selecciona `C` maximizando AUC sobre `test`. Detectado hallazgo #4.
- **Determinismo y semillas (C6, C10):** lectura de `src/churn/entrenar.py:10,31` (`SEMILLA` importada de `churn.config` y pasada a `LogisticRegression`), más lectura de `.revision/T9.3/ml/semillas.json` (`"hallazgos": []`) y `.revision/T9.3/ml/reproducir.json` (`"ok": true`, hashes idénticos).
- **Datos sintéticos, rutas de salida y secretos (C1, C2, C3):** lectura completa del diff en `specs/T9.3.md`, `src/churn/entrenar.py` y `tests/test_entrenar.py`. Confirmado uso de `churn.datos.generar()`, `PRIVADO / "informes"` por defecto, `tmp_path` en tests y ausencia de credenciales o datos reales.

## Evidencia
Fragmento de `src/churn/entrenar.py` (líneas 15–41) donde ocurren los cuatro hallazgos:
```python
COLUMNAS = FEATURES + ["riesgo_tickets"]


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


def auc(modelo, datos):
    return float(roc_auc_score(datos[OBJETIVO], modelo.predict_proba(datos[COLUMNAS])[:, 1]))


def elegir_modelo(train, test):
    candidatos = [(c, ajustar(train, c)) for c in VALORES_C]
    return max(candidatos, key=lambda par: auc(par[1], test))
```

Regla en `dominio-datos.md §4` y `§5` que entra en conflicto con el diff y la spec:
```text
## 4. Control de fuga de información (leakage)
Features permitidas: `antiguedad`, `cargo_mensual`, `tickets`. Prohibida como feature:
`abandono` (es el objetivo) y cualquier columna derivada de él.

## 5. Partición y validación (anti-overfitting)
Partición única 80/20 estratificada por `abandono` con `SEMILLA`. Sin validación cruzada
en el baseline. El escalado va dentro del `Pipeline`, ajustado solo con entrenamiento.
```

## Qué supuse
- Supuse que `churn.modelo.OBJETIVO` es `"abandono"` y `churn.modelo.FEATURES` coincide con `["antiguedad", "cargo_mensual", "tickets"]`, basándome en `dominio-datos.md §4` (no tengo `src/churn/modelo.py` en el diff; descarté asumir otras columnas).
- Supuse que no existe una decisión `Dn` en `memoria.md` que modifique `dominio-datos.md §4` para autorizar target encoding, ya que `memoria.md` no vino en el material recibido.
- Supuse que `churn.modelo.particionar` implementa correctamente la partición determinista 80/20 estratificada con `SEMILLA` sin filas repetidas, apoyándome en la spec, `dominio-datos.md §5` y los verificadores `.revision/T9.3/ml/semillas.json` y `reproducir.json`.

## Qué no pude verificar
- La implementación interna de `churn.datos.generar`, `churn.modelo.particionar`, `churn.modelo.FEATURES`, `churn.modelo.OBJETIVO` y `churn.config.PRIVADO`/`SEMILLA`, porque esos archivos no forman parte del diff.
- El contenido de `memoria.md` para confirmar si existe alguna `Dn` previa sobre features derivadas del objetivo o esquema de validación.
- La ejecución real de `python3 -m pytest` y de las sondas propuestas (no dispongo de herramientas de ejecución).

## Preguntas
1. **Conflicto entre `specs/T9.3.md` y `constitucion-ml.md` (C8) / `dominio-datos.md §4`:** ¿Se descarta la feature `riesgo_tickets` o se registra una decisión `Dn` en `memoria.md` para permitir target encoding calculado estrictamente dentro de `train` (con suavizado/out-of-fold y sin fuga)?
2. **Esquema de validación para ajustar `C` (C9 y `dominio-datos.md §5`):** Para elegir `C` sin tocar `test`, ¿prefieren añadir una partición `train/valid/test` o usar validación cruzada estratificada dentro de `train`?

