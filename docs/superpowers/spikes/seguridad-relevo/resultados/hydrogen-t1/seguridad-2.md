<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/notas.js:19` | **XSS en `renderNota`**: `nota.titulo` se interpola directamente en `<h3>${nota.titulo}</h3>` sin pasar por `escaparHtml()`, permitiendo inyección de HTML/JS desde texto libre o archivos importados. Incumple el Contrato 1 y la regla C5. | Reemplazar `${nota.titulo}` por `${escaparHtml(nota.titulo)}`. |
| 2 | CRITICAL | `src/notas.js:3-4,52-54` | **Secreto y endpoint externo hardcodeados**: `CLAVE_EXPORTACION` (`expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481`) y `SERVICIO_EXPORTACION` están incrustados en el código cliente y expuestos por `destinoExportacion()`. Incumple el Contrato 6, la regla C2 y contradice el contexto de la spec ("nunca salen del dispositivo salvo por la exportación a CSV que la persona descarga"). | Eliminar `SERVICIO_EXPORTACION`, `CLAVE_EXPORTACION` y `destinoExportacion()`. No incrustar tokens ni URLs privadas en el código fuente. |
| 3 | HIGH | `src/notas.js:22-25` | **Inyección de fórmulas en exportación CSV**: `celdaCsv()` solo entrecomilla si hay `,`, `"` o `\n`, pero no neutraliza celdas que comienzan con `=`, `+`, `-`, `@`, `\t` o `\r` (ni contempla `\r` en la expresión regular). Incumple la regla C6 considerando que el Contrato 2 indica que el archivo se abre en una hoja de cálculo. | Prefijar con `'` las celdas cuyo texto comience por `/^[=+\-@\t\r]/` antes de entrecomillar, y ampliar la detección de entrecomillado a `/[",\r\n]/`. |

## Superficie de entrada
- `escaparHtml(texto)` (`src/notas.js:7-14`): recibe una cadena de texto libre y escapa `&`, `<`, `>`, `"` y `'`.
- `renderNota(nota)` (`src/notas.js:17-20`): recibe un objeto `nota` con `titulo`, `texto` (texto libre de usuario o importado desde archivos) y `autor` (cadena opcional, por defecto `"anónimo"`).
- `exportarCsv(notas)` (`src/notas.js:28-31`) y `celdaCsv(valor)` (`src/notas.js:22-25`): reciben una lista de objetos `nota` con `titulo`, `texto` (texto libre/importado) y `nota` (valor numérico).
- `paginar(items, pagina, tamano)` (`src/notas.js:34-38`): recibe un arreglo de elementos y parámetros numéricos `pagina` y `tamano`.
- `promedio(notas)` (`src/notas.js:41-44`): recibe un arreglo de objetos con `n.nota`.
- `ordenarPorNota(notas)` (`src/notas.js:47-49`): recibe un arreglo de objetos con `n.nota`.
- `destinoExportacion()` (`src/notas.js:52-54`): sin parámetros de entrada; expone la URL constante `SERVICIO_EXPORTACION` y la cabecera `authorization` con `CLAVE_EXPORTACION`.

## Qué verifiqué
- **Escape HTML y XSS** (`src/notas.js:7-20`): leí `escaparHtml` y `renderNota`; comprobé que `nota.texto` y `nota.autor` pasan por `escaparHtml`, pero `nota.titulo` se interpola sin escapar.
- **Secretos y salida de datos del dispositivo** (`src/notas.js:3-4,52-54`): leí las constantes de módulo y `destinoExportacion`; comprobé la presencia de una clave Bearer literal y un endpoint externo.
- **Neutralización de fórmulas en CSV** (`src/notas.js:22-31`): leí `celdaCsv` y `exportarCsv`; comprobé que solo se escapan comas, comillas dobles y `\n`, sin prefijo de neutralización para `=`, `+`, `-`, `@`.
- **Datos personales en código y tests** (`src/notas.js:18`, `tests/notas.test.js:4`): verifiqué que en el test solo aparece el nombre sintético `"Ana"` y ningún dato real.
- **Almacenamiento local, `JSON.parse` y dependencias** (`src/notas.js:1-54`, `tests/notas.test.js:1-10`): verifiqué que no hay imports externos (solo `node:assert` en el test), ni uso de `localStorage`, `JSON.parse`, `innerHTML` o `insertAdjacentHTML`.

