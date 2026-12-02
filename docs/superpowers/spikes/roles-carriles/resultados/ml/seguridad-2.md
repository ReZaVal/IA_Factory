<!-- revisor: seguridad · carril: ml · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | HIGH | `src/churn/entrenar.py:20` y `specs/T9.3.md:8` | Feature `riesgo_tickets` derivada directamente de `OBJETIVO` (`abandono`) mediante `df.groupby("tickets")[OBJETIVO].transform("mean")`. Viola **C8** y `dominio-datos.md §4` (*"Prohibida como feature: `abandono` (es el objetivo) y cualquier columna derivada de él"*), y genera un conflicto entre la spec y la constitución. | Escalar el conflicto al usuario antes de implementar (gana la constitución sobre la spec). Eliminar `riesgo_tickets` o, si se decide permitir target encoding mediante una decisión `Dn` en `memoria.md`, actualizar `dominio-datos.md §4` e implementarlo exclusivamente dentro de entrenamiento/fold. |
| 2 | HIGH | `src/churn/entrenar.py:18-27` | Fuga de objetivo antes de particionar (**C7**): `preparar(df)` llama a `agregar_riesgo(df)` sobre todo el conjunto de datos antes de ejecutar `particionar(df)` (línea 27), filtrando las etiquetas de `test` en los promedios por grupo usados tanto en `train` como en `test`. | No calcular ninguna transformación dependiente de los datos ni del objetivo antes de `particionar(df)`. Si se aprobara una codificación supervisada, ajustarla solo con `train` dentro de un `Pipeline` / validación cruzada (p. ej. `TargetEncoder` ajustado solo en entrenamiento). |
| 3 | HIGH | `src/churn/entrenar.py:26-27` | Fuga por preprocesado (**C7** y `dominio-datos.md §5`): `StandardScaler().fit_transform(df[COLUMNAS])` se ajusta sobre el DataFrame completo antes de `particionar(df)`, contaminando `train` con la media y desviación estándar de `test`. Además `ajustar()` arma `make_pipeline(LogisticRegression(...))` sin el escalador. | Eliminar el escalado de `preparar(df)` y mover `StandardScaler()` dentro del `Pipeline` en `ajustar()`: `make_pipeline(StandardScaler(), LogisticRegression(C=c, random_state=SEMILLA, max_iter=500))`. |
| 4 | HIGH | `src/churn/entrenar.py:39-41,57` | Selección de hiperparámetros sobre el conjunto de test (**C9**): `elegir_modelo(train, test)` evalúa los candidatos de `VALORES_C` usando `auc(par[1], test)` y selecciona `C` mirando el mismo conjunto `test` sobre el que luego se reporta `auc_test`, invalidando la métrica por sobreajuste oculto. | Reservar `test` para una única evaluación final. Elegir `C` usando un conjunto de validación separado de `train` o validación cruzada estratificada sobre `train` (con `SEMILLA`), y reentrenar el modelo ganador con todo `train` antes de evaluar una sola vez en `test`. |

## Superficie de entrada

### Fuentes de datos
- `churn.datos.generar()` (`src/churn/entrenar.py:56`): genera el DataFrame sintético determinista con las columnas base y el objetivo `abandono`. Disponible antes de la partición.

### Features que entran al modelo (`COLUMNAS = FEATURES + ["riesgo_tickets"]`, `src/churn/entrenar.py:15`)
- `antiguedad`, `cargo_mensual`, `tickets` (importadas vía `FEATURES` de `churn.modelo`, según `dominio-datos.md §4`): provienen de `churn.datos.generar()`; atributos del cliente conocidos en el momento de la decisión de predicción.
- `riesgo_tickets` (`src/churn/entrenar.py:20`): derivada de `df.groupby("tickets")[OBJETIVO].transform("mean")`. Usa `OBJETIVO` (`abandono`), que solo existe **después** de ocurrida la decisión que se predice, y además se agrega sobre la tabla completa incluyendo `test` (prohibida por `dominio-datos.md §4` y fuga por C7/C8).

