// Lectura de todo lo que entra al prompt de un revisor externo (learn.md L20). `forbiddenPaths` mira el
// nombre de la ruta; un enlace con nombre inocente puede apuntar a `.env.local`, a `local_privado/` o fuera
// del repo. Por eso ningún tramo de la ruta puede ser un enlace simbólico.
import { lstat, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * `lstat` de cada tramo de `rel` bajo `root`; null si no existe. Falla ante un enlace simbólico.
 * @param {string} root
 * @param {string} rel ruta relativa a `root`
 */
export async function estadoSinEnlaces(root, rel) {
  let actual = root;
  let info = null;
  for (const tramo of rel.split(/[\\/]/).filter(Boolean)) {
    actual = path.join(actual, tramo);
    try {
      info = await lstat(actual);
    } catch (err) {
      if (err.code === "ENOENT") return null;
      throw err;
    }
    if (info.isSymbolicLink()) throw new Error(`${path.relative(root, actual)} es un enlace simbólico: no se envía al revisor (quítalo o reemplázalo por el archivo)`);
  }
  return info;
}

/** Texto de `rel`, o null si no existe o no es un archivo. @param {string} root @param {string} rel */
export const leerSinEnlaces = async (root, rel) => ((await estadoSinEnlaces(root, rel))?.isFile() ? readFile(path.join(root, rel), "utf8") : null);
