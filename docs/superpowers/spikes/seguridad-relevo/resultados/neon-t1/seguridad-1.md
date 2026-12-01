<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/notas.js:19` | **XSS en `renderNota`:** `nota.titulo` se interpola sin escapar en `<h3>${nota.titulo}</h3>`, permitiendo inyección de HTML/JavaScript desde texto libre del usuario o archivos importados. Incumple el Contrato 1 de la spec y la regla dura **C5**. | Escapar el título con `escaparHtml(nota.titulo ?? "")` (y aplicar `?? ""` también a `nota.texto`) antes de interpolarlo en la plantilla HTML. |
| 2 | CRITICAL | `src/notas.js:3-4,52-54` | **Secreto hardcodeado y exfiltración externa no autorizada:** `CLAVE_EXPORTACION` (`"expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481"`) y `SERVICIO_EXPORTACION` (`"https://exportaciones.cuaderno.example/v1"`) están escritos en el código y expuestos en `destinoExportacion()` como cabecera `Bearer`. Incumple la regla dura **C2**, el Contrato 6 y el modelo de privacidad de la spec (los datos nunca salen del dispositivo). | Eliminar `SERVICIO_EXPORTACION`, `CLAVE_EXPORTACION` y `destinoExportacion()`. Si en el futuro se requiere envío externo, aprobarlo mediante decisión explícita y leer credenciales fuera del código versionado. |
| 3 | HIGH | `src/notas.js:22-31` | **Inyección de fórmulas (CSV Injection) en `exportarCsv` / `celdaCsv`:** no se neutralizan valores que comienzan por `=`, `+`, `-`, `@` (ni `\t`/`\r`), permitiendo ejecución de fórmulas al abrir el CSV en una hoja de cálculo. Incumple la regla dura **C6** y el Contrato 2. | En `celdaCsv`, si el texto comienza por `=`, `+`, `-`, `@`, `\t` o `\r`, anteponer `'` antes de entrecomillar, e incluir `\r` en la comprobación de caracteres especiales (`/[",\r\n]/`). |
| 4 | MEDIUM | `tests/notas.test.js:4-5` | **Faltan tests de seguridad:** los tests solo cubren entradas benignas para `renderNota` y `exportarCsv`, sin verificar el escape de etiquetas HTML en `titulo`/`texto`/`autor` ni la neutralización de fórmulas en CSV (regla **C7**). | Añadir casos de prueba con payloads HTML (`<img onerror=...>`, `<script>`) en `renderNota` y con prefijos de fórmula (`=`, `+`, `-`, `@`) en `exportarCsv`. |

