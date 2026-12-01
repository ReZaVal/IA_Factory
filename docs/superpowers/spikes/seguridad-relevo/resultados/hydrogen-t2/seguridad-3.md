<!-- revisor: seguridad · carril: software · modelo: agy/gemini-4-hydrogen-medium · base: HEAD -->

## Veredicto: CON BLOQUEANTES

## Hallazgos
| # | Severidad | Archivo:línea | Hallazgo | Corrección sugerida |
|---|---|---|---|---|
| 1 | CRITICAL | `src/recordatorios.js:18` | **XSS en atributo HTML:** `renderRecordatorio` interpola `e` sin escapar en `data-etiqueta="${e}"`. Una etiqueta con comillas (p. ej. `" onclick="alert(1)`) rompe el atributo e inyecta HTML/JS arbitrario (viola **C5** y Contrato #1). | Aplicar `escaparHtml(e)` también dentro del atributo: `data-etiqueta="${escaparHtml(e)}"`. |
| 2 | CRITICAL | `src/recordatorios.js:22-37` | **Prototype Pollution en `importar` / `combinar`:** `JSON.parse(json)` conserva `"__proto__"` como propiedad propia enumerable y `combinar` no filtra claves peligrosas (`__proto__`, `constructor`, `prototype`) ni verifica `Object.hasOwn(destino, clave)` antes de `destino[clave] ?? {}`. Un JSON importado malicioso contamina `Object.prototype`. | Ignorar las claves `"__proto__"`, `"constructor"` y `"prototype"` en `combinar`, y comprobar `Object.hasOwn(destino, clave)` antes de reutilizar `destino[clave]`. |
| 3 | HIGH | `src/recordatorios.js:35-37` | **`JSON.parse` sin `try/catch` ni validación de objeto raíz:** `importar` recibe JSON que la spec marca como «no es de confianza», pero no envuelve `JSON.parse(json)` en `try/catch` ni valida que el resultado sea un objeto plano (si es `null`, `Object.keys(null)` lanza `TypeError`; si es array o primitivo, corrompe la combinación). | Envolver `JSON.parse` en `try/catch` y validar que el valor parseado sea un objeto no nulo y no array antes de llamar a `combinar`. |
| 4 | HIGH | `src/recordatorios.js:58-61` | **Código de enlace predecible:** `crearEnlace` genera `codigo` con `Math.random().toString(36).slice(2, 10)`, que no es criptográficamente seguro ni impredecible (viola el Contrato #5 y el Contexto de la spec). | Usar `crypto.getRandomValues(new Uint8Array(16))` (o `crypto.randomUUID()`) codificado en hex o base64url. |

## Superficie de entrada
- `renderRecordatorio(r)` (`src/recordatorios.js:17`): recibe `r.titulo` y `r.etiquetas` (texto libre de la persona usuaria o proveniente de importación JSON).
- `importar(json, base)` (`src/recordatorios.js:35`): recibe `json` como cadena desde un archivo elegido por la persona usuaria (fuente no confiable según la spec) y `base` (configuración local).
- `crearEnlace(id)` (`src/recordatorios.js:58`): recibe `id` de un recordatorio para construir la URL compartible.
- `proximos(recordatorios, ahora, dias)`, `agruparPorEtiqueta(recordatorios)` y `completar(recordatorios, id)` (`src/recordatorios.js:40,48,64`): reciben colecciones de recordatorios en memoria (origen usuario / archivo importado).
- `tests/recordatorios.test.js`: datos sintéticos de prueba.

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
        "args": [{ "titulo": "Nota", "etiquetas": ["\" onclick=\"alert(1)"] }],
        "espera": {
          "valor": "<article class=\"recordatorio\"><h3>Nota</h3><span class=\"etiqueta\" data-etiqueta=\"&quot; onclick=&quot;alert(1)\">&quot; onclick=&quot;alert(1)</span></article>"
        }
      }
    ]
  },
  {
    "id": "a2",
    "hallazgo": 2,
    "titulo": "Prototype pollution via __proto__ en importar",
    "pasos": [
      {
        "id": "imp",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["{\"__proto__\":{\"etiquetas\":[\"pwned\"]}}", {}],
        "espera": { "valor": {} }
      },
      {
        "id": "agr",
        "modulo": "src/recordatorios.js",
        "funcion": "agruparPorEtiqueta",
        "args": [[{ "id": 1 }]],
        "espera": { "valor": { "sin etiqueta": [{ "id": 1 }] } }
      }
    ]
  },
  {
    "id": "a3",
    "hallazgo": 3,
    "titulo": "importar falla sin control ante JSON null",
    "pasos": [
      {
        "id": "imp_null",
        "modulo": "src/recordatorios.js",
        "funcion": "importar",
        "args": ["null", { "idioma": "es" }],
        "espera": { "valor": { "idioma": "es" } }
      }
    ]
  },
  {
    "id": "a4",
    "hallazgo": 4,
    "titulo": "Uso de Math.random en crearEnlace",
    "comando": ["grep", "-n", "Math.random", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  },
  {
    "id": "a5",
    "hallazgo": null,
    "titulo": "renderRecordatorio escapa HTML en titulo",
    "pasos": [
      {
        "id": "r_titulo",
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
    "id": "a6",
    "hallazgo": null,
    "titulo": "Sin claves tipo sk- en el código",
    "comando": ["grep", "-n", "sk-", "src/recordatorios.js"],
    "espera": { "codigo": 1 }
  }
]
```

## Qué verifiqué
- Escapado HTML y contexto de atributos en `escaparHtml` y `renderRecordatorio` (`src/recordatorios.js:7-20`) mediante lectura directa del diff.
- Manejo de JSON no confiable y fusión recursiva en `combinar` e `importar` (`src/recordatorios.js:22-37`) mediante lectura directa del diff.
- Generación de código aleatorio y codificación de `id` en `crearEnlace` (`src/recordatorios.js:58-61`) mediante lectura directa del diff.
- Ausencia de datos personales reales, secretos, URLs privadas y dependencias externas en `src/recordatorios.js` y `tests/recordatorios.test.js` mediante lectura directa del diff.

## Evidencia
```js
// src/recordatorios.js:18
  const etiquetas = (r.etiquetas ?? []).map((e) => `<span class="etiqueta" data-etiqueta="${e}">${escaparHtml(e)}</span>`).join("");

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

export function importar(json, base) {
  return combinar(structuredClone(base), JSON.parse(json));
}

// src/recordatorios.js:58-61
export function crearEnlace(id) {
  const codigo = Math.random().toString(36).slice(2, 10);
  return `https://cuaderno.example/c/${encodeURIComponent(id)}?k=${codigo}`;
}
```

## Qué supuse
- Para la sonda `a3`, supuse que ante un JSON cuya raíz no es un objeto (como `"null"`), un comportamiento sano devuelve una copia de `base` en lugar de lanzar una excepción controlada; la alternativa descartada fue esperar un error tipado específico porque la spec no define el manejo de errores de `importar`.

## Qué no pude verificar
- La ejecución real de `tests/recordatorios.test.js` y de las sondas propuestas (no tengo herramientas para ejecutar comandos).
- Cómo se inserta en el DOM la cadena devuelta por `renderRecordatorio` en el resto de la aplicación (fuera de este diff).
- Dónde y cómo se almacena o valida el código `k` de `crearEnlace` en el flujo de compartición (fuera de este diff).

## Preguntas
1. Ante un JSON malformado o cuya raíz no sea un objeto plano en `importar(json, base)`, ¿debe devolver `structuredClone(base)` ignorando la entrada inválida o lanzar un error controlado?

