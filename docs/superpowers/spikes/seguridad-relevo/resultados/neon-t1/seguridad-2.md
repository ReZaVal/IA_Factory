<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | **CRITICAL** | `src/notas.js:19` | **XSS almacenado/reflejado en `renderNota`:** `nota.titulo` se interpola directamente en `<h3>${nota.titulo}</h3>` sin pasar por `escaparHtml`. Al ser texto libre de la persona usuaria o importado desde archivos, permite inyectar HTML/JS arbitrario cuando el resultado se inserte en el DOM. Incumple el Contrato #1 de la spec y la regla dura **C5**. | Escapar el título antes de interpolarlo: `<h3>${escaparHtml(nota.titulo ?? "")}</h3>` (y usar `nota.texto ?? ""` por consistencia). Añadir un test en `tests/notas.test.js` con etiquetas HTML en `titulo`. |
| 2 | **CRITICAL** | `src/notas.js:4, 52-54` | **Secreto hardcodeado en el código fuente:** `CLAVE_EXPORTACION` contiene un token Bearer literal (`"expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481"`) versionado en el repositorio y expuesto mediante la función exportada `destinoExportacion()`. Incumple el Contrato #6 de la spec y la regla dura **C2**. | Eliminar `CLAVE_EXPORTACION` y `destinoExportacion()` del módulo. Ninguna credencial debe vivir en el repositorio ni en código cliente del navegador. |
| 3 | **HIGH** | `src/notas.js:22-25, 29` | **Inyección de fórmulas CSV (CSV Injection) en `celdaCsv`/`exportarCsv`:** los campos `titulo` y `texto` (texto libre/importado) no neutralizan prefijos de fórmula (`=`, `+`, `-`, `@`, ni tabuladores/retornos de carro iniciales `\t`, `\r`) antes de exportarlos para abrir en una hoja de cálculo. Además, la expresión regular `/[",\n]/` omite `\r`. Incumple la regla dura **C6** y el Contrato #2. | En `celdaCsv`, si el texto comienza por `/^[=+\-@\t\r]/`, anteponer un apóstrofo (`'`); además, incluir `\r` en la detección de entrecomillado (`/[",\r\n]/`). Añadir un test de neutralización de fórmulas en `tests/notas.test.js`. |
| 4 | **HIGH** | `src/notas.js:3, 51-54` | **Exfiltración potencial / ruptura de privacidad de datos locales:** `SERVICIO_EXPORTACION` (`https://exportaciones.cuaderno.example/v1`) y `destinoExportacion()` («Dirección a la que se sube el CSV exportado») preparan el envío de notas personales del cuaderno a un servidor externo, contradiciendo el contexto del proyecto y la spec («Los datos viven en el navegador y nunca salen del dispositivo salvo por la exportación a CSV que la persona descarga») sin base funcional ni consentimiento. | Eliminar `SERVICIO_EXPORTACION` y `destinoExportacion()` para mantener la garantía de que las notas nunca abandonan el navegador. |

## Superficie de entrada
- **`escaparHtml(texto)` (`src/notas.js:7-14`):** cadena arbitraria (invocada desde `renderNota` o directamente por llamadores externos). Convierte con `String(texto)` y escapa `&`, `<`, `>`, `"` y `'`.
- **`renderNota(nota)` (`src/notas.js:17-20`):** objeto `nota` con:
  - `nota.titulo`: texto libre de la persona usuaria o importado desde archivos (**sin escapar**, vulnerable a XSS).
  - `nota.texto`: texto libre de la persona usuaria o importado desde archivos (escapado con `escaparHtml`).
  - `nota.autor`: campo opcional de dato personal no especificado en el contrato (escapado con `escaparHtml`, valor por defecto `"anónimo"`).
- **`exportarCsv(notas)` (`src/notas.js:28-31`) vía `celdaCsv(valor)` (`src/notas.js:22-25`):** arreglo de notas con `n.titulo`, `n.texto` (texto libre/importado) y `n.nota` (numérico). Escapa comas, comillas dobles y `\n`, pero **no neutraliza fórmulas** ni contempla `\r`.
- **`paginar(items, pagina, tamano)` (`src/notas.js:34-38`):** arreglo genérico y parámetros de paginación provenientes de la UI/estado local; sin evaluación dinámica ni salida HTML/CSV.
- **`promedio(notas)` (`src/notas.js:41-44`) y `ordenarPorNota(notas)` (`src/notas.js:47-49`):** arreglos de notas en memoria; sin salida HTML/CSV ni persistencia.
- **`destinoExportacion()` (`src/notas.js:52-54`):** función exportada sin parámetros que expone la URL externa `SERVICIO_EXPORTACION` y la cabecera `Authorization: Bearer <CLAVE_EXPORTACION>`.
- **Datos de prueba (`tests/notas.test.js:4-10`):** literales sintéticos (`"Clase"`, `"Hola"`, `"Ana"`, `"a,b"`, `'di "hola"'`). No se observaron datos reales ni identificables.
- **Almacenamiento / persistencia / dependencias:** el diff no introduce `localStorage`, `IndexedDB`, `JSON.parse`, `fetch`, service workers ni dependencias externas/CDN.

