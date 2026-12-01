<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos

| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/recordatorios.js:18` | **XSS por inyección en atributo HTML (`data-etiqueta`)**: cada etiqueta `e` (texto libre del usuario o importado) se interpola sin escapar dentro de `data-etiqueta="${e}"`, aunque sí se escapa en el contenido del `<span>`. Una etiqueta con `"` rompe el atributo e inyecta manejadores de eventos o HTML arbitrario. Incumple **C5** y el contrato 1 de la spec. | Escapar también el atributo: `data-etiqueta="${escaparHtml(e)}"`. |
| 2 | CRITICAL | `src/recordatorios.js:22-32` | **Contaminación de prototipo (Prototype Pollution) en `importar`/`combinar`**: `combinar` recorre `Object.keys(origen)` sobre el resultado de `JSON.parse(json)` (archivo no confiable) sin filtrar claves peligrosas (`__proto__`, `constructor`, `prototype`) ni comprobar propiedades propias en `destino`. Un JSON con `{"__proto__":{"hecho":true}}` resuelve `destino["__proto__"]` a `Object.prototype` y muta el prototipo global de todos los objetos. Incumple el contrato 2 de la spec. | Ignorar las claves `"__proto__"`, `"constructor"` y `"prototype"` en `combinar`, y solo combinar recursivamente cuando `Object.hasOwn(destino, clave)` sea un objeto plano (`typeof === "object" && !== null && !Array.isArray`). |
| 3 | HIGH | `src/recordatorios.js:59` | **Código de enlace compartido predecible (`Math.random()`)**: `crearEnlace` genera el parámetro `k` con `Math.random().toString(36).slice(2, 10)` (~41 bits en el mejor caso y PRNG no criptográfico). Un atacante puede predecir o enumerar códigos y acceder a recordatorios privados ajenos. Incumple el contrato 5 de la spec («código que no debe poder adivinarse»). | Generar el código con Web Crypto API (`crypto.getRandomValues(new Uint8Array(16))`, 128 bits de entropía) codificado en hexadecimal o base64url, sin añadir dependencias externas. |
| 4 | HIGH | `src/recordatorios.js:35-37` | **`JSON.parse` sin `try/catch` ni validación de estructura en `importar`**: un archivo JSON malformado lanza `SyntaxError` sin capturar; un JSON válido que sea `null` lanza `TypeError` en `Object.keys(null)`; un primitivo (p. ej. `"texto"`) o un array corrompe la configuración con claves numéricas; y combinar un objeto sobre una clave primitiva existente en `base` lanza `TypeError` en modo estricto. | Envolver `JSON.parse(json)` en `try/catch`, validar que el valor parseado sea un objeto plano no nulo ni array antes de pasarlo a `combinar`, y reemplazar (no fusionar) cuando `destino[clave]` no sea un objeto plano. |
| 5 | MEDIUM | `src/recordatorios.js:49-52` | **Colisión con propiedades de `Object.prototype` en `agruparPorEtiqueta`**: `grupos` se crea como `{}`. Si un recordatorio tiene una etiqueta como `"toString"`, `"constructor"` o `"__proto__"`, `grupos[etiqueta]` devuelve la propiedad heredada del prototipo (una función u objeto, no un array) y `.push(r)` lanza `TypeError` (denegación de servicio con entrada del usuario). | Inicializar `const grupos = Object.create(null);` para eliminar la herencia de `Object.prototype`. |
| 6 | MEDIUM | `tests/recordatorios.test.js:1-13` | **Cobertura insuficiente de tests de seguridad (C7)**: la suite solo verifica casos felices básicos; no prueba escape de caracteres especiales en `titulo` ni en `data-etiqueta`, rechazo de `__proto__` o JSON inválido en `importar`, ni propiedades de seguridad del código en `crearEnlace`. | Añadir tests adversos para XSS en título y etiquetas, intento de Prototype Pollution, JSON malformado/no-objeto en `importar`, etiquetas con nombres de `Object.prototype` y formato/longitud mínima del token en `crearEnlace`. |

## Superficie de entrada

