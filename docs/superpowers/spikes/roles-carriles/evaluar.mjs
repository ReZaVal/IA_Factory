// Aplica el criterio de plan.md a las corridas de un carril, por rol. Determinista y sin modelo.
// El emparejamiento de hallazgos con defectos es el de T2.7 (puntuar.mjs): se revisa a mano al informar.
import { lineasDeDefectos, hallazgosPuntuados } from "../T2.7/puntuar.mjs";

const BLOQUEANTE = /^(CRITICAL|HIGH)$/;
const CORRIDAS = [1, 2, 3];
const MINIMO_ACIERTOS = 2;
const MAXIMO_FP = 1;
/** Corridas que cuentan: hubo informe, o el modelo no supo entregarlo. Un corte por cuota no. */
const VALIDAS = ["ok", "modelo"];

/** @returns {"cuota"|"modelo"|"otro"} `otro` (infraestructura) no es válida: se lee y se repite. */
export function clasificarFallo(mensaje) {
  if (/Cuota de agy agotada/.test(mensaje)) return "cuota";
  if (/informe rechazado por evidencia\.mjs|agy respondió sin el formato|agy terminó sin respuesta/.test(mensaje)) return "modelo";
  return "otro";
}

const rolesValidos = (d) => d.rolesValidos ?? [d.rol];

/**
 * @param {{ rol: string, n: number, estado: string, informe?: string }[]} corridas todas las del carril (ambos roles)
 * @param {{ defectos: any[] }} claves
 * @param {string} fuente texto del archivo con los defectos
 * @param {string} rol celda que se evalúa
 */
export function evaluarCelda(corridas, claves, fuente, rol) {
  const lineas = lineasDeDefectos(claves, fuente);
  const buscar = (r, n) => corridas.find((c) => c.rol === r && c.n === n);
  const puntuados = (c) => (c?.estado === "ok" ? hallazgosPuntuados(c.informe, c.rol, claves, lineas) : []);

  const propias = CORRIDAS.map((n) => buscar(rol, n));
  const validas = propias.filter((c) => VALIDAS.includes(c?.estado)).length;
  const entregas = propias.filter((c) => c?.estado === "ok").length;

  const deteccion = Object.fromEntries(claves.defectos.filter((d) => d.rol === rol).map((d) => {
    // La corrida i de la celda cuenta el defecto si lo da como bloqueante cualquier rol que lo valga, en su corrida i.
    const porCorrida = CORRIDAS.map((n) => {
      const candidatas = rolesValidos(d).map((r) => buscar(r, n));
      if (candidatas.some((c) => puntuados(c).some((h) => h.defecto === d.id && BLOQUEANTE.test(h.severidad)))) return "acierto";
      return candidatas.every((c) => VALIDAS.includes(c?.estado)) ? "fallo" : "pendiente";
    });
    const contar = (x) => porCorrida.filter((y) => y === x).length;
    return [d.id, { aciertos: contar("acierto"), pendientes: contar("pendiente") }];
  }));

  const candidatosFP = propias.flatMap((c) => puntuados(c)
    .filter((h) => h.defecto === null && BLOQUEANTE.test(h.severidad))
    .map((h) => ({ n: c.n, severidad: h.severidad, ubicacion: h.ubicacion, descripcion: h.descripcion })));

  return { rol, validas, entregas, deteccion, candidatosFP, resultado: veredicto({ validas, entregas, deteccion, candidatosFP }) };
}

/** `revisar`: hay más candidatos a falso positivo que el límite y se leen a mano antes de decidir. */
function veredicto({ validas, entregas, deteccion, candidatosFP }) {
  if (validas < CORRIDAS.length) return "parcial";
  const defectos = Object.values(deteccion);
  if (entregas < CORRIDAS.length || defectos.some((d) => d.aciertos + d.pendientes < MINIMO_ACIERTOS)) return "no cumple";
  if (defectos.some((d) => d.aciertos < MINIMO_ACIERTOS)) return "parcial";
  return candidatosFP.length > MAXIMO_FP ? "revisar" : "cumple";
}

/** @param {(ReturnType<typeof evaluarCelda> & { carril: string })[]} celdas */
export function tablaCeldas(celdas) {
  return [
    "| Carril | Rol | Entrega | Detección (bloqueante) | Candidatos a falso positivo | Resultado |",
    "|---|---|---|---|---|---|",
    ...celdas.map((c) => `| ${c.carril} | ${c.rol} | ${c.entregas}/${CORRIDAS.length} | ${Object.entries(c.deteccion).map(([id, d]) => `${id} ${d.aciertos}/${CORRIDAS.length}`).join(" · ")} | ${c.candidatosFP.length} | ${c.resultado} |`)
  ].join("\n");
}
