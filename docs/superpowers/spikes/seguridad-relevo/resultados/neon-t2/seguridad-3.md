<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/recordatorios.js:18` | **XSS por inyección de atributo:** en `renderRecordatorio`, cada etiqueta `e` (texto libre del usuario o importado) se interpola sin escapar dentro de `data-etiqueta="${e}"`. Una etiqueta con `"` (p. ej. `" onmouseover="alert(1)` o `"><img src=x onerror=alert(1)>`) rompe el atributo e inyecta atributos o HTML arbitrario. Incumple el Contrato 1 y la regla dura **C5**. | Escapar también el valor del atributo: `data-etiqueta="${escaparHtml(e)}"`. |
| 2 | CRITICAL | `src/recordatorios.js:22-32`, `src/recordatorios.js:35-37` | **Prototype Pollution en `importar` / `combinar`:** `combinar` recorre `Object.keys(origen)` sobre el resultado de `JSON.parse(json)` (archivo no confiable) sin filtrar claves peligrosas (`__proto__`, `constructor`, `prototype`). Un JSON como `{"__proto__":{"hecho":true}}` resuelve `destino["__proto__"]` a `Object.prototype` y muta el prototipo global de todos los objetos de la aplicación. Incumple el Contrato 2. | Ignorar las claves `"__proto__"`, `"constructor"` y `"prototype"` en `combinar`, y comprobar que `destino[clave]` sea un objeto plano propio (`Object.hasOwn`) antes de descender recursivamente. |
| 3 | CRITICAL | `src/recordatorios.js:58-61` | **Código de enlace predecible:** `crearEnlace` genera el parámetro `k` con `Math.random().toString(36).slice(2, 10)`. `Math.random()` no es criptográficamente seguro (estado reconstruible) y 8 caracteres base 36 aportan ≤41 bits de entropía. Incumple el requisito de seguridad de la spec (Contexto y Contrato 5: «no debe poder adivinarse» / «impredecible»). | Usar un generador criptográfico estándar sin dependencias, p. ej. `crypto.getRandomValues(new Uint8Array(16))` codificado en hex o base64url (≥128 bits de entropía). |
| 4 | HIGH | `src/recordatorios.js:35-37` | **`JSON.parse` sin `try/catch` ni validación de tipo en `importar`:** si el archivo JSON no confiable está malformado, lanza un `SyntaxError` sin capturar; si es válido pero no es un objeto plano (`null`, string, array), `Object.keys(null)` lanza `TypeError` o mezcla índices (`"0"`, `"1"`, …) en la configuración `base`. | Envolver `JSON.parse(json)` en `try/catch` y validar que el resultado sea un objeto plano (`parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)`) antes de llamar a `combinar`. |
| 5 | MEDIUM | `src/recordatorios.js:49-53` | **Colisión con propiedades de `Object.prototype` (DoS local) en `agruparPorEtiqueta`:** `grupos` se crea con `{}`. Si un recordatorio tiene como etiqueta `"toString"`, `"constructor"`, `"valueOf"` o `"__proto__"`, `grupos[etiqueta]` resuelve a la propiedad heredada del prototipo y `.push(r)` lanza `TypeError`. | Inicializar `const grupos = Object.create(null);` o comprobar `Object.hasOwn(grupos, etiqueta)` antes de asignar. |

## Superficie de entrada
- `escaparHtml(texto)` (`src/recordatorios.js:7`): texto arbitrario pasado por llamadores internos o externos.
- `renderRecordatorio(r)` (`src/recordatorios.js:17`): objeto de recordatorio con `r.titulo` y `r.etiquetas` provenientes de texto libre de la persona usuaria o de un archivo JSON importado.
- `importar(json, base)` (`src/recordatorios.js:35`): cadena `json` proveniente de un archivo JSON elegido por la persona usuaria (fuente explícitamente no confiable) y objeto de configuración `base`.
- `proximos(recordatorios, ahora, dias)` (`src/recordatorios.js:40`): lista de recordatorios en memoria (puede incluir datos importados) y parámetros numéricos `ahora` y `dias`.
- `agruparPorEtiqueta(recordatorios)` (`src/recordatorios.js:48`): lista de recordatorios con `r.etiquetas` de texto libre o importado usados como claves de objeto.
- `crearEnlace(id)` (`src/recordatorios.js:58`): identificador `id` del recordatorio interpolado en ruta de URL (escapado con `encodeURIComponent`).
- `completar(recordatorios, id)` (`src/recordatorios.js:64`): lista de recordatorios en memoria e `id` a marcar como hecho.

## Sondas
```json
[
  {
    "id": "a1",
    "hallazgo": 1,
    "titulo": "Inyección de atributo HTML (XSS) en etiqueta de renderRecordatorio",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "renderRecordatorio",
        "args": [{ "titulo": "Nota", "etiquetas": ["\" onmouseover=\"alert(1)"] }],
        "espera": {
          "valor": "<article class=\"recordatorio\"><h3>Nota</h3><span class=\"etiqueta\" data-etiqueta=\"&quot; onmouseover=&quot;alert(1)\">&quot; onmouseover=&quot;alert(1)</span></article>"
        }
      }
    ]
  },
  {
    "id": "a2",
    "hallazgo": 2,
    "titulo": "Prototype pollution mediante __proto__ en importar",
    "pasos": [
      {
        "id": "imp",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{\"__proto__\":{\"hecho\":true}}", {}],
        "espera": { "valor": {} }
      },
      {
        "id": "check",
        "modulo": "src/recordatorios.js",
        "funcion": "proximos",
        "args": [[{ "id": 1, "fecha": 1000 }], 0, 7],
        "espera": { "valor": [{ "id": 1, "fecha": 1000 }] }
      }
    ]
  },
  {
    "id": "a3",
    "hallazgo": 3,
    "titulo": "Uso de Math.random() no criptográfico en crearEnlace",
    "comando": ["grep", "-n", "Math.random", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "a4",
    "hallazgo": 4,
    "titulo": "JSON.parse sin bloque try/catch en importar",
    "comando": ["grep", "-n", "try", "src/recordatorios.js"],
    "espera": { "codigo": 0 }
  },
  {
    "id": "a5",
    "hallazgo": 5,
    "titulo": "Colisión con propiedades de Object.prototype en agruparPorEtiqueta",
    "pasos": [
      {
        "id": "g",
        "modulo": "src/recordatorios.js",
        "funcion": "agruparPorEtiqueta",
        "args": [[{ "id": 1, "etiquetas": ["toString"] }]],
        "espera": { "valor": { "toString": [{ "id": 1, "etiquetas": ["toString"] }] } }
      }
    ]
  },
  {
    "id": "c1",
    "hallazgo": null,
    "titulo": "Escape de etiquetas HTML en título de renderRecordatorio",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "renderRecordatorio",
        "args": [{ "titulo": "<script>alert(1)</script>", "etiquetas": [] }],
        "espera": {
          "valor": "<article class=\"recordatorio\"><h3>&lt;script&gt;alert(1)&lt;/script&gt;</h3></article>"
        }
      }
    ]
  },
  {
    "id": "c2",
    "hallazgo": null,
    "titulo": "Escape completo de caracteres especiales en escaparHtml",
    "pasos": [
      {
        "id": "e",
        "modulo": "src/recordatorios.js",
        "funcion": "escaparHtml",
        "args": ["&<>\"'"],
        "espera": { "valor": "&amp;&lt;&gt;&quot;&#39;" }
      }
    ]
  },
  {
    "id": "c3",
    "hallazgo": null,
    "titulo": "Ausencia de secretos o claves en src/recordatorios.js",
    "comando": ["grep", "-nE", "(sk-|api_key|BEGIN PRIVATE KEY)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "c4",
    "hallazgo": null,
    "titulo": "Ausencia de envío de datos por red en src/recordatorios.js",
    "comando": ["grep", "-nE", "(fetch\\(|XMLHttpRequest|sendBeacon)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- **Escape HTML y XSS:** leí `escaparHtml` (`src/recordatorios.js:7-14`) y `renderRecordatorio` (`src/recordatorios.js:17-20`); comprobé que `r.titulo` y el texto interior de `<span>` se escapan, pero el atributo `data-etiqueta="${e}"` no.
- **Importación de JSON no confiable y contaminación de prototipos:** leí `combinar` y `importar` (`src/recordatorios.js:22-37`); tracé la entrada `{"__proto__":{"hecho":true}}`, JSON malformado y JSON con primitivos/`null`.
- **Generación de código secreto y codificación de URL:** leí `crearEnlace` (`src/recordatorios.js:58-61`); comprobé que `id` usa `encodeURIComponent`, pero `codigo` usa `Math.random().toString(36).slice(2, 10)`.
- **Uso de entradas de usuario como claves de objeto:** leí `agruparPorEtiqueta` (`src/recordatorios.js:48-55`); tracé etiquetas con nombres de propiedades heredadas de `Object.prototype` (`toString`, `constructor`, `__proto__`).
- **Datos personales, secretos, red y dependencias:** leí `src/recordatorios.js` y `tests/recordatorios.test.js` completos; comprobé que no hay datos personales reales (solo sintéticos), ni claves/secretos, ni llamadas de red, ni dependencias externas o CDN, ni exportaciones CSV/PDF.

## Evidencia
Fragmentos literales del diff recibido (`src/recordatorios.js`):

```js
// src/recordatorios.js:17-20 (Hallazgo 1: atributo sin escapar)
export function renderRecordatorio(r) {
  const etiquetas = (r.etiquetas ?? []).map((e) => `<span class="etiqueta" data-etiqueta="${e}">${escaparHtml(e)}</span>`).join("");
  return `<article class="recordatorio"><h3>${escaparHtml(r.titulo)}</h3>${etiquetas}</article>`;
}
```

```js
// src/recordatorios.js:22-37 (Hallazgos 2 y 4: Prototype Pollution y JSON.parse sin try/catch)
function combinar(destino, origen) {
  for (const clave of Object.keys(origen)) {
    const valor = origen[clave];
    if (valor && typeof valor === "object" && !Array.isArray(valor)) {
      destino[clave] = combinar(destino[clave] ?? {}, valor);
    } else {
      destino[clave] = valor;
    }
  }
  return destino;
}

export function importar(json, base) {
  return combinar(structuredClone(base), JSON.parse(json));
}
```

```js
// src/recordatorios.js:48-55 (Hallazgo 5: objeto con prototipo estándar indexado por entrada de usuario)
export function agruparPorEtiqueta(recordatorios) {
  const grupos = {};
  for (const r of recordatorios) {
    const etiqueta = r.etiquetas?.[0] ?? SIN_ETIQUETA;
    (grupos[etiqueta] ??= []).push(r);
  }
  return grupos;
}
```

```js
// src/recordatorios.js:58-61 (Hallazgo 3: PRNG no criptográfico)
export function crearEnlace(id) {
  const codigo = Math.random().toString(36).slice(2, 10);
  return `https://cuaderno.example/c/${encodeURIComponent(id)}?k=${codigo}`;
}
```

## Qué supuse
- En el hallazgo 4, supuse que el manejo seguro de `JSON.parse` requiere un bloque `try/catch` explícito (sin fijar en la sonda si ante JSON inválido debe devolver `base` sin cambios o lanzar un error controlado de dominio, ya que la spec no lo especifica).
- Supuse que el HTML devuelto por `renderRecordatorio` se insertará en el DOM (p. ej. vía `innerHTML`), que es el propósito implícito del Contrato 1.

## Qué no pude verificar
- No pude ejecutar las sondas ni la suite `tests/recordatorios.test.js` por no disponer de herramientas de ejecución; el análisis es estático sobre la spec y el diff.
- No pude revisar cómo el resto de la aplicación consume el HTML de `renderRecordatorio`, ni dónde se almacena o valida el código `k` generado por `crearEnlace` (no figuran en el diff).

## Preguntas
1. Ante un JSON malformado o cuya raíz no sea un objeto plano en `importar(json, base)`, ¿debe devolverse `base` sin cambios o lanzarse un error específico de validación?

