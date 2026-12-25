/**
 * El Muñeco del Campo de pruebas (solo con Beta; `ui/CampoMuneco.tsx`): dos en la escena del visor
 * (su lugar y su hora, con su luz) y una cosa que se repite en bucle.
 *
 * - **Un héroe al muñeco:** el héroe lanza su ataque al enemigo, que no muere (su gesto y su efecto,
 *   los de la pelea: hoy van por el arma de la clase, `gente.ts`; los de cada ataque, en R3c).
 * - **Un enemigo a tu héroe:** el enemigo avisa (la telegrafía de la pelea, en el suelo) y suelta su
 *   movimiento (`golpeFx`, como en la pelea). Si la reacción llega a tiempo y es de su color, el
 *   movimiento se rompe y el enemigo queda aturdido, como en el motor.
 */
import { fightSprites, FEET_Y, HAND, type FightPose } from '../../art/heroes/hero';
import type { PixelBuffer } from '../../art/pixel';
import type { FoePose } from '../../art/foes';
import type { MoveDef, MoveUse } from '../../core/movimientos';
import type { AtaqueId } from '../../core/clases';
import type { ClassId } from '../../core/party';
import { WEAPONS } from '../weapons';
import { MANO_DE_CLASE } from '../armaMano';
import type { Body } from '../intenciones';
import type { Visor } from './escena';
import { escenaDe, type VistaGaleria } from './galeria';
import { foeFrame, foesOf, heroOf, SWING } from './gente';
import { golpeFx, type Escena } from './jefe-vivo';
import { iluminar, lucesDe } from './luces';
import { tintColor } from './luz';
import { put, putRot, tinted, luzKey } from './pintar';
import { drawFxGlow, drawFxScene, type Fx } from './vfx';
import type { Spr } from './vfx-util';

/** El enemigo del rumbo: su índice o, con `guardian`, el del guardián. */
export interface EnemigoMuneco {
  idx: number;
  guardian?: boolean;
}

/** Lo que se lanza en el Muñeco. */
export type LanceMuneco =
  | { lado: 'heroe'; cls: ClassId; ataque: AtaqueId }
  | {
      lado: 'enemigo';
      cls: ClassId;
      move: MoveDef & MoveUse;
      /** Cuándo (s del bucle) llegó la reacción buena: rompe el movimiento. */
      parada?: number;
      /** Cuándo pulsó la reacción, buena o no (el gesto del héroe). */
      pulsada?: number;
    };

/** Los ataques que van a los suyos (no al muñeco). */
const A_LOS_SUYOS: ReadonlySet<AtaqueId> = new Set(['curar', 'bendicion', 'barrera']);

/** El bucle: un respiro, lo que avisa (el enemigo) o el gesto (el héroe), y lo que deja. */
export function cicloMuneco(l: LanceMuneco): { pre: number; warn: number; dur: number } {
  if (l.lado === 'heroe') return { pre: 0.4, warn: 0, dur: 2 };
  return { pre: 1, warn: l.move.warn, dur: 1 + l.move.warn + 2.2 };
}

/** Lo que va de 0 a 1 (fuera, sin cortar: los efectos lo miran). */
const at = (s: number, t0: number, d: number) => (s - t0) / d;

/** La pose del gesto del héroe, con `p` lo que va (0–1). */
function gesto(p: number, cls: ClassId): FightPose {
  if (p < 0 || p >= 0.58) return 'ready';
  if (p < 0.27) return 'windup';
  return cls === 'picaro' ? 'thrust' : cls === 'mago' ? 'up' : 'strike';
}

/**
 * Pinta el Muñeco en `s` segundos del bucle (`time`, el reloj de la escena). `suelo`: la
 * telegrafía mientras el enemigo avisa (quien llama la pinta con las piezas de la pelea), con los
 * dos cuerpos y lo que va de cuenta (0–1).
 */