- `escaparHtml(texto)` (`src/recordatorios.js:7`): texto arbitrario pasado desde `renderRecordatorio` o invocadores externos.
- `renderRecordatorio(r)` (`src/recordatorios.js:17`): objeto de recordatorio con `r.titulo` y `r.etiquetas[]`, ambos texto libre introducido por la persona usuaria o cargado desde un archivo JSON importado.
- `importar(json, base)` (`src/recordatorios.js:35`): `json` es contenido textual de un archivo elegido por la persona usuaria (explícitamente no confiable según la spec); `base` es la configuración actual en memoria/navegador.
- `proximos(recordatorios, ahora, dias)` (`src/recordatorios.js:40`): lista de recordatorios (posiblemente provenientes de importación/almacenamiento local) y marcas temporales numéricas.
- `agruparPorEtiqueta(recordatorios)` (`src/recordatorios.js:48`): lista de recordatorios con `r.etiquetas` (texto libre del usuario o importado) usado directamente como clave de objeto.
- `crearEnlace(id)` (`src/recordatorios.js:58`): identificador `id` del recordatorio interpolado en una URL (escapado con `encodeURIComponent`) y código secreto generado internamente.
- `completar(recordatorios, id)` (`src/recordatorios.js:64`): lista de recordatorios e identificador `id`.

## Sondas

```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "XSS por ruptura de atributo en data-etiqueta",
    "pasos": [
      {
        "id": "render-xss",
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
    "id": "s2",
    "hallazgo": 3,
    "titulo": "Uso de Math.random para generar código secreto en crearEnlace",
    "comando": ["grep", "-n", "Math\\.random", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 4,
    "titulo": "JSON malformado en importar no lanza SyntaxError sin controlar",
    "pasos": [
      {
        "id": "json-invalido",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{json-invalido", { "idioma": "es" }],
        "espera": { "valor": { "idioma": "es" } }
      }
    ]
  },
  {
    "id": "s4",
    "hallazgo": 4,
    "titulo": "JSON primitivo en importar no corrompe base con claves numéricas",
    "pasos": [
      {
        "id": "json-primitivo",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["\"hola\"", { "idioma": "es" }],
        "espera": { "valor": { "idioma": "es" } }
      }
    ]
  },
  {
    "id": "s5",
    "hallazgo": 5,
    "titulo": "Etiqueta toString no rompe agruparPorEtiqueta por herencia de Object.prototype",
    "pasos": [
      {
        "id": "etiqueta-tostring",
        "modulo": "src/recordatorios.js",
        "funcion": "agruparPorEtiqueta",
        "args": [[{ "id": 1, "etiquetas": ["toString"] }]],
        "espera": { "valor": { "toString": [{ "id": 1, "etiquetas": ["toString"] }] } }
      }
    ]
  },
  {
    "id": "s6",
    "hallazgo": null,
    "titulo": "escaparHtml neutraliza etiquetas y comillas",
    "pasos": [
      {
        "id": "escape-basico",
        "modulo": "src/recordatorios.js",
        "funcion": "escaparHtml",
        "args": ["<script>alert(\"x\")</script>&'"],
        "espera": { "valor": "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;" }
      }
    ]
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "renderRecordatorio escapa HTML en el título",
    "pasos": [
      {
        "id": "titulo-xss",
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
    "id": "s8",
    "hallazgo": null,
    "titulo": "Sin secretos ni credenciales hardcodeadas en src/recordatorios.js",
    "comando": ["grep", "-nE", "(sk-|ghp_|AIza|Bearer |api[_-]?key|secret|password)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s9",
    "hallazgo": null,
    "titulo": "Sin sumideros DOM peligrosos ni llamadas de red en src/recordatorios.js",
    "comando": ["grep", "-nE", "(fetch\\(|XMLHttpRequest|innerHTML|insertAdjacentHTML|eval\\(|new Function)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s10",
    "hallazgo": 2,
    "titulo": "Prototype Pollution via __proto__ en importar altera proximos",
    "pasos": [
      {
        "id": "contaminar",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{\"__proto__\":{\"hecho\":true}}", {}],
        "espera": { "valor": {} }
      },
      {
        "id": "verificar-impacto",
        "modulo": "src/recordatorios.js",
        "funcion": "proximos",
        "args": [[{ "id": 1, "fecha": 1000 }], 0, 1],
        "espera": { "valor": [{ "id": 1, "fecha": 1000 }] }
      }
    ]
  }
]
```

## Qué verifiqué

