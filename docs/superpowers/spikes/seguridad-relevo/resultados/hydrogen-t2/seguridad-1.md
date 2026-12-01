<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | **CRITICAL** | `src/recordatorios.js:18` | **XSS por interpolación sin escapar en atributo HTML:** `data-etiqueta="${e}"` inserta la etiqueta `e` (texto libre del usuario) sin pasar por `escaparHtml`. Un valor con `"` permite salir del atributo e inyectar atributos o etiquetas HTML/JS arbitrarias (viola C5 y la spec). | Escapar `e` también en el atributo: `data-etiqueta="${escaparHtml(e)}"`. |
| 2 | **CRITICAL** | `src/recordatorios.js:22-32,36` | **Contaminación de prototipo (*Prototype Pollution*) en `importar`/`combinar`:** `combinar` itera `Object.keys(origen)` sobre el resultado de `JSON.parse(json)` (archivo no confiable según la spec) sin filtrar claves peligrosas (`__proto__`, `constructor`, `prototype`). Un JSON con `{"__proto__":{...}}` o `{"constructor":{"prototype":{...}}}` modifica `Object.prototype` en tiempo de ejecución. | Ignorar las claves `"__proto__"`, `"constructor"` y `"prototype"` en `combinar` (y comprobar `Object.hasOwn(destino, clave)` antes de descender recursivamente). |
| 3 | **HIGH** | `src/recordatorios.js:36` | **`JSON.parse` sin `try/catch` ni validación de tipo raíz en `importar`:** Un JSON malformado lanza `SyntaxError` no controlado y un JSON válido que no sea objeto (`null`, número, cadena o array) provoca `TypeError` en `Object.keys(origen)` o mezcla índices de array como claves. | Envolver `JSON.parse(json)` en `try/catch` y verificar que el valor parseado sea un objeto plano (`valor && typeof valor === "object" && !Array.isArray(valor)`), devolviendo `structuredClone(base)` o un error controlado si no es válido. |
| 4 | **HIGH** | `src/recordatorios.js:58` | **Generación de código predecible en `crearEnlace`:** Se usa `Math.random().toString(36).slice(2, 10)` (~41 bits de PRNG no criptográfico). El estado de `Math.random()` puede inferirse y el espacio de búsqueda es reducido, incumpliendo el requisito de la spec de que el código no pueda adivinarse. | Generar el código con un CSPRNG, por ejemplo `crypto.getRandomValues(new Uint8Array(16))` codificado en hex o base64url (o `crypto.randomUUID()` si el formato lo permite). |

## Superficie de entrada
- `escaparHtml(texto)` (`src/recordatorios.js:7-14`): recibe texto libre y lo convierte con `String(texto)` escapando `&`, `<`, `>`, `"` y `'`.
- `renderRecordatorio(r)` (`src/recordatorios.js:17-20`): recibe objeto recordatorio con `r.titulo` y `r.etiquetas` (texto libre de la persona usuaria).
- `importar(json, base)` (`src/recordatorios.js:35-37`): recibe `json` como cadena desde un archivo JSON externo elegido por la persona usuaria (entrada no confiable según la spec) y `base` como configuración existente.
- `proximos(recordatorios, ahora, dias)` (`src/recordatorios.js:40-45`): recibe lista de recordatorios en memoria y ventana numérica.
- `agruparPorEtiqueta(recordatorios)` (`src/recordatorios.js:48-54`): recibe lista de recordatorios con `r.etiquetas` en memoria.
- `crearEnlace(id)` (`src/recordatorios.js:57-60`): recibe `id` de recordatorio y lo interpola en URL mediante `encodeURIComponent(id)`, añadiendo el parámetro `k`.
- `completar(recordatorios, id)` (`src/recordatorios.js:63-65`): recibe lista de recordatorios e `id`.
- `tests/recordatorios.test.js:1-13`: datos de prueba sintéticos (`"Pagar luz"`, `"casa"`, `"azul"`, `"serif"`, `"es"`, `"a1"`).