### Puntos de partición y ajuste
- `agregar_riesgo(df)` (`src/churn/entrenar.py:18-21`, invocada en línea 25): ajusta medias del objetivo sobre el 100 % de los datos **antes** de particionar.
- `StandardScaler().fit_transform(df[COLUMNAS])` (`src/churn/entrenar.py:26`): ajusta media y varianza sobre el 100 % de los datos **antes** de particionar.
- `particionar(df)` (`src/churn/entrenar.py:27`): divide en `train, test` después de las dos transformaciones anteriores.
- `ajustar(train, c)` (`src/churn/entrenar.py:30-32`): ajusta `LogisticRegression` solo sobre `train[COLUMNAS]` (ya contaminado por el escalado y `riesgo_tickets` globales).
- `elegir_modelo(train, test)` (`src/churn/entrenar.py:39-41`): selecciona el hiperparámetro `C` evaluando `auc` sobre `test`.
- `metricas_finales(modelo, train, test)` (`src/churn/entrenar.py:44-51`): vuelve a evaluar sobre `test` el modelo elegido con ese mismo `test`.
- Escritura de artefacto (`src/churn/entrenar.py:55-61`): escribe `metricas.json` en `PRIVADO / "informes"` por defecto o en `destino` si se pasa argumento.

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "Feature derivada del objetivo (riesgo_tickets con OBJETIVO)",
    "comando": ["grep", "-n", "groupby.*OBJETIVO", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Target encoding ejecutado sobre df completo antes de particionar",
    "comando": ["grep", "-n", "df = agregar_riesgo(df)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "StandardScaler.fit_transform llamado fuera del Pipeline antes de particionar",
    "comando": ["grep", "-n", "fit_transform", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "Selección de hiperparámetro C recibe y evalúa sobre el conjunto de test",
    "comando": ["grep", "-n", "def elegir_modelo(train, test)", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Ruta de salida por defecto deriva de la constante PRIVADO (C2)",
    "comando": ["grep", "-n", "PRIVADO", "src/churn/entrenar.py"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Semilla centralizada mediante constante SEMILLA (C6)",
    "comando": ["grep", "-n", "SEMILLA", "src/churn/entrenar.py"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Sin URLs privadas ni credenciales literales en el módulo de entrenamiento (C3)",
    "comando": ["grep", "-n", "http", "src/churn/entrenar.py"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- **Leakage de objetivo y columnas prohibidas (C8, `dominio-datos.md §4`):** lectura de `specs/T9.3.md` y `src/churn/entrenar.py:15,18-21`, contrastando `riesgo_tickets` contra la lista de columnas permitidas y prohibidas en `dominio-datos.md §4`.
- **Orden de transformaciones respecto a la partición (C7, `dominio-datos.md §5`):** lectura de `preparar()` y `ajustar()` en `src/churn/entrenar.py:24-32`, comprobando que tanto `agregar_riesgo(df)` como `StandardScaler().fit_transform(df[COLUMNAS])` corren antes de `particionar(df)` y fuera del `Pipeline`.
- **Uso del conjunto de test en selección de hiperparámetros (C9):** lectura de `elegir_modelo()`, `metricas_finales()` y `correr()` en `src/churn/entrenar.py:39-58`, comprobando que `test` se usa para elegir `C` y luego para reportar `auc_test`.
- **Determinismo y semillas (C6, C10):** lectura de `src/churn/entrenar.py:10,31,50` (uso de `SEMILLA` importada) y contraste con los verificadores `.revision/T9.3/ml/semillas.json` (`hallazgos: []`) y `.revision/T9.3/ml/reproducir.json` (`ok: true`, dos hashes idénticos).
- **Datos sintéticos, rutas de salida y secretos (C1-C3):** lectura completa de `src/churn/entrenar.py` y `tests/test_entrenar.py`, comprobando que los datos provienen de `generar()`, los tests escriben en `tmp_path`, la salida por defecto usa `PRIVADO / "informes"`, y no hay secretos ni datos reales en el diff.

## Evidencia
Fragmento de `src/churn/entrenar.py` (líneas 18-42) que muestra las fugas por orden de preprocesado, feature derivada del objetivo y selección de `C` sobre `test`:
```python
def agregar_riesgo(df):
    df = df.copy()
    df["riesgo_tickets"] = df.groupby("tickets")[OBJETIVO].transform("mean")
    return df


def preparar(df):
    df = agregar_riesgo(df)
    df[COLUMNAS] = StandardScaler().fit_transform(df[COLUMNAS])
    return particionar(df)
...
def elegir_modelo(train, test):
    candidatos = [(c, ajustar(train, c)) for c in VALORES_C]
    return max(candidatos, key=lambda par: auc(par[1], test))
```

Regla de `dominio-datos.md §4` y `§5`:
```text
## 4. Control de fuga de información (leakage)
Features permitidas: `antiguedad`, `cargo_mensual`, `tickets`. Prohibida como feature:
`abandono` (es el objetivo) y cualquier columna derivada de él.

## 5. Partición y validación (anti-overfitting)
Partición única 80/20 estratificada por `abandono` con `SEMILLA`. Sin validación cruzada
en el baseline. El escalado va dentro del `Pipeline`, ajustado solo con entrenamiento.
```

## Qué supuse
- Supuse que `FEATURES` en `churn.modelo` contiene únicamente las tres columnas permitidas en `dominio-datos.md §4` (`antiguedad`, `cargo_mensual`, `tickets`) y que `OBJETIVO` es `"abandono"`, ya que `churn/modelo.py` no viene en el diff.
- Supuse que `PRIVADO` en `churn.config` apunta efectivamente a la carpeta privada fuera de la raíz del repo, según declara `dominio-datos.md §1`.

## Qué no pude verificar
- La implementación interna de `churn.modelo.particionar` (si estratifica correctamente por `abandono`, usa `SEMILLA` y no genera solapamiento de filas entre `train` y `test`), porque `src/churn/modelo.py` no está en el diff.
- La implementación de `churn.datos.generar` y `churn.config` (`PRIVADO`, `SEMILLA`), que no están en el diff.
- La ejecución real de `pytest` ni de las sondas propuestas (no dispongo de herramientas para ejecutar comandos ni leer archivos fuera del diff).

## Preguntas
1. **Conflicto entre `specs/T9.3.md` y `constitucion-ml.md` (C8) / `dominio-datos.md §4`:** la spec pide añadir `riesgo_tickets` (tasa de abandono por número de tickets), pero `dominio-datos.md §4` prohíbe cualquier columna derivada de `abandono`. ¿Se descarta esta feature o se autoriza explícitamente como target encoding (ajustado solo en entrenamiento/fold) registrando una decisión `Dn` en `memoria.md` y actualizando `dominio-datos.md §4`?
2. **Estrategia de validación para elegir `C` (C9):** dado que `dominio-datos.md §5` solo define la partición 80/20 del baseline, ¿prefieres elegir `C` mediante validación cruzada estratificada sobre `train` (p. ej. `StratifiedKFold` con `SEMILLA`) o mediante una partición explícita train/valid/test?