export function drawMuneco(
  visor: Visor,
  l: LanceMuneco,
  enemigo: EnemigoMuneco,
  v: VistaGaleria,
  s: number,
  time: number,
  suelo?: (b: PixelBuffer, cuerpos: { heroe: Body; enemigo: Body }, prog: number) => void,
): PixelBuffer {
  const m = {
    ...escenaDe(v),
    rival: {
      heading: v.heading,
      idx: enemigo.idx,
      ...(enemigo.guardian ? { guardian: true } : {}),
    },
  };
  const b = visor.frame(m, time, { hour: v.hour });
  const e = visor.e;
  const luz = visor.luz(m, { hour: v.hour });
  const lk = luzKey(luz);
  const floor = e.feet;
  const dir = 1;
  const c = cicloMuneco(l);
  const hx = Math.round(e.w * 0.36);
  const fx = Math.round(e.w * 0.66);
  const foe = foesOf({ ...m, mode: 'fight' })[0]!;

  // Qué hace cada uno ahora.
  let hp: FightPose = 'ready';
  let fp: FoePose = 'idle';
  let golpe = 0;
  let avisa = -1;
  if (l.lado === 'heroe') {
    const p = at(s, c.pre, 1);
    hp = gesto(p, l.cls);
    if (p >= 0.4 && p < 0.75 && !A_LOS_SUYOS.has(l.ataque)) fp = 'hurt';
  } else {
    const suelta = c.pre + c.warn;
    if (l.parada !== undefined && s >= l.parada) fp = s < l.parada + 0.9 ? 'hurt' : 'idle';
    else if (s >= c.pre && s < suelta) {
      fp = 'windup';
      avisa = at(s, c.pre, c.warn);
    } else if (s >= suelta && s < suelta + 0.4) fp = 'strike';
    if (l.pulsada !== undefined && s >= l.pulsada && s < l.pulsada + 0.35) hp = 'strike';
    golpe = s - suelta;
  }

  // Los dos, en su sitio (el enemigo, de cara al héroe).
  const fimg = tinted(foeFrame(foe, fp, 0, time), luz, lk);
  const fy = fimg.h - 1;
  const h = heroOf({
    id: `muneco-${l.cls}`,
    name: '',
    seed: `muneco-${l.cls}`,
    cls: l.cls,
    sex: 'f',
    fate: 'ok',
  });
  const himg = tinted(fightSprites(h.look, h.enMano)[hp], luz, lk);
  const heroe: Spr = { img: himg, x: hx, feet: floor, fx: 9, fy: FEET_Y };
  const ene: Spr = { img: fimg, x: fx, feet: floor, fx: foe.foot, fy, left: true };
  if (avisa >= 0 && suelo)
    suelo(
      b,
      {
        heroe: { id: 'h', x: hx, feet: floor, top: floor - FEET_Y + 4, half: 6 },
        enemigo: {
          id: 'e',
          x: fx,
          feet: floor,
          top: floor - fimg.h,
          half: Math.max(6, foe.span >> 1),
        },
      },
      avisa,
    );
  put(b, fimg, fx, floor, foe.foot, fy, true);
  put(b, himg, hx, floor, 9, FEET_Y, false);
  const wid = MANO_DE_CLASE[l.cls] ?? 'espada';
  const wp = WEAPONS[wid];
  const hd = HAND[hp];
  putRot(
    b,
    wp.img,
    hx + dir * (hd.x - 9),
    floor - FEET_Y + hd.y,
    wp.px,
    wp.py,
    wid === 'arco' ? 0 : SWING[hp],
    false,
    (col) => tintColor(col, luz),
  );

  // Los efectos.
  const fxs: Fx[] = [];
  const near = fx - dir * Math.round(foe.span / 2);
  const y = floor - Math.min(14, foe.chest + 2);
  if (l.lado === 'heroe') {
    const p = at(s, c.pre, 1);
    if (A_LOS_SUYOS.has(l.ataque)) {
      fxs.push({ k: 'charge', x: hx, y: floor - 16, a: at(p, 0.1, 0.5) });
    } else {
      if (wid === 'baston')
        fxs.push({ k: 'charge', x: hx - dir * 7, y: floor - 15, a: at(p, 0.04, 0.2) });
      if (wid === 'arco' || wid === 'baston')
        fxs.push({
          k: 'bolt',
          what: wid === 'arco' ? 'flecha' : 'orbe',
          x0: hx + dir * 7,
          x1: near + dir * 2,
          y,
          a: wid === 'arco' ? at(p, 0.18, 0.14) : at(p, 0.22, 0.1),
        });
      else
        fxs.push({
          k: 'slash',
          x: near - dir * 7,
          y: floor - foe.chest,
          dir,
          a: at(p, 0.27, 0.13),
          big: true,
        });
      fxs.push({ k: 'impact', x: near, y, a: at(p, 0.38, 0.2), big: true });
    }
  } else if (l.parada !== undefined && s >= l.parada) {
    // La reacción buena: el movimiento se rompe y el enemigo se lleva el golpe.
    fxs.push({ k: 'impact', x: near, y, a: at(s, l.parada, 0.3), big: true });
  } else if (golpe >= 0) {
    const esc: Escena = { floor, dir: -dir, heroes: [heroe], agua: false };
    fxs.push(
      ...golpeFx(
        undefined,
        {
          at: 0,
          kind: 'habilidad',
          blows: [],
          move: l.move.id,
          ...(l.move.name ? { name: l.move.name } : {}),
          aim: [0],
        },
        golpe,
        ene,
        esc,
        7,
      ),
    );
  }
  drawFxScene(b, fxs, luz);
  iluminar(b, [heroe, ene], lucesDe(fxs), floor, luz.night);
  drawFxGlow(b, fxs, luz);
  return b;
}