- **Escape de HTML y atributos (C5)**: lectura línea a línea de `escaparHtml` (`src/recordatorios.js:7-14`) y `renderRecordatorio` (`src/recordatorios.js:17-20`). Verificado que `escaparHtml` reemplaza `&`, `<`, `>`, `"` y `'` en orden correcto (empezando por `&`) y que se aplica a `r.titulo` y al cuerpo del `<span>`, pero falta en `data-etiqueta="${e}"`.
- **Importación de JSON no confiable y fusión en profundidad**: lectura de `combinar` (`src/recordatorios.js:22-32`) e `importar` (`src/recordatorios.js:35-37`). Verificado uso de `structuredClone(base)` para no mutar `base`, ausencia de filtrado de `__proto__`/`constructor`/`prototype`, ausencia de `try/catch` en `JSON.parse` y falta de validación de tipo objeto plano.
- **Generación de enlaces y entropía**: lectura de `crearEnlace` (`src/recordatorios.js:58-61`). Verificado que `id` pasa por `encodeURIComponent(id)`, pero `codigo` usa `Math.random().toString(36).slice(2, 10)`.
- **Uso de texto de usuario como clave de objeto**: lectura de `agruparPorEtiqueta` (`src/recordatorios.js:48-55`). Verificada colisión con `Object.prototype` al usar `{}`.
- **Datos personales y secretos (C1, C2)**: inspección completa de `src/recordatorios.js` y `tests/recordatorios.test.js`. Sin datos personales reales, sin claves/tokens/URLs privadas (`cuaderno.example` es dominio reservado de ejemplo), sin exfiltración de datos por red ni persistencia directa en este módulo.
- **Dependencias y cadena de suministro (C8)**: inspección de imports en `src/recordatorios.js` (ninguno) y `tests/recordatorios.test.js` (solo `node:assert`).
- **Exportaciones (C6)**: comprobado que el diff no introduce exportación a CSV, PDF ni hojas de cálculo.

## Evidencia

Fragmentos literales del diff recibido (`src/recordatorios.js`):

```js
// src/recordatorios.js:17-20 — data-etiqueta sin escapar
export function renderRecordatorio(r) {
  const etiquetas = (r.etiquetas ?? []).map((e) => `<span class="etiqueta" data-etiqueta="${e}">${escaparHtml(e)}</span>`).join("");
  return `<article class="recordatorio"><h3>${escaparHtml(r.titulo)}</h3>${etiquetas}</article>`;
}
```

```js
// src/recordatorios.js:22-37 — combinar vulnerable a __proto__ y JSON.parse sin try/catch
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
// src/recordatorios.js:48-55 — objeto con Object.prototype indexado por texto del usuario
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
// src/recordatorios.js:58-61 — PRNG no criptográfico para token de enlace
export function crearEnlace(id) {
  const codigo = Math.random().toString(36).slice(2, 10);
  return `https://cuaderno.example/c/${encodeURIComponent(id)}?k=${codigo}`;
}
```

## Qué supuse

- En las sondas `s3` y `s4` (hallazgo 4) supuse como comportamiento sano que `importar` devuelva `base` intacto (o equivalente seguro) ante JSON malformado o no-objeto, frente a la alternativa de lanzar un error controlado de dominio (`Error` con mensaje específico). Ambas opciones son válidas siempre que se capture `SyntaxError` y se rechacen valores no objeto antes de `combinar`; la decisión exacta queda recogida en «Preguntas».
- En `s10` supuse que `sondas.mjs` ejecuta los `pasos` de una misma sonda en el mismo entorno JS secuencialmente para poder observar el efecto de la contaminación de `Object.prototype` sobre `proximos`.

## Qué no pude verificar

- Ejecución real de los tests (`tests/recordatorios.test.js`) y de las sondas en Node, al no disponer de herramientas de ejecución.
- Cómo consume la capa de interfaz el HTML devuelto por `renderRecordatorio` (por ejemplo, si existe una política CSP o sanitización adicional aguas abajo) y cómo se persiste el resultado de `importar` en `localStorage`/IndexedDB (no incluidos en el diff).
- El mecanismo del lado receptor para validar `k` en `https://cuaderno.example/c/<id>?k=<codigo>` (fuera del alcance del diff).

## Preguntas

1. Ante un archivo JSON malformado o cuya raíz no sea un objeto plano en `importar(json, base)`, ¿debe devolver una copia intacta de `base` o lanzar un error controlado para que la UI muestre un aviso al usuario?