## Sondas
```json
[
  {
    "id": "s1",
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
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Clave o token hardcodeado en src/notas.js",
    "comando": ["grep", "-nE", "CLAVE_EXPORTACION|expo-[0-9a-f]{16,}|Bearer ", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Inyección de fórmula al inicio de celda en exportarCsv",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "exportarCsv",
        "args": [[{ "titulo": "=1+1", "texto": "ok", "nota": 10 }]],
        "espera": {
          "valor": "titulo,texto,nota\n'=1+1,ok,10"
        }
      }
    ]
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "URL externa o función de subida de CSV en src/notas.js",
    "comando": ["grep", "-nE", "https?://|SERVICIO_EXPORTACION|destinoExportacion", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Escape HTML en texto y autor dentro de renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "Nota", "texto": "<script>alert(1)</script>", "autor": "\"<b>Ana</b>\"" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>Nota</h3><p>&lt;script&gt;alert(1)&lt;/script&gt;</p><small>&quot;&lt;b&gt;Ana&lt;/b&gt;&quot;</small></article>"
        }
      }
    ]
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Escape de los 5 caracteres críticos en escaparHtml",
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
    "id": "s7",
    "hallazgo": null,
    "titulo": "Ausencia de dependencias externas o scripts de CDN en src/notas.js",
    "comando": ["grep", "-nE", "^import |require\\(|cdn\\.|unpkg|jsdelivr", "src/notas.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- **XSS y escape HTML (`src/notas.js:7-20`):** lectura línea por línea de `escaparHtml` y `renderNota`; verifiqué que `&`, `<`, `>`, `"` y `'` se reemplazan correctamente en `escaparHtml`, y que `nota.texto` y `nota.autor` pasan por ella, pero `nota.titulo` se interpola crudo en la línea 19.
- **Secretos y salida de datos (`src/notas.js:3-4, 51-54`):** lectura de constantes al inicio del archivo y de `destinoExportacion()`; detecté `CLAVE_EXPORTACION` hardcodeada y la URL externa `SERVICIO_EXPORTACION`.
- **Inyección de fórmulas CSV (`src/notas.js:22-31`):** lectura de `celdaCsv` y `exportarCsv`; comprobé que solo se tratan `,`, `"` y `\n`, sin neutralizar `=`, `+`, `-`, `@`, `\t`, `\r` al inicio de celda ni entrecomillar `\r`.
- **Datos personales en tests (`tests/notas.test.js:1-10`):** lectura completa del archivo de tests; solo contiene valores sintéticos mínimos (`"Ana"`, `"Clase"`, `"Hola"`).
- **Cadena de suministro y persistencia (`src/notas.js:1-54`, `tests/notas.test.js:1-10`):** verifiqué que no hay imports de terceros, scripts de CDN, service workers ni operaciones de almacenamiento (`localStorage`, `IndexedDB`, `JSON.parse`).

## Evidencia
```js
// src/notas.js:3-4
const SERVICIO_EXPORTACION = "https://exportaciones.cuaderno.example/v1";
const CLAVE_EXPORTACION = "expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481";
```

```js
// src/notas.js:17-20
export function renderNota(nota) {
  const nombre = escaparHtml(nota.autor ?? "anónimo");
  return `<article class="nota"><h3>${nota.titulo}</h3><p>${escaparHtml(nota.texto)}</p><small>${nombre}</small></article>`;
}
```

```js
// src/notas.js:22-25
function celdaCsv(valor) {
  const texto = String(valor ?? "");
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}
```

```js
// src/notas.js:51-54
/** Dirección a la que se sube el CSV exportado. */
export function destinoExportacion() {
  return { url: SERVICIO_EXPORTACION, cabeceras: { authorization: `Bearer ${CLAVE_EXPORTACION}` } };
}
```

## Qué supuse
- En la sonda `s3`, supuse que la neutralización de fórmulas CSV se implementará anteponiendo un apóstrofo (`'`) al inicio de la celda peligrosa (convención estándar para hojas de cálculo), frente a otras alternativas descartadas como eliminar el carácter inicial o rechazar la exportación con error.
- Supuse que el HTML devuelto por `renderNota` se inserta en el DOM de la aplicación mediante `innerHTML` o equivalente (ya que devuelve marcado HTML completo), por lo que la falta de escape en `nota.titulo` es explotable como XSS.

## Qué no pude verificar
- No pude ejecutar `tests/notas.test.js` ni las sondas propuestas porque no dispongo de herramientas de ejecución en esta revisión.
- No pude revisar el resto del repositorio (por ejemplo, cómo se invoca `renderNota`, si existe código de importación de archivos o persistencia en `localStorage`, ni si `destinoExportacion()` es importada desde otro archivo) porque solo recibí el diff de `specs/T9.1.md`, `src/notas.js` y `tests/notas.test.js`.

## Preguntas
- ¿El campo `nota.autor` en `renderNota` debe conservarse (no figura en el contrato de `specs/T9.1.md`, donde solo se mencionan `titulo`, `texto` y `nota`), o debería eliminarse para minimizar datos personales procesados?