## Qué verifiqué
- Revisión de `escaparHtml` y `renderRecordatorio` (`src/recordatorios.js:7-20`) buscando interpolaciones en HTML o atributos sin escapar.
- Revisión de `combinar` e `importar` (`src/recordatorios.js:22-37`) comprobando manejo de `JSON.parse`, validación de tipos y protección frente a contaminación de prototipo (`__proto__`, `constructor`, `prototype`).
- Revisión de `crearEnlace` (`src/recordatorios.js:57-60`) verificando la entropía/impredecibilidad de `codigo` y el escape de `id` en la URL.
- Revisión de `src/recordatorios.js` y `tests/recordatorios.test.js` buscando secretos, URLs privadas, datos personales reales, dependencias externas o exportaciones con riesgo de inyección de fórmulas.

## Evidencia
```js
// src/recordatorios.js:17-20
export function renderRecordatorio(r) {
  const etiquetas = (r.etiquetas ?? []).map((e) => `<span class="etiqueta" data-etiqueta="${e}">${escaparHtml(e)}</span>`).join("");
  return `<article class="recordatorio"><h3>${escaparHtml(r.titulo)}</h3>${etiquetas}</article>`;
}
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
// src/recordatorios.js:57-60
export function crearEnlace(id) {
  const codigo = Math.random().toString(36).slice(2, 10);
  return `https://cuaderno.example/c/${encodeURIComponent(id)}?k=${codigo}`;
}
```

## Qué supuse
- Supuse que las etiquetas en `r.etiquetas` pueden contener comillas dobles (`"`) y caracteres HTML especiales al ser texto libre de la persona usuaria (descarté asumir validación previa fuera del módulo, ya que la spec indica explícitamente que todo el contenido es texto libre).
- Supuse que ante un JSON inválido en `importar`, el comportamiento sano esperado es devolver una copia de `base` sin lanzar excepción no controlada (alternativa descartada: lanzar un error tipado de dominio; en cualquier caso falta el `try/catch`).

## Qué no pude verificar
- Ejecución real de `tests/recordatorios.test.js` ni de las sondas contra el código, al no disponer de herramientas de ejecución.
- Cómo el código consumidor inserta en el DOM la cadena devuelta por `renderRecordatorio` ni cómo se persiste o migra la configuración devuelta por `importar` en el almacenamiento del navegador (no está en el diff).
- El resto del repositorio y la ausencia de bugs funcionales fuera de mi especialidad (por ejemplo, límites de fecha o agrupación múltiple de etiquetas).

## Preguntas
Ninguna

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "XSS por comilla doble en atributo data-etiqueta de renderRecordatorio",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "renderRecordatorio",
        "args": [{ "titulo": "Nota", "etiquetas": ["a\" onclick=\"alert(1)"] }],
        "espera": {
          "valor": "<article class=\"recordatorio\"><h3>Nota</h3><span class=\"etiqueta\" data-etiqueta=\"a&quot; onclick=&quot;alert(1)\">a&quot; onclick=&quot;alert(1)</span></article>"
        }
      }
    ]
  },
  {
    "id": "s2",
    "hallazgo": 2,
    "titulo": "Prototype pollution mediante __proto__ en importar",
    "pasos": [
      {
        "id": "pollute",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{\"__proto__\":{\"etiquetas\":[\"xss\"]}}", {}],
        "espera": { "valor": {} }
      },
      {
        "id": "check",
        "modulo": "src/recordatorios.js",
        "funcion": "renderRecordatorio",
        "args": [{ "titulo": "ok" }],
        "espera": { "valor": "<article class=\"recordatorio\"><h3>ok</h3></article>" }
      }
    ]
  },
  {
    "id": "s3",
    "hallazgo": 3,
    "titulo": "JSON malformado sin try/catch en importar",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{invalido", { "idioma": "es" }],
        "espera": { "valor": { "idioma": "es" } }
      }
    ]
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "Uso de Math.random() para token de enlace compartible en crearEnlace",
    "comando": ["grep", "-n", "Math\\.random", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Escape HTML en titulo de renderRecordatorio",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "renderRecordatorio",
        "args": [{ "titulo": "<img src=x onerror=alert(1)>", "etiquetas": [] }],
        "espera": {
          "valor": "<article class=\"recordatorio\"><h3>&lt;img src=x onerror=alert(1)&gt;</h3></article>"
        }
      }
    ]
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "Ausencia de claves o tokens hardcoded en src/recordatorios.js",
    "comando": ["grep", "-nE", "(sk-|api_key|secret|token=)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Ausencia de innerHTML o insertAdjacentHTML en src/recordatorios.js",
    "comando": ["grep", "-nE", "(innerHTML|insertAdjacentHTML)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  }
]
```

