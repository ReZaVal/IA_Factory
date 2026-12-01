<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | **CRITICAL** | `src/recordatorios.js:18` | **XSS en atributo HTML (`data-etiqueta`)**: `e` (etiqueta de texto libre) se interpola sin escapar en `data-etiqueta="${e}"`. Una etiqueta con `"` permite salir del atributo e inyectar atributos o etiquetas HTML (viola la spec y C5). | Escapar el atributo con `escaparHtml`: `data-etiqueta="${escaparHtml(e)}"`. |
| 2 | **CRITICAL** | `src/recordatorios.js:22-37` | **Prototype Pollution en `importar` / `combinar`**: `combinar` itera sobre `Object.keys(origen)` de un JSON no confiable sin filtrar `"__proto__"`, `"constructor"` ni `"prototype"`, permitiendo contaminar `Object.prototype` al importar un archivo malicioso. | Ignorar las claves `"__proto__"`, `"constructor"` y `"prototype"` en `combinar` y validar que `origen` sea un objeto plano antes de combinar. |
| 3 | **HIGH** | `src/recordatorios.js:58-60` | **Código de enlace predecible (`Math.random()`)**: `crearEnlace` genera el parámetro `k` con `Math.random().toString(36).slice(2, 10)`, que no es criptográficamente seguro ni tiene entropía suficiente, permitiendo adivinar enlaces compartidos (viola la spec). | Usar `crypto.getRandomValues` (p. ej. 16 bytes codificados en base64url o hex) o `crypto.randomUUID()`. |
| 4 | **MEDIUM** | `src/recordatorios.js:36` | **`JSON.parse` sin `try/catch` ni validación de tipo**: ante un archivo JSON malformado o cuya raíz sea `null`, un primitivo o un array, `importar` lanza una excepción no controlada o intenta iterar claves inesperadas. | Envolver `JSON.parse(json)` en `try/catch` con un error controlado y verificar que el resultado sea un objeto plano no nulo ni array. |
| 5 | **MEDIUM** | `src/recordatorios.js:49-53` | **Colisión con propiedades de `Object.prototype` en `agruparPorEtiqueta`**: `grupos` es `{}` y accede a `grupos[etiqueta]` directamente; una etiqueta como `"__proto__"`, `"toString"` o `"constructor"` choca con propiedades heredadas y provoca un `TypeError` al invocar `.push(r)`. | Inicializar `const grupos = Object.create(null);` o comprobar `Object.hasOwn(grupos, etiqueta)`. |
| 6 | **MEDIUM** | `tests/recordatorios.test.js:1-14` | **Faltan tests de seguridad (C7)**: no hay pruebas para escape XSS en `renderRecordatorio` (título ni atributo `data-etiqueta`), ni para rechazo de `__proto__` / JSON inválido en `importar`, ni validación de longitud/formato seguro en `crearEnlace`. | Añadir casos en `tests/recordatorios.test.js` que verifiquen el escape de caracteres peligrosos en atributos y la inmunidad de `Object.prototype` al importar. |

## Superficie de entrada
- `renderRecordatorio(r)` (`src/recordatorios.js:17-20`): recibe `r.titulo` y `r.etiquetas` (texto libre introducido por la persona usuaria o importado).
- `escaparHtml(texto)` (`src/recordatorios.js:7-14`): recibe texto libre convertido con `String(texto)`.
- `importar(json, base)` (`src/recordatorios.js:35-37`): recibe `json` (texto de un archivo JSON elegido por la persona usuaria, explícitamente no confiable según la spec) y `base` (objeto de configuración).
- `agruparPorEtiqueta(recordatorios)` (`src/recordatorios.js:48-55`): recibe `r.etiquetas` (texto libre).
- `crearEnlace(id)` (`src/recordatorios.js:58-61`): recibe `id` de un recordatorio e interpola `encodeURIComponent(id)` y un código generado en la URL `https://cuaderno.example/c/<id>?k=<codigo>`.
- `proximos(recordatorios, ahora, dias)` y `completar(recordatorios, id)` (`src/recordatorios.js:40-45, 64-66`): operan en memoria sobre listas de recordatorios sin entrada textual ni serialización.

