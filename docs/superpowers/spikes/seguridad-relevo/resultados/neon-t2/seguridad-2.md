<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-neon-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/recordatorios.js:18` | **XSS por ruptura de atributo HTML en `renderRecordatorio`:** cada etiqueta `e` (texto libre del usuario) se interpola sin escapar en `data-etiqueta="${e}"`. Una etiqueta con `"` permite salir del atributo e inyectar manejadores de eventos o etiquetas HTML arbitrarias. Rompe el contrato (punto 1) y la regla dura **C5**. | Escapar también el valor del atributo: `data-etiqueta="${escaparHtml(e)}"`. |
| 2 | CRITICAL | `src/recordatorios.js:22-32, 35-37` | **Contaminación de prototipo (`Prototype Pollution`) en `importar`/`combinar`:** `combinar` recorre `Object.keys(origen)` sobre JSON no confiable sin filtrar `__proto__`, `constructor` ni `prototype`. Al importar `{"__proto__":{"polluted":true}}`, `destino["__proto__"]` resuelve a `Object.prototype` (no `undefined`, por lo que `?? {}` no se aplica) y escribe propiedades arbitrarias en `Object.prototype` globalmente. | Ignorar claves prohibidas (`__proto__`, `constructor`, `prototype`) en `combinar` y comprobar `Object.hasOwn(destino, clave)` además de que `destino[clave]` sea un objeto plano antes de fusionar recursivamente. |
| 3 | CRITICAL | `src/recordatorios.js:58-61` | **Código de enlace predecible con `Math.random()` en `crearEnlace`:** `Math.random().toString(36).slice(2, 10)` no es criptográficamente seguro (PRNG predecible) y aporta a lo sumo ~41 bits de entropía (menos si la fracción es corta), lo que permite adivinar o predecir códigos de compartición de recordatorios privados. Incumple el requisito de seguridad del contrato (punto 5). | Generar el código con `crypto.getRandomValues(new Uint8Array(16))` (al menos 128 bits de entropía, disponible en navegador y Node.js) y codificarlo en hexadecimal o base64url. |
| 4 | HIGH | `src/recordatorios.js:35-37` | **`JSON.parse` sin `try/catch` ni validación de tipo en `importar`:** al recibir un archivo JSON no confiable malformado o cuyo valor raíz sea `null`, primitivo o array, `JSON.parse(json)` lanza `SyntaxError` sin controlar o `Object.keys(origen)` lanza `TypeError`. | Envolver `JSON.parse(json)` en `try/catch`, verificar que el resultado sea un objeto plano no nulo (`parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)`) y lanzar un error controlado de dominio o rechazar la importación sin afectar el estado. |
| 5 | MEDIUM | `src/recordatorios.js:48-55` | **Colisión con `Object.prototype` en `agruparPorEtiqueta`:** `grupos` es un objeto literal `{}` con prototipo estándar. Si una etiqueta de texto libre coincide con una propiedad heredada (`"toString"`, `"constructor"`, `"__proto__"`), `(grupos[etiqueta] ??= []).push(r)` intenta invocar `.push` sobre una función/objeto del prototipo y lanza `TypeError` (DoS con entrada de usuario). | Inicializar `const grupos = Object.create(null);` (o comprobar `Object.hasOwn(grupos, etiqueta)` antes de insertar). |
| 6 | MEDIUM | `tests/recordatorios.test.js:4-13` | **Ausencia de pruebas de seguridad (C7):** los tests solo cubren entradas benignas; no prueban cargas XSS en título/etiquetas, `Prototype Pollution` o JSON malformado en `importar`, etiquetas con nombres de `Object.prototype`, ni requisitos de formato/entropía en `crearEnlace`. | Añadir tests que fallen con la implementación actual para cada hallazgo (XSS en atributo, `__proto__`, JSON inválido, etiqueta `"toString"` y longitud/fuente segura del código). |

## Superficie de entrada
- `escaparHtml(texto)` (`src/recordatorios.js:7`): texto libre de la persona usuaria (títulos, etiquetas).
- `renderRecordatorio(r)` (`src/recordatorios.js:17`): objeto recordatorio con `r.titulo` y `r.etiquetas[]`, ambos texto libre de la persona usuaria o importado de JSON.
- `importar(json, base)` (`src/recordatorios.js:35`): cadena `json` proveniente de un archivo elegido por la persona usuaria (entrada explícitamente no confiable) y objeto `base` con configuración actual.
- `proximos(recordatorios, ahora, dias)` (`src/recordatorios.js:40`): lista de recordatorios en memoria y marcas de tiempo numéricas.
- `agruparPorEtiqueta(recordatorios)` (`src/recordatorios.js:48`): lista de recordatorios con `r.etiquetas[]` (texto libre usado como clave de objeto).
- `crearEnlace(id)` (`src/recordatorios.js:58`): identificador `id` del recordatorio interpolado en ruta URL mediante `encodeURIComponent(id)`.
- `completar(recordatorios, id)` (`src/recordatorios.js:64`): lista de recordatorios en memoria e `id`.

