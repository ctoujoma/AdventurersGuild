/**
 * Los textos de especiales, reacciones y maestrías con sus **segundos de verdad** (usuario, 25 de
 * diciembre): salen de las cifras del motor, que van en el reloj de la pelea (`RITMO` veces más
 * lento). Así, si una cifra cambia, su texto también. En los YAML, los huecos: `{s}` (lo que dura) y
 * `{escudo}` (lo que dura con escudo).
 */
import { MEJORA } from '../core/arboles';
import {
  ATAQUES,
  RESPUESTA,
  type AtaqueDef,
  type AtaqueId,
  type RespuestaId,
} from '../core/clases';
import { RITMO } from '../core/combat';
import { EFECTOS, type EfectoId } from '../core/maestrias';
import { numero, t } from '../textos';

/** Segundos del reloj de la pelea, en segundos de verdad: a medios si son pocos; si no, enteros. */
export function segundos(s: number): string {
  const r = s * RITMO;
  return numero(r < 3 ? Math.round(r * 2) / 2 : Math.round(r));
}

/** Lo que dura lo que hace una reacción (s del reloj de la pelea). */
const DURA: Partial<Record<RespuestaId, number>> = {
  paso_atras: RESPUESTA.pasoAtras,
  desviar: RESPUESTA.desvia,
  muro: RESPUESTA.provoca,
  cuerpo_tierra: RESPUESTA.agachaS,
  antidoto: RESPUESTA.inmune,
  hierbas: RESPUESTA.hierbasS,
  sudor_frio: RESPUESTA.furorS,
  romper: RESPUESTA.aturde,
  contrahechizo: RESPUESTA.devuelveMax,
  escapista: RESPUESTA.oculto,
  liberar: RESPUESTA.inmune,
  arremeter: RESPUESTA.aturde,
  tiro_certero: RESPUESTA.markFor,
  silencio: RESPUESTA.silencio,
  muro_llamas: RESPUESTA.llamasS,
};

/** Qué hace un especial. */
export function textoAtaque(id: AtaqueId): string {
  const k: AtaqueDef = ATAQUES[id];
  const s = k.provoca ?? (k.marca ? RESPUESTA.markFor : (k.lasts ?? k.ciega ?? k.stun ?? 0));
  return t(`peleas.ataques.${id}`, {
    s: segundos(s),
    escudo: segundos(k.stunEscudo ?? 0),
  });
}

/** Qué hace una reacción. */
export const textoRespuesta = (id: RespuestaId): string =>
  t(`peleas.respuestas.${id}.texto`, { s: segundos(DURA[id] ?? 0) });

/** Qué hace el efecto propio de una maestría. */
export const textoEfecto = (id: EfectoId, arma: string): string =>
  t(`peleas.maestrias.${id}.texto`, { arma, s: segundos(EFECTOS[id].s ?? 0) });

/** Qué da la mejora de una habilidad (`nombre`). */
export const textoMejora = (nombre: string): string =>
  t('ficha.habilidades.mejora_texto', {
    nombre,
    mas: Math.round((MEJORA.cifra - 1) * 100),
    s: segundos(MEJORA.recarga),
  });
