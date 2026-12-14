/**
 * Las cuentas de la formación (T4.4, maquetas de F4, láminas a y b), para la hoja de salida
 * (`Formacion.tsx`) y la pausa del principio de la pelea (`BossFight.tsx`): mover a uno de fila
 * (hasta `POR_LINEA` por fila; el cobarde, fijo detrás) y lo que se le dice al jugador.
 */
import { POR_LINEA, menosGolpesDetras, type Fila } from '../core/filas';
import { t } from '../textos';

/** Lo que hace falta saber de cada uno para la formación. */
export interface EnFila {
  id: string;
  nombre: string;
  /** Pega cuerpo a cuerpo (sale, pega y vuelve). */
  cerca: boolean;
  /** Su ritmo (s entre golpe y golpe), para el −% de ir detrás. */
  every: number;
  /** El cobarde: siempre detrás. */
  fijo: boolean;
}

/** El −% de golpes de un cuerpo a cuerpo detrás (R1), redondeado. */
export const pctDetras = (every: number): number => Math.round(menosGolpesDetras(every) * 100);

/**
 * Pasa a `id` a la fila `fila`: la formación nueva o, si no se puede, por qué (el cobarde, o la
 * fila ya llena).
 */
export function mover(
  f: Readonly<Record<string, Fila>>,
  quien: EnFila,
  fila: Fila,
): { f: Record<string, Fila> } | { why: string } {
  if (f[quien.id] === fila) return { f: { ...f } };
  if (quien.fijo) return { why: t('peleas.formacion.aviso_cobarde', { nombre: quien.nombre }) };
  const llenos = Object.entries(f).filter(([id, v]) => v === fila && id !== quien.id).length;
  if (llenos >= POR_LINEA) return { why: t('peleas.formacion.llena', { n: POR_LINEA }) };
  return { f: { ...f, [quien.id]: fila } };
}

/** El aviso de lo que cambia al ponerlo en `fila`: el título y el texto. */
export function avisoFila(quien: EnFila, fila: Fila): { titulo: string; texto: string } {
  const titulo = t('peleas.formacion.aviso_titulo', { nombre: quien.nombre, fila });
  const key =
    fila === 'detras'
      ? quien.cerca
        ? 'aviso_detras_cerca'
        : 'aviso_detras_lejos'
      : quien.cerca
        ? 'aviso_delante_cerca'
        : 'aviso_delante_lejos';
  return { titulo, texto: t(`peleas.formacion.${key}`, { pct: pctDetras(quien.every) }) };
}

/** La línea de su tarjeta en la hoja: qué hace desde ahí. */
export function lineaTarjeta(
  quien: EnFila,
  fila: Fila,
  clase: string,
): { texto: string; sale?: string } {
  if (quien.fijo)
    return {
      texto: t('peleas.formacion.cobarde'),
      ...(quien.cerca ? { sale: t('peleas.formacion.sale', { pct: pctDetras(quien.every) }) } : {}),
    };
  if (fila === 'detras')
    return quien.cerca
      ? { texto: clase, sale: t('peleas.formacion.sale', { pct: pctDetras(quien.every) }) }
      : { texto: t('peleas.formacion.tira', { clase }) };
  return { texto: quien.cerca ? clase : t('peleas.formacion.cargas', { clase }) };
}

/** La fila cuya línea queda más cerca de `x` (las dos líneas, por su x). */
export const filaMasCerca = (x: number, delante: number, detras: number): Fila =>
  Math.abs(x - delante) <= Math.abs(x - detras) ? 'delante' : 'detras';