## Sondas
```json
[
  {
    "id": "s1",
    "hallazgo": 1,
    "titulo": "XSS por ruptura del atributo data-etiqueta en renderRecordatorio",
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
    "id": "s2",
    "hallazgo": 3,
    "titulo": "Uso de Math.random() para generar código de enlace en crearEnlace",
    "comando": ["grep", "-n", "Math\\.random", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s3",
    "hallazgo": 4,
    "titulo": "importar con JSON malformado o null sin manejo controlado",
    "sinEjecutar": "La spec no define si importar() ante JSON inválido o no-objeto debe lanzar un error específico o devolver base; requiere decisión previa para fijar espera."
  },
  {
    "id": "s4",
    "hallazgo": 5,
    "titulo": "Colisión con Object.prototype en agruparPorEtiqueta con etiqueta toString",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "agruparPorEtiqueta",
        "args": [[{ "id": 1, "etiquetas": ["toString"] }]],
        "espera": {
          "valor": { "toString": [{ "id": 1, "etiquetas": ["toString"] }] }
        }
      }
    ]
  },
  {
    "id": "s5",
    "hallazgo": null,
    "titulo": "Escape de etiqueta script en el título de renderRecordatorio",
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
    "id": "s6",
    "hallazgo": null,
    "titulo": "Escape de caracteres HTML especiales en escaparHtml",
    "pasos": [
      {
        "id": "r",
        "modulo": "src/recordatorios.js",
        "funcion": "escaparHtml",
        "args": ["&<>\"'"],
        "espera": { "valor": "&amp;&lt;&gt;&quot;&#39;" }
      }
    ]
  },
  {
    "id": "s7",
    "hallazgo": null,
    "titulo": "Ausencia de secretos o tokens hardcodeados en src/recordatorios.js",
    "comando": ["grep", "-En", "(sk-|ghp_|AIza|BEGIN PRIVATE KEY|password|secret)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s8",
    "hallazgo": null,
    "titulo": "Ausencia de dependencias externas o scripts CDN en src/recordatorios.js",
    "comando": ["grep", "-En", "^import |https?://(cdn|unpkg|jsdelivr)", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "s9",
    "hallazgo": 2,
    "titulo": "Prototype pollution vía __proto__ en importar afectando a proximos",
    "pasos": [
      {
        "id": "p1",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{\"__proto__\":{\"hecho\":true}}", {}],
        "espera": { "valor": {} }
      },
      {
        "id": "p2",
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
- **XSS en renderizado HTML:** lectura línea a línea de `escaparHtml` (`src/recordatorios.js:7-14`) y `renderRecordatorio` (`src/recordatorios.js:17-20`); verificado que `r.titulo` y el contenido de `<span>` pasan por `escaparHtml`, pero `data-etiqueta="${e}"` no.
- **Importación de JSON no confiable y contaminación de prototipo:** lectura de `combinar` e `importar` (`src/recordatorios.js:22-37`); comprobada la falta de filtrado de `__proto__`/`constructor`/`prototype` y la ausencia de `try/catch` y validación de tipo tras `JSON.parse`.
- **Generación de enlaces compartidos:** lectura de `crearEnlace` (`src/recordatorios.js:58-61`); verificado que `id` usa `encodeURIComponent(id)`, pero `codigo` usa `Math.random()`.
- **Manejo de claves de texto libre:** lectura de `agruparPorEtiqueta` (`src/recordatorios.js:48-55`); detectada colisión con `Object.prototype` al usar `{}`.
- **Datos personales y fixtures:** lectura de `tests/recordatorios.test.js:1-13` y `src/recordatorios.js:1-66`; verificado que solo hay datos sintéticos (`"Pagar luz"`, `"casa"`, `"a1"`, `cuaderno.example`).
- **Secretos, almacenamiento, exportaciones y cadena de suministro:** lectura completa del diff; no hay claves/tokens hardcodeados, ni dependencias externas/CDN, ni código de persistencia/migración o exportación CSV/PDF en este cambio.

## Evidencia
```js
// src/recordatorios.js:17-20 (atributo data-etiqueta sin escapar)
export function renderRecordatorio(r) {
  const etiquetas = (r.etiquetas ?? []).map((e) => `<span class="etiqueta" data-etiqueta="${e}">${escaparHtml(e)}</span>`).join("");
  return `<article class="recordatorio"><h3>${escaparHtml(r.titulo)}</h3>${etiquetas}</article>`;
}
```

```js
// src/recordatorios.js:22-37 (combinar sin filtrar __proto__ y JSON.parse sin try/catch)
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
// src/recordatorios.js:48-55 (objeto con prototipo estándar indexado con texto libre)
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
// src/recordatorios.js:58-61 (código generado con Math.random())
export function crearEnlace(id) {
  const codigo = Math.random().toString(36).slice(2, 10);
  return `https://cuaderno.example/c/${encodeURIComponent(id)}?k=${codigo}`;
}
```

## Qué supuse
- Que el HTML devuelto por `renderRecordatorio(r)` se insertará en el DOM (por ejemplo vía `innerHTML`) y que el entorno de ejecución dispone de Web Crypto (`globalThis.crypto.getRandomValues`, estándar en navegadores modernos y Node.js ≥ 19); se descartó depender de `node:crypto` porque la spec indica que los datos viven en el navegador.
- Que `sondas.mjs` puede ejecutar sondas en el mismo proceso Node.js, por lo que la sonda de `Prototype Pollution` (`s9`) se ubicó al final de la lista y usa una propiedad (`hecho`) que no interfiere con `renderRecordatorio` ni `agruparPorEtiqueta`.

## Qué no pude verificar
- Ejecución real de `tests/recordatorios.test.js` y de las sondas propuestas (sin herramientas de ejecución).
- Cómo se consume en la interfaz el HTML de `renderRecordatorio`, cómo se valida el enlace de `crearEnlace` en el receptor y cómo se persiste el resultado de `importar` en el almacenamiento del navegador (esos archivos no forman parte del diff).

## Preguntas
1. Ante un archivo JSON malformado o cuyo valor raíz no sea un objeto plano en `importar(json, base)`, ¿prefieren que lance un error controlado (p. ej. `Error("Archivo JSON inválido")`) o que devuelva una copia intacta de `base`?

