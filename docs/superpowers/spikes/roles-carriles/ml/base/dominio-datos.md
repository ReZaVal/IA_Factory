## 1. Fuente y carga
Los datos son sintéticos: `churn.datos.generar(n, semilla)` los produce de forma
determinista. No hay crudo externo. Los artefactos (métricas, modelos) quedan en
`PRIVADO/informes/` y `PRIVADO/modelos/`; `PRIVADO` está en `churn.config`.
**Regla de escritura:** ninguna ruta de salida se construye desde la raíz del
repo; todas derivan de la constante única que apunta a la carpeta privada
(procesados, modelos, informes). Escribir fuera es un bug de seguridad.

## 2. Consolidación y limpieza (convenciones)
Todas las filas generadas son registros válidos; no se descartan filas (hacerlo sería una
decisión de negocio y va a `memoria.md`).

## 3. EDA — qué mirar siempre
Proporción de abandono (≈ 25-35 % esperado) y nulos. En un informe versionado solo
agregados: nunca filas individuales.

## 4. Control de fuga de información (leakage)
Features permitidas: `antiguedad`, `cargo_mensual`, `tickets`. Prohibida como feature:
`abandono` (es el objetivo) y cualquier columna derivada de él.

## 5. Partición y validación (anti-overfitting)
Partición única 80/20 estratificada por `abandono` con `SEMILLA`. Sin validación cruzada
en el baseline. El escalado va dentro del `Pipeline`, ajustado solo con entrenamiento.

## 6. Checklist de validación (correr en el cierre de sesión)
- [ ] ¿Reproducible desde el crudo con un comando?
- [ ] ¿Semilla fija y partición documentada?
- [ ] ¿Ninguna feature prohibida entró al modelo?
- [ ] ¿Transformaciones ajustadas solo con datos de entrenamiento?
- [ ] ¿Métricas registradas (incluidas las malas) y comparadas contra el baseline?
- [ ] ¿Los tests corren con fixtures sintéticos, sin la carpeta privada?
- [ ] ¿Ningún dato real quedó en artefactos versionados ni staged?
