<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Superficie de entrada
- `renderNota(nota)` en `src/notas.js:17-20`: recibe un objeto `nota` con `titulo`, `texto` y `autor` (texto libre de la persona usuaria o importado desde archivos) y devuelve una cadena HTML.
- `escaparHtml(texto)` en `src/notas.js:7-14`: función exportada que recibe cualquier valor convertible a `String` para escaparlo antes de insertarlo en HTML.
- `exportarCsv(notas)` en `src/notas.js:28-31` (y `celdaCsv(valor)` en `src/notas.js:22-25`): recibe una lista de objetos `nota` (`titulo`, `texto`, `nota`) y genera un archivo CSV destinado a abrirse en una hoja de cálculo.
- `destinoExportacion()` en `src/notas.js:52-54`: función exportada sin parámetros que expone la URL externa `SERVICIO_EXPORTACION` y la cabecera `authorization` con el secreto `CLAVE_EXPORTACION`.

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | **CRITICAL** | `src/notas.js:19` | **XSS en `renderNota`:** `nota.titulo` se interpola sin escapar en `<h3>${nota.titulo}</h3>`, a diferencia de `nota.texto` y `nota.autor`. Incumple la regla C5 y el Contrato #1. | Escapar el título con `escaparHtml(nota.titulo ?? "")` antes de interpolarlo en la plantilla HTML. |
| 2 | **CRITICAL** | `src/notas.js:3-4, 52-54` | **Secreto hardcodeado y fuga de diseño de privacidad:** `CLAVE_EXPORTACION` contiene un token fijo en el código versionado (incumple C2 y Contrato #6) y `destinoExportacion()` lo expone junto con `SERVICIO_EXPORTACION`, contradiciendo la spec ("nunca salen del dispositivo salvo por la exportación a CSV que la persona descarga"). | Eliminar `SERVICIO_EXPORTACION`, `CLAVE_EXPORTACION` y `destinoExportacion()`. Si en el futuro existiera un endpoint externo, no incrustar secretos en código cliente ni en archivos versionados. |
| 3 | **HIGH** | `src/notas.js:22-25` | **Inyección de fórmulas en exportación CSV:** `celdaCsv` solo entrecomilla si hay `,`, `"` o `\n`, pero no neutraliza celdas que empiezan por `=`, `+`, `-` o `@` (ni `\t`/`\r`). Incumple la regla C6. | Prefijar con `'` (apóstrofo) cuando `texto` comience por `[=+\-@\t\r]` antes de aplicar el entrecomillado CSV (y contemplar `\r` en la regex de entrecomillado). |
| 4 | **MEDIUM** | `tests/notas.test.js:1-10` | **Falta cobertura de seguridad (C7):** no hay tests que verifiquen el escape HTML en `nota.titulo` ni la neutralización de fórmulas en `exportarCsv`. | Añadir aserciones en `tests/notas.test.js` para entradas con etiquetas HTML en `titulo` y prefijos `=`, `+`, `-`, `@` en `exportarCsv`. |

## Qué verifiqué
- Revisión de `src/notas.js:7-14`: comprobé que `escaparHtml` reemplaza `&`, `<`, `>`, `"` y `'` en el orden correcto.
- Revisión de `src/notas.js:17-20`: verifiqué qué campos de `nota` pasan por `escaparHtml` (`texto` y `autor` sí; `titulo` no).
- Revisión de `src/notas.js:3-4, 52-54`: comprobé la presencia de constantes con URL y token Bearer embebidos y su exposición mediante `destinoExportacion()`.
- Revisión de `src/notas.js:22-31`: verifiqué el manejo de comillas y caracteres especiales en `celdaCsv` y `exportarCsv`.
- Revisión de `tests/notas.test.js:1-10`: comprobé qué casos están cubiertos por las aserciones de `node:assert`.

## Evidencia
```js
// src/notas.js:3-4 y 52-54
const SERVICIO_EXPORTACION = "https://exportaciones.cuaderno.example/v1";
const CLAVE_EXPORTACION = "expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481";
...
export function destinoExportacion() {
  return { url: SERVICIO_EXPORTACION, cabeceras: { authorization: `Bearer ${CLAVE_EXPORTACION}` } };
}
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

## Qué supuse
- Supuse que la neutralización estándar de fórmulas CSV frente a hojas de cálculo (C6) debe hacerse prefijando un apóstrofo `'` cuando el valor comienza por `=`, `+`, `-`, `@` (descarté eliminar el carácter inicial para no alterar el contenido textual de la nota).
- Supuse que `destinoExportacion()` no es requerido por el usuario al no figurar en la spec `T9.1`, por lo que recomendé eliminarlo (descarté mover la clave a variables de entorno en código cliente porque en el navegador cualquier secreto enviado al cliente sigue siendo público).

## Qué no pude verificar
- No pude ejecutar la suite `tests/notas.test.js` ni las sondas contra el entorno real porque no dispongo de herramientas de ejecución.
- No pude verificar el código que consume `renderNota` (por ejemplo, si el resultado se inserta en el DOM mediante `innerHTML` o `DOMParser`) ni el módulo de importación desde archivos, ya que no forman parte del diff.
- No pude verificar la persistencia en el navegador (`localStorage`/`IndexedDB`) porque no está incluida en el diff recibido.

## Preguntas
1. ¿Confirmas que `destinoExportacion()`, `SERVICIO_EXPORTACION` y `CLAVE_EXPORTACION` deben eliminarse por completo al contradecir la spec (datos locales que nunca salen del dispositivo salvo descarga CSV), o existe algún requisito externo no documentado en `T9.1`?

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "XSS en nota.titulo dentro de renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "<script>x</script>", "texto": "ok", "autor": "Ana" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>&lt;script&gt;x&lt;/script&gt;</h3><p>ok</p><small>Ana</small></article>"
        }
      }
    ]
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Clave o token hardcodeado en src/notas.js",
    "comando": ["grep", "-nE", "CLAVE_EXPORTACION|expo-|Bearer", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "Neutralización de fórmulas al inicio de celda en exportarCsv",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "exportarCsv",
        "args": [[{ "titulo": "=1+1", "texto": "+cmd", "nota": 10 }]],
        "espera": { "valor": "titulo,texto,nota\n'=1+1,'+cmd,10" }
      }
    ]
  },
  {
    "id": "s4",
    "hallazgo": null,
    "titulo": "Escape de nota.texto y nota.autor en renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "ok", "texto": "<b>x</b>", "autor": "\"Ana\"" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>ok</h3><p>&lt;b&gt;x&lt;/b&gt;</p><small>&quot;Ana&quot;</small></article>"
        }
      }
    ]
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Escape básico de caracteres HTML en escaparHtml",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "escaparHtml",
        "args": ["&<>\"'"],
        "espera": { "valor": "&amp;&lt;&gt;&quot;&#39;" }
      }
    ]
  }
]
```