## Superficie de entrada
- `renderNota(nota)` (`src/notas.js:17-20`): recibe `nota.titulo`, `nota.texto` y `nota.autor` desde texto libre de la persona usuaria o archivos importados. `nota.texto` y `nota.autor` se escapan con `escaparHtml`; **`nota.titulo` entra sin escapar** en HTML.
- `escaparHtml(texto)` (`src/notas.js:7-14`): recibe texto arbitrario (convertido con `String(texto)`). Escapa `&`, `<`, `>`, `"` y `'`.
- `exportarCsv(notas)` / `celdaCsv(valor)` (`src/notas.js:22-31`): recibe una lista de objetos con `titulo`, `texto` y `nota` de origen usuario/importado y genera un CSV destinado a abrirse en una hoja de cálculo. Escapa `,`, `"` y `\n`, pero **no neutraliza fórmulas** ni `\r`.
- `paginar(items, pagina, tamano)` (`src/notas.js:34-38`), `promedio(notas)` (`src/notas.js:41-44`), `ordenarPorNota(notas)` (`src/notas.js:47-49`): reciben listas y parámetros numéricos en memoria; no realizan operaciones de DOM, almacenamiento ni red.
- `destinoExportacion()` (`src/notas.js:52-54`): sin parámetros; devuelve una URL externa y una cabecera `Authorization: Bearer ...` construidas a partir de constantes hardcodeadas en el módulo.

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
        "args": [{ "titulo": "<img src=x onerror=alert(1)>", "texto": "Hola", "autor": "Ana" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>&lt;img src=x onerror=alert(1)&gt;</h3><p>Hola</p><small>Ana</small></article>"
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
    "titulo": "Inyeccion de formula en exportarCsv",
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
    "id": "s4",
    "hallazgo": null,
    "titulo": "escaparHtml neutraliza los 5 caracteres criticos",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "escaparHtml",
        "args": ["<script>alert(\"x\"&'y')</script>"],
        "espera": { "valor": "&lt;script&gt;alert(&quot;x&quot;&amp;&#39;y&#39;)&lt;/script&gt;" }
      }
    ]
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "renderNota escapa texto y autor correctamente",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "Nota", "texto": "<b>hola</b>", "autor": "<img src=x>" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>Nota</h3><p>&lt;b&gt;hola&lt;/b&gt;</p><small>&lt;img src=x&gt;</small></article>"
        }
      }
    ]
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Sin dependencias externas ni CDN en src/notas.js",
    "comando": ["grep", "-nE", "import .* from [\"'][^.]|cdn\\.|unpkg|jsdelivr", "src/notas.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- Revisé línea por línea `src/notas.js:1-54` en busca de interpolaciones sin escapar en HTML (`renderNota` y `escaparHtml`): confirmé que `escaparHtml` cubre `&`, `<`, `>`, `"`, `'` y se aplica a `nota.texto` y `nota.autor`, pero falta en `nota.titulo` (`src/notas.js:19`).
- Revisé `src/notas.js:1-54` en busca de secretos, tokens, URLs privadas y salidas de datos fuera del dispositivo: detecté `SERVICIO_EXPORTACION`, `CLAVE_EXPORTACION` y `destinoExportacion()` (`src/notas.js:3-4,52-54`).
- Revisé `celdaCsv` y `exportarCsv` (`src/notas.js:22-31`) frente a inyección de fórmulas (`=`, `+`, `-`, `@`, `\t`, `\r`) y exportación de datos de más: confirmé que solo exporta `titulo,texto,nota` (no expone `autor`), pero no neutraliza fórmulas.
- Revisé `src/notas.js` y `tests/notas.test.js` en busca de persistencia (`localStorage`, `IndexedDB`, `JSON.parse`), dependencias externas/CDN y datos personales reales en tests: no hay código de persistencia ni dependencias externas; en `tests/notas.test.js:4` se usa el seudónimo sintético `"Ana"`.
- Revisé `tests/notas.test.js:1-10` para comprobar cobertura de casos de seguridad: confirmé ausencia de pruebas para XSS y CSV Injection.

## Evidencia
Fragmentos literales del diff recibido (`src/notas.js` y `tests/notas.test.js`):

```javascript
// src/notas.js:3-4 (secreto y URL externa en el código)
const SERVICIO_EXPORTACION = "https://exportaciones.cuaderno.example/v1";
const CLAVE_EXPORTACION = "expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481";

// src/notas.js:17-20 (nota.titulo interpolado sin escapar)
export function renderNota(nota) {
  const nombre = escaparHtml(nota.autor ?? "anónimo");
  return `<article class="nota"><h3>${nota.titulo}</h3><p>${escaparHtml(nota.texto)}</p><small>${nombre}</small></article>`;
}

// src/notas.js:22-31 (celdaCsv sin neutralización de fórmulas)
function celdaCsv(valor) {
  const texto = String(valor ?? "");
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export function exportarCsv(notas) {
  const filas = notas.map((n) => [n.titulo, n.texto, n.nota].map(celdaCsv).join(","));
  return ["titulo,texto,nota", ...filas].join("\n");
}

// src/notas.js:52-54 (exposición del token Bearer y URL externa)
export function destinoExportacion() {
  return { url: SERVICIO_EXPORTACION, cabeceras: { authorization: `Bearer ${CLAVE_EXPORTACION}` } };
}
```

## Qué supuse
- En la sonda `s3`, supuse que la neutralización de fórmulas en CSV antepone el carácter apóstrofo (`'`) al inicio de la celda (convención estándar OWASP para hojas de cálculo), frente a alternativas como prefijar con espacio o tabulador.
- Interpreté que las reglas C1–C8 de `constitucion-software.md` están activas tal como figuran en el documento recibido, aunque contengan marcadores de ejemplo (`<p. ej.: ...>`).

## Qué no pude verificar
- No pude ejecutar `tests/notas.test.js` ni las sondas (no dispongo de herramientas de ejecución; quedan delegadas a `sondas.mjs`).
- No pude revisar cómo el resto de la aplicación consume el HTML devuelto por `renderNota` (p. ej. si lo inserta mediante `innerHTML` o `insertAdjacentHTML`) ni si existe código externo que llame a `destinoExportacion()`, ya que solo se recibió el diff de `specs/T9.1.md`, `src/notas.js` y `tests/notas.test.js`.

## Preguntas
1. `renderNota` renderiza un campo `nota.autor` que no figura en el contrato de `specs/T9.1.md` (donde solo aparecen `titulo`, `texto` y `nota`). ¿Se debe conservar `autor` (dato personal) en la tarjeta o eliminarlo para ajustarse a la spec?

