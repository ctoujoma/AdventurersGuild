/**
 * El color del Poder: un solo degradado, de amarillo a rojo y de rojo a violeta (usuario, 29 dic).
 * Medido con héroes de su nivel bien equipados: ~85 a nivel 1, ~235 a nivel 11 y ~415 a nivel 20.
 */
const BAJO = 60;
const MEDIO = 230;
const ALTO = 420;

/** Dónde cae en la escala: 0 amarillo, 1 rojo, 2 violeta. */
export function tonoPoder(n: number): number {
  const k = n < MEDIO ? (n - BAJO) / (MEDIO - BAJO) : 1 + (n - MEDIO) / (ALTO - MEDIO);
  return Math.max(0, Math.min(2, k));
}

/** Su etiqueta: el tramo (`.poder-tag` mezcla los dos colores), cuánto lleva del segundo y la letra. */
export function colorPoder(n: number): { alto: boolean; parte: string; oscura: boolean } {
  const k = tonoPoder(n);
  const alto = k >= 1;
  // La letra, en tinta sobre lo claro y en blanco sobre lo oscuro.
  return { alto, parte: `${Math.round((alto ? k - 1 : k) * 100)}%`, oscura: k < 0.75 };
}
