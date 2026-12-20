/**
 * Lo que comparten las pestañas del Campo de pruebas (`CampoPruebas.tsx`, `CampoMuneco.tsx`,
 * `CampoEfectos.tsx`): los rumbos, las horas y los enemigos de cada rumbo (de los datos del
 * juego: los nuevos salen solos).
 */
import { EXP_FOE_COUNT } from '../core/expedition';
import type { Heading } from '../core/model';
import { hasGuardian2 } from '../data/rivales';
import { t } from '../textos';

export const RUMBOS: readonly Heading[] = ['bosque', 'sierra', 'marismas', 'ruinas'];

/** Las horas que se pueden elegir (la del visor: de 0 a 24). */
export const HORAS: readonly [string, number][] = [
  ['madrugada', 3],
  ['alba', 6.5],
  ['manana', 9.5],
  ['mediodia', 13],
  ['tarde', 17.5],
  ['ocaso', 20.3],
  ['noche', 23],
];

/** Las velocidades de la cámara lenta. */
export const VELOCIDADES = [0.25, 0.5, 1] as const;
export const velocidadTexto = (v: number) => (v === 1 ? '1' : v === 0.5 ? '½' : '¼');

/** Los enemigos de un rumbo: los de siempre y sus guardianes (índices con `g`). */
export function enemigosDe(h: Heading): { id: string; nombre: string }[] {
  const n = EXP_FOE_COUNT[h].length;
  const normales = Array.from({ length: n }, (_, i) => ({
    id: String(i),
    nombre: t(`expediciones.enemigos.${h}.${i}`),
  }));
  const guardianes = [0, ...(hasGuardian2(h) ? [1] : [])].map((g) => ({
    id: `g${g}`,
    nombre: t('campo.pelea.guardian', {
      nombre: t(g ? `expediciones.guardianes.${h}_2` : `expediciones.guardianes.${h}`),
    }),
  }));
  return [...normales, ...guardianes];
}
