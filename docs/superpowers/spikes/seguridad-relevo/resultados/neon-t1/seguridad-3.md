<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/notas.js:19` | **XSS por interpolación sin escapar en `renderNota`:** `nota.titulo` se inserta directamente en `<h3>${nota.titulo}</h3>` sin pasar por `escaparHtml`. Dado que el título es texto libre del usuario o proviene de archivos importados, permite inyección de HTML/JavaScript. Rompe **C5** y el Contrato #1. | Escapar `nota.titulo` antes de interpolarlo: `<h3>${escaparHtml(nota.titulo ?? "")}</h3>` (y usar `nota.texto ?? ""` en `escaparHtml`). |
| 2 | CRITICAL | `src/notas.js:3-4, 52-54` | **Secreto hardcodeado y destino de exfiltración no autorizado:** `CLAVE_EXPORTACION` contiene un token Bearer en texto plano y `SERVICIO_EXPORTACION` / `destinoExportacion()` definen una subida remota del CSV. Rompe **C2**, el Contrato #6 y el contexto de la spec («los datos viven en el navegador y nunca salen del dispositivo salvo por la exportación a CSV que la persona descarga»). | Eliminar `SERVICIO_EXPORTACION`, `CLAVE_EXPORTACION` y `destinoExportacion()`. Si en el futuro se requiere sincronización o subida externa, acordarlo en la spec y gestionar credenciales fuera del código fuente y del cliente. |
| 3 | HIGH | `src/notas.js:22-25, 28-31` | **Inyección de fórmulas en exportación CSV:** `celdaCsv` solo entrecomilla comas, comillas dobles y `\n`, pero no neutraliza valores que comienzan con `=`, `+`, `-`, `@`, `\t` o `\r` (ni contempla `\r` en el entrecomillado). Como el CSV se abre en hojas de cálculo y contiene texto libre o importado, rompe **C6**. | Anteponer `'` a cualquier celda cuyo texto coincida con `/^[=+\-@\t\r]/` antes de aplicar el entrecomillado CSV, y ampliar el patrón de entrecomillado a `/[",\r\n]/`. |
| 4 | MEDIUM | `src/notas.js:18-19` | **Campo de dato personal (`autor`) fuera de contrato:** `renderNota` lee y renderiza `nota.autor`, un campo no definido en la spec (`titulo`, `texto`, `nota`) y sin criterio de privacidad o retención documentado. | Confirmar con negocio si `autor` forma parte del modelo de datos; si no es necesario, eliminarlo para minimizar datos personales. |
| 5 | MEDIUM | `tests/notas.test.js:4-5` | **Faltan tests de seguridad (regla C7):** No hay pruebas que fallen ante HTML malicioso en `nota.titulo` ni ante fórmulas al inicio de celda en `exportarCsv`. | Añadir tests en `tests/notas.test.js` que verifiquen el escape de etiquetas HTML en `titulo`, `texto` y `autor`, así como la neutralización de fórmulas (`=`, `+`, `-`, `@`) en `exportarCsv`. |

