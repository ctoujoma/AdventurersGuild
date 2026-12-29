/**
 * Los de guardia: en la puerta (en el recibidor, dan la alarma y cierran el paso), en la cámara
 * del tesoro (patrullan dentro, se echan encima del ladrón y son la última defensa en un asalto) o
 * en el balcón del recibidor de dos alturas (con Beta: uno que pegue de lejos, que en el asalto
 * tira al patio desde arriba).
 */
import { DOOR_GUARDS, MAX_GUARDS } from './balance';
import { ARMAS, armaDe } from './armas';
import { isBeta } from './motor/beta';
import { active } from './rooms';
import type { GameState, Hero } from './model';
import { vaultOf } from './vault';
import { t } from '../textos';
import { isLight } from './health';

export type Post = 'puerta' | 'tesoro' | 'balcon';

/** Su puesto (con la Beta apagada no hay balcón: el que estaba en él, en la puerta). */
export const postOf = (h: Pick<Hero, 'post'>): Post =>
  h.post === 'balcon' && !isBeta() ? 'puerta' : (h.post ?? 'puerta');

/** Los tres puestos, en el orden en que se enseñan. */
export const POSTS: readonly Post[] = ['puerta', 'balcon', 'tesoro'];

/** Si hay balcón (el recibidor de dos alturas), con Beta. */
export const hayBalcon = (s: Pick<GameState, 'building'>): boolean =>
  isBeta() &&
  s.building.rooms.some(
    (r) => r.type === 'recibidor' && active(r).level > 0 && (r.works?.from ?? r).h >= 2,
  );

/** Si pega de lejos con lo que lleva (arco, báculo o varita): puede ir al balcón. */
export const pegaDeLejos = (h: Parameters<typeof armaDe>[0] & Pick<Hero, 'worn'>): boolean =>
  !!ARMAS[armaDe(h, h.worn?.arma).arma].lejos;

/** Los de guardia en casa en ese puesto (en el orden de la lista de héroes). */
export const guardsAt = (s: GameState, post: Post): Hero[] =>
  s.heroes.filter((h) => h.status === 'ok' && h.guard && postOf(h) === post);

/** Cuántos caben en un puesto: en la puerta, según el nivel del recibidor; en la cámara, dos; en el balcón, uno. */
export function guardSlots(s: Pick<GameState, 'building'>, post: Post): number {
  if (post === 'tesoro') return MAX_GUARDS;
  if (post === 'balcon') return hayBalcon(s) ? 1 : 0;
  const door = s.building.rooms.find((r) => r.type === 'recibidor');
  const lvl = door ? active(door).level : 0;
  return DOOR_GUARDS[lvl] ?? DOOR_GUARDS.at(-1)!;
}

export const postFull = (s: GameState, post: Post) =>
  guardsAt(s, post).length >= guardSlots(s, post);

/** Por qué no se puede poner a nadie más en ese puesto (o null). */
/** Por qué este héroe no puede hacer guardia en `post` (herido leve, o el puesto). */
export function guardIssue(s: GameState, h: Hero, post: Post): string | null {
  if (isLight(h)) return t('guardia.herido', { heroe: h.name, sexo: h.sex });
  const why = postIssue(s, post);
  if (why) return why;
  if (post === 'balcon' && !pegaDeLejos(h)) return t('guardia.de_cerca', { heroe: h.name });
  return null;
}

export function postIssue(s: GameState, post: Post): string | null {
  if (post === 'tesoro' && !vaultOf(s)) return t('guardia.sin_camara');
  if (post === 'balcon' && !hayBalcon(s)) return t('guardia.sin_balcon');
  if (post === 'balcon' && postFull(s, post)) return t('guardia.lleno_balcon');
  if (postFull(s, post))
    return t(post === 'tesoro' ? 'guardia.llena_camara' : 'guardia.llena_puerta', {
      n: guardSlots(s, post),
    });
  return null;
}
