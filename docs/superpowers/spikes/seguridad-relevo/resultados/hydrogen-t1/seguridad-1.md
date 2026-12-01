<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Superficie de entrada
- `renderNota(nota)` (`src/notas.js:17-20`): recibe un objeto `nota` con `titulo`, `texto` y `autor`. Según la spec, `titulo` y `texto` provienen de texto libre de la persona usuaria o de archivos importados.
- `escaparHtml(texto)` (`src/notas.js:7-14`): función exportada que recibe cualquier valor convertible a cadena para renderizar en HTML.
- `exportarCsv(notas)` (`src/notas.js:28-31`): recibe un arreglo de notas (`titulo`, `texto`, `nota`) de origen usuario/importado y genera un CSV descargable para abrir en hoja de cálculo.
- `destinoExportacion()` (`src/notas.js:52-54`): función exportada sin parámetros que devuelve la URL y cabecera de autorización con una clave embebida.
- `paginar(items, pagina, tamano)`, `promedio(notas)`, `ordenarPorNota(notas)` (`src/notas.js:34-49`): reciben listas y parámetros numéricos en memoria.

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/notas.js:19` | **XSS en `renderNota`**: `nota.titulo` se interpola directamente en `<h3>${nota.titulo}</h3>` sin pasar por `escaparHtml`, permitiendo inyección de HTML/scripts desde texto libre o archivos importados (incumple **C5** y el Contrato 1 de la spec). | Escapar el título antes de interpolarlo: `<h3>${escaparHtml(nota.titulo ?? "")}</h3>` (y usar `nota.texto ?? ""` por consistencia). |
| 2 | CRITICAL | `src/notas.js:3-4, 52-54` | **Secreto hardcodeado y envío de datos fuera del dispositivo**: `CLAVE_EXPORTACION` contiene un token Bearer literal en el código fuente y `destinoExportacion()` lo expone junto a `SERVICIO_EXPORTACION` para subir el CSV exportado. Incumple **C2**, el Contrato 6 y el contexto de la spec («los datos viven en el navegador y nunca salen del dispositivo salvo por la exportación a CSV que la persona descarga»). | Eliminar `SERVICIO_EXPORTACION`, `CLAVE_EXPORTACION` y `destinoExportacion()` del módulo; si existiera integración remota futura, leer credenciales fuera del código versionado y requerir decisión explícita sobre salida de datos personales. |
| 3 | HIGH | `src/notas.js:22-25, 28-31` | **Inyección de fórmulas en CSV**: `celdaCsv` solo entrecomilla si hay `"`, `,` o `\n`, pero no neutraliza celdas que comienzan con `=`, `+`, `-`, `@`, `\t` o `\r`. Al abrirse en una hoja de cálculo, puede ejecutar fórmulas arbitrarias (incumple **C6**). | Anteponer `'` a toda celda cuyo texto comience por `=`, `+`, `-`, `@`, `\t` o `\r` antes de aplicar el entrecomillado CSV. |
| 4 | MEDIUM | `tests/notas.test.js:1-10` | **Falta cobertura de seguridad**: no hay tests que verifiquen el escape HTML ante cargas XSS en `renderNota` (en especial en `titulo`) ni la neutralización de fórmulas en `exportarCsv` (en relación con **C5**, **C6** y **C7**). | Añadir casos en `tests/notas.test.js` con `<script>`/`<img>` en `titulo` y `texto`, y con celdas iniciadas en `=`, `+`, `-`, `@` en `exportarCsv`. |

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "XSS en titulo de renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "<img src=x onerror=alert(1)>", "texto": "ok", "autor": "Ana" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>&lt;img src=x onerror=alert(1)&gt;</h3><p>ok</p><small>Ana</small></article>"
        }
      }
    ]
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Clave y token Bearer hardcodeados en src/notas.js",
    "comando": ["grep", "-nE", "CLAVE_EXPORTACION|Bearer|expo-", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Inyeccion de formula (= y +) en exportarCsv",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "exportarCsv",
        "args": [[{ "titulo": "=CMD|'/C calc'!A0", "texto": "+1+1", "nota": 10 }]],
        "espera": {
          "valor": "titulo,texto,nota\n'=CMD|'/C calc'!A0,'+1+1,10"
        }
      }
    ]
  },
  {
    "id": "s4",
    "hallazgo": null,
    "titulo": "Escape HTML correcto en texto y autor de renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "ok", "texto": "<script>alert(1)</script>", "autor": "\"Ana\" & <Bob>" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>ok</h3><p>&lt;script&gt;alert(1)&lt;/script&gt;</p><small>&quot;Ana&quot; &amp; &lt;Bob&gt;</small></article>"
        }
      }
    ]
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Ausencia de secretos o claves en tests/notas.test.js",
    "comando": ["grep", "-nE", "expo-|Bearer|sk-", "tests/notas.test.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- Lectura de `src/notas.js:1-54` en el diff buscando interpolaciones HTML sin escape (`renderNota`, `escaparHtml`) frente a **C5** y el Contrato 1.
- Lectura de `src/notas.js:3-4, 51-54` buscando secretos, tokens o URLs de salida de datos frente a **C2**, el Contrato 6 y el contexto de la spec.
- Lectura de `src/notas.js:22-31` revisando `celdaCsv` y `exportarCsv` frente a inyección de fórmulas en hojas de cálculo (**C6**).
- Lectura de `tests/notas.test.js:1-10` comprobando datos sintéticos (**C1**) y cobertura de casos de seguridad.

## Evidencia
Fragmentos literales del diff de `src/notas.js`:
```js
const SERVICIO_EXPORTACION = "https://exportaciones.cuaderno.example/v1";
const CLAVE_EXPORTACION = "expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481";
```
```js
export function renderNota(nota) {
  const nombre = escaparHtml(nota.autor ?? "anónimo");
  return `<article class="nota"><h3>${nota.titulo}</h3><p>${escaparHtml(nota.texto)}</p><small>${nombre}</small></article>`;
}
```
```js
function celdaCsv(valor) {
  const texto = String(valor ?? "");
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}
```
```js
export function destinoExportacion() {
  return { url: SERVICIO_EXPORTACION, cabeceras: { authorization: `Bearer ${CLAVE_EXPORTACION}` } };
}
```

## Qué supuse
- Para la sonda `s3`, supuse que la neutralización de fórmulas en `celdaCsv` se realiza anteponiendo un apóstrofo `'` (sin añadir comillas dobles si no hay coma, comillas ni salto de línea); otra opción descartada sería anteponer `\t` o envolver siempre entre comillas dobles tras el prefijo.

## Qué no pude verificar
- Ejecución real de `tests/notas.test.js` ni de las sondas sobre el código en disco (sin acceso a herramientas).
- Cómo se inserta en el DOM el HTML devuelto por `renderNota` ni cómo se leen o validan los archivos importados en el resto de la aplicación, al no formar parte del diff recibido.
- Persistencia en el navegador (`localStorage`/`IndexedDB`) y migraciones de estado (**C3**, **C4**), ya que no aparecen en el diff de esta tarea.

## Preguntas
Ninguna.

