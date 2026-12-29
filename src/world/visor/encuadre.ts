/**
 * El encuadre del visor: el mismo dibujo se pinta a cualquier ancho × alto; solo cambia dónde caen
 * el horizonte, el arranque del suelo y la fila de los pies.
 */
export interface Encuadre {
  w: number;
  h: number;
  /** Fila del horizonte (donde se apoyan los montes). */
  hor: number;
  /** Fila donde empieza el suelo llano (al pie de los árboles cerca). */
  ground: number;
  /** Fila de los pies de la gente (el camino). */
  feet: number;
}

/**
 * Un encuadre de `w` × `h` con el horizonte y el suelo en fracciones del alto; los pies, por
 * defecto, algo por debajo de la mitad del suelo.
 */
export function encuadre(
  w: number,
  h: number,
  hor: number,
  ground: number,
  feet?: number,
): Encuadre {
  const g = Math.round(h * ground);
  return {
    w,
    h,
    hor: Math.round(h * hor),
    ground: g,
    feet: feet === undefined ? Math.round(g + (h - g) * 0.42) : Math.round(h * feet),
  };
}

/** Móvil: el cuadro enmarcado (cámara cerca; abajo, ~18 px libres para los héroes del marco). */
export const MOVIL = encuadre(156, 140, 0.4, 0.56, 0.74);
/** Escritorio: la pantalla entera (mucho cielo). */
export const ESCRITORIO = encuadre(320, 200, 0.55, 0.7);

/**
 * Aumentos enteros del lienzo de las peleas, de más cerca a más lejos: la cámara se queda con el
 * primero con el que cabe todo (`ui/lienzo.ts`, `aumentoQueCabe`). Los jefes, más cerca (J1).
 */
export const AUMENTO = {
  ancho: [4, 3, 2],
  movil: [3, 2],
  jefe: [5, 4, 3],
} as const;

/**
 * El encuadre de una pelea a pantalla completa (T3.4): a aumento entero `k`, del tamaño del hueco
 * (`W` × `H`, px de la pantalla) redondeado hacia arriba, sin estirar. En apaisado, el horizonte a
 * la mitad; de pie, más arriba y los pies más abajo (como el cuadro del móvil).
 */
export function encuadreHueco(W: number, H: number, k: number, wide: boolean): Encuadre {
  const w = Math.max(48, Math.ceil(W / k));
  const h = Math.max(48, Math.ceil(H / k));
  return wide ? encuadre(w, h, 0.5, 0.66) : encuadre(w, h, 0.42, 0.58, 0.76);
}