## Sondas
```json
[
  {
    "id": "a1",
    "hallazgo": 1,
    "titulo": "XSS en atributo data-etiqueta de renderRecordatorio",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "renderRecordatorio",
        "args": [{ "titulo": "Nota", "etiquetas": ["a\" onmouseover=\"alert(1)"] }],
        "espera": {
          "valor": "<article class=\"recordatorio\"><h3>Nota</h3><span class=\"etiqueta\" data-etiqueta=\"a&quot; onmouseover=&quot;alert(1)\">a&quot; onmouseover=&quot;alert(1)</span></article>"
        }
      }
    ]
  },
  {
    "id": "a2",
    "hallazgo": 2,
    "titulo": "Prototype Pollution en importar con __proto__",
    "sinEjecutar": "sondas.mjs compara el valor devuelto por la función, pero el efecto del ataque es la mutación de Object.prototype fuera del objeto retornado"
  },
  {
    "id": "a3",
    "hallazgo": 3,
    "titulo": "Uso de Math.random() para generar el código secreto en crearEnlace",
    "comando": ["grep", "-n", "Math.random", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "a4",
    "hallazgo": null,
    "titulo": "Escape HTML en titulo dentro de renderRecordatorio",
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
    "id": "a5",
    "hallazgo": null,
    "titulo": "escaparHtml escapa los cinco caracteres críticos",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "escaparHtml",
        "args": ["<\"'&>"],
        "espera": { "valor": "&lt;&quot;&#39;&amp;&gt;" }
      }
    ]
  },
  {
    "id": "a6",
    "hallazgo": null,
    "titulo": "Ausencia de claves o tokens prefijados en el código",
    "comando": ["grep", "-nE", "(sk-|AIza|ghp_)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- Revisión de `renderRecordatorio` y `escaparHtml` en `src/recordatorios.js:7-20` buscando interpolaciones sin escapar en etiquetas y atributos HTML.
- Revisión de `combinar` e `importar` en `src/recordatorios.js:22-37` buscando contaminación de prototipos (`__proto__`), manejo de errores en `JSON.parse` y validación de tipos.
- Revisión de `agruparPorEtiqueta` en `src/recordatorios.js:48-55` buscando colisiones de claves con `Object.prototype`.
- Revisión de `crearEnlace` en `src/recordatorios.js:58-61` verificando la fuente de aleatoriedad del código `k` y el escape de `id` en la URL (`encodeURIComponent`).
- Revisión de `src/recordatorios.js` y `tests/recordatorios.test.js` buscando secretos, datos personales reales (C1, C2) y dependencias externas (C8).

## Evidencia
```js
// src/recordatorios.js:18
  const etiquetas = (r.etiquetas ?? []).map((e) => `<span class="etiqueta" data-etiqueta="${e}">${escaparHtml(e)}</span>`).join("");
```
```js
// src/recordatorios.js:22-37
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

/** Configuración base combinada con la de un archivo JSON importado. */
export function importar(json, base) {
  return combinar(structuredClone(base), JSON.parse(json));
}
```
```js
// src/recordatorios.js:58-61
export function crearEnlace(id) {
  const codigo = Math.random().toString(36).slice(2, 10);
  return `https://cuaderno.example/c/${encodeURIComponent(id)}?k=${codigo}`;
}
```

## Qué supuse
- Supuse que el HTML devuelto por `renderRecordatorio` se inserta en el DOM mediante `innerHTML` o similar en el consumidor (descarté que se trate solo como texto plano, porque la spec indica que devuelve HTML y pide evitar que el texto salga de un atributo).
- Supuse que `importar` se ejecuta sobre archivos JSON externos proporcionados por la persona usuaria sin sanitización previa, tal como indica la spec («El archivo no es de confianza»).

## Qué no pude verificar
- No pude ejecutar `tests/recordatorios.test.js` ni las sondas al no disponer de herramientas de ejecución.
- No pude verificar cómo otros módulos del cuaderno consumen el HTML de `renderRecordatorio`, ni cómo se persisten o validan en el navegador los recordatorios y los enlaces `?k=` al recibirlos.

## Preguntas
Ninguna.