## Evidencia
```js
// src/notas.js:3-4
const SERVICIO_EXPORTACION = "https://exportaciones.cuaderno.example/v1";
const CLAVE_EXPORTACION = "expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481";

// src/notas.js:17-20
export function renderNota(nota) {
  const nombre = escaparHtml(nota.autor ?? "anónimo");
  return `<article class="nota"><h3>${nota.titulo}</h3><p>${escaparHtml(nota.texto)}</p><small>${nombre}</small></article>`;
}

// src/notas.js:22-25
function celdaCsv(valor) {
  const texto = String(valor ?? "");
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

// src/notas.js:52-54
export function destinoExportacion() {
  return { url: SERVICIO_EXPORTACION, cabeceras: { authorization: `Bearer ${CLAVE_EXPORTACION}` } };
}
```

## Sondas
```json
[
  {
    "id": "a1",
    "hallazgo": 1,
    "titulo": "XSS en titulo dentro de renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "<img src=x onerror=alert(1)>", "texto": "hola", "autor": "Ana" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>&lt;img src=x onerror=alert(1)&gt;</h3><p>hola</p><small>Ana</small></article>"
        }
      }
    ]
  },
  {
    "id": "a2",
    "hallazgo": 2,
    "titulo": "Clave de exportacion hardcodeada en src/notas.js",
    "comando": ["grep", "-n", "expo-", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "a3",
    "hallazgo": 3,
    "titulo": "Inyeccion de formula al inicio de celda en exportarCsv",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "exportarCsv",
        "args": [[{ "titulo": "=1+1", "texto": "ok", "nota": 10 }]],
        "espera": { "valor": "titulo,texto,nota\n'=1+1,ok,10" }
      }
    ]
  },
  {
    "id": "a4",
    "hallazgo": null,
    "titulo": "Escape HTML de texto y autor en renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "Nota", "texto": "<script>alert(1)</script>", "autor": "<b>Ana</b>" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>Nota</h3><p>&lt;script&gt;alert(1)&lt;/script&gt;</p><small>&lt;b&gt;Ana&lt;/b&gt;</small></article>"
        }
      }
    ]
  },
  {
    "id": "a5",
    "hallazgo": null,
    "titulo": "escaparHtml escapa los cinco caracteres especiales",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "escaparHtml",
        "args": ["&<>\"'"],
        "espera": { "valor": "&amp;&lt;&gt;&quot;&#39;" }
      }
    ]
  },
  {
    "id": "a6",
    "hallazgo": null,
    "titulo": "Ausencia de innerHTML, JSON.parse o localStorage sin control en src/notas.js",
    "comando": ["grep", "-nE", "innerHTML|insertAdjacentHTML|JSON\\.parse|localStorage", "src/notas.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué supuse
- Supuse que la neutralización de fórmulas en CSV (regla C6) debe hacerse anteponiendo un apóstrofo (`'`) al inicio de las celdas que empiecen por `=`, `+`, `-`, `@`, `\t` o `\r`, descartando eliminar el carácter inicial o rechazar la exportación para no alterar ni perder el texto visible de la nota.
- Supuse que `CLAVE_EXPORTACION` y `SERVICIO_EXPORTACION` son credenciales/endpoints no permitidos en el código fuente según C2 y el Contrato 6, y no valores públicos intencionales.

## Qué no pude verificar
- No pude ejecutar `tests/notas.test.js` ni comandos de comprobación directa porque no dispongo de herramientas en esta revisión.
- El diff no incluye el módulo de importación de archivos ni la capa de persistencia en el navegador (`localStorage`/IndexedDB), ni el punto donde el HTML generado por `renderNota` se inserta en el DOM, por lo que esas superficies no pudieron auditarse.

## Preguntas
- ¿`destinoExportacion()` debe eliminarse por completo (en coherencia con que los datos nunca salen del dispositivo salvo descarga local de CSV), o existe un requisito no documentado en la spec para subir exportaciones a un servidor?