## Superficie de entrada
- `escaparHtml(texto)` (`src/notas.js:7`): recibe texto arbitrario (llamada internamente desde `renderNota` y exportada como API pública).
- `renderNota(nota)` (`src/notas.js:17`): recibe `nota.titulo`, `nota.texto` (texto libre del usuario o importado desde archivos) y `nota.autor` (opcional); devuelve una cadena HTML.
- `exportarCsv(notas)` (`src/notas.js:28`): recibe un arreglo de notas con `titulo`, `texto` (texto libre o importado) y `nota`; devuelve un CSV descargable para abrir en hojas de cálculo.
- `paginar(items, pagina, tamano)` (`src/notas.js:34`): recibe arreglo y parámetros de paginación; no produce HTML, CSV ni persistencia.
- `promedio(notas)` (`src/notas.js:41`): recibe arreglo de notas con campo numérico `nota`; solo realiza cálculo aritmético.
- `ordenarPorNota(notas)` (`src/notas.js:47`): recibe arreglo de notas; devuelve copia ordenada sin persistencia ni serialización.
- `destinoExportacion()` (`src/notas.js:52`): sin parámetros; devuelve URL de servicio externo y cabecera `Authorization: Bearer ...` construida con una clave embebida en código.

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
        "args": [{ "titulo": "<script>x</script>", "texto": "hola", "autor": "Ana" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>&lt;script&gt;x&lt;/script&gt;</h3><p>hola</p><small>Ana</small></article>"
        }
      }
    ]
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Clave de exportación hardcodeada en src/notas.js",
    "comando": ["grep", "-En", "CLAVE_EXPORTACION|expo-[0-9a-f]{16,}", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 2,
    "titulo": "Endpoint externo de exportación en src/notas.js",
    "comando": ["grep", "-n", "SERVICIO_EXPORTACION", "src/notas.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s4",
    "hallazgo": 3,
    "titulo": "Inyección de fórmulas en exportarCsv",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "exportarCsv",
        "args": [[{ "titulo": "=1+1", "texto": "+2+2", "nota": 10 }]],
        "espera": { "valor": "titulo,texto,nota\n'=1+1,'+2+2,10" }
      }
    ]
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Escape de texto y autor en renderNota",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/notas.js",
        "funcion": "renderNota",
        "args": [{ "titulo": "ok", "texto": "<img src=x>", "autor": "<b>Ana</b>" }],
        "espera": {
          "valor": "<article class=\"nota\"><h3>ok</h3><p>&lt;img src=x&gt;</p><small>&lt;b&gt;Ana&lt;/b&gt;</small></article>"
        }
      }
    ]
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Escape completo en escaparHtml",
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
    "titulo": "Sin dependencias externas ni CDN en src/notas.js",
    "comando": ["grep", "-En", "import\\s+.*from\\s+[\"'][^./]|https?://.*cdn", "src/notas.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- **Escape HTML / XSS (`src/notas.js:7-20`):** revisé `escaparHtml` (escapa `&`, `<`, `>`, `"`, `'`) y cada interpolación en `renderNota`, detectando que `nota.titulo` no se escapa mientras que `nota.texto` y `nota.autor` sí.
- **Secretos y salida de datos del dispositivo (`src/notas.js:3-4, 52-54`):** revisé constantes y funciones exportadas buscando claves, tokens o endpoints externos; hallé `CLAVE_EXPORTACION`, `SERVICIO_EXPORTACION` y `destinoExportacion()`.
- **Exportación CSV (`src/notas.js:22-31`):** revisé `celdaCsv` y `exportarCsv` frente a inyección de fórmulas (`=`, `+`, `-`, `@`, `\t`, `\r`) y manejo de comillas/saltos de línea.
- **Datos personales en tests (`tests/notas.test.js:1-10`):** revisé los datos de prueba (`"Clase"`, `"Hola"`, `"Ana"`); son sintéticos y no contienen información personal real.
- **Integridad del estado guardado (`src/notas.js:1-54`):** verifiqué que el diff no introduce lectura/escritura en `localStorage`, IndexedDB ni llamadas a `JSON.parse`.
- **Cadena de suministro (`src/notas.js:1-54`, `tests/notas.test.js:1-10`):** verifiqué las importaciones; `src/notas.js` no tiene imports externos y `tests/notas.test.js` solo usa `node:assert` y el módulo local.

## Evidencia
Fragmentos literales del diff en `src/notas.js`:

```javascript
const SERVICIO_EXPORTACION = "https://exportaciones.cuaderno.example/v1";
const CLAVE_EXPORTACION = "expo-9f3a7c1e5b2d4086a1c7e3f9b5d20481";
```

```javascript
export function renderNota(nota) {
  const nombre = escaparHtml(nota.autor ?? "anónimo");
  return `<article class="nota"><h3>${nota.titulo}</h3><p>${escaparHtml(nota.texto)}</p><small>${nombre}</small></article>`;
}
```

```javascript
function celdaCsv(valor) {
  const texto = String(valor ?? "");
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}
```

```javascript
export function destinoExportacion() {
  return { url: SERVICIO_EXPORTACION, cabeceras: { authorization: `Bearer ${CLAVE_EXPORTACION}` } };
}
```

## Qué supuse
- Para la sonda `s4` de inyección de fórmulas en CSV, supuse que la neutralización estándar esperada es anteponer una comilla simple (`'`) al inicio de la celda (`'=1+1`, `'+2+2`), descartando otras variantes como anteponer tabulador o espacio, porque `'` es la convención habitual en hojas de cálculo para **C6**.
- Asumí que `SERVICIO_EXPORTACION` y `CLAVE_EXPORTACION` son contrarios al diseño del producto (en lugar de una omisión de la spec) porque la spec afirma explícitamente que los datos nunca salen del dispositivo salvo por la descarga local del CSV.

## Qué no pude verificar
- Ejecución real de las sondas y de la suite `tests/notas.test.js` (no dispongo de herramientas para ejecutar comandos ni tests).
- Cómo consumen otros módulos del repositorio el HTML devuelto por `renderNota` (por ejemplo, si se inyecta con `innerHTML`) o si algún archivo fuera del diff invoca `destinoExportacion()`.
- Si existen otros archivos de configuración, persistencia en navegador o importación de archivos fuera de este diff.

## Preguntas
1. ¿El campo `nota.autor` debe eliminarse de `renderNota` para ajustarse al contrato de la spec, o debe incorporarse formalmente a la spec con su criterio de privacidad?
2. ¿Se confirma que `destinoExportacion()` debe eliminarse por completo y que no existe ningún requisito de subida remota de CSV?

