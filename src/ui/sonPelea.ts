/**
 * Lo que suena y lo que pesa cada suceso de una pelea, igual en todas (`BossFight` y el duelo): lo
 * llama la escena cuando lo enseña, no cuando pasa.
 */
import { audio, type Sfx } from '../audio/audio';
import type { CombatEvent } from '../core/combat';
import type { EfectoId } from '../core/maestrias';
import { isBeta } from '../core/motor/beta';
import type { ColorR3, MoveId } from '../core/movimientos';
import { CRIT_SOUND } from '../world/fightLook';
import type { Impact } from './impact';

/** El de una reacción que para, por el color de lo parado: el rojo (y la Trampa), acero. */
export const PARA_SON: Partial<Record<ColorR3, Sfx>> = {
  naranja: 'para_naranja',
  azul: 'para_azul',
  verde: 'para_verde',
  morado: 'para_morado',
  amarillo: 'para_amarillo',
};

/** El de una maestría que salta (las demás ya suenan con su golpe o su cura). */
const MAESTRIA_SON: Partial<Record<EfectoId, [Sfx, number]>> = {
  contraataque: ['parry', 0.5],
  aturde: ['thud', 0.5],
  rompe: ['parry', 0.6],
  rebote: ['zap', 0.35],
  deslumbra: ['glint', 0.5],
};

/** Cómo suena cada movimiento de un enemigo al soltarlo. */
const MOVE_SON: Partial<Record<MoveId, [Sfx, number]>> = {
  barrido: ['boom', 0.6],
  conjuro: ['zap', 0.6],
  invocar: ['shimmer', 0.7],
  barrera: ['glint', 0.7],
  carga: ['whoosh', 0.7],
  salto: ['whoosh', 0.7],
  tunel: ['boom', 0.45],
  // Los de las revanchas.
  espalda: ['whoosh', 0.8],
  calla: ['boom', 0.8],
  remolino: ['whoosh', 0.8],
  engulle: ['roar', 0.7],
  piara: ['boom', 0.6],
  hilos: ['zap', 0.6],
  hielo: ['shimmer', 0.8],
};

/** El sonido de un suceso, cuando la escena lo enseña (J7: desde los sucesos del motor). */
function soundOf(e: CombatEvent, isHero: (id: string) => boolean): [Sfx, number] | null {
  switch (e.kind) {
    case 'hit':
      if (isHero(e.from))
        return e.crit || e.counter ? [CRIT_SOUND.name, CRIT_SOUND.volume] : ['hit', 0.45];
      return ['hit', 0.6];
    case 'miss':
      return ['whoosh', 0.3];
    // (`carga`: en un duelo, el especial del otro.)
    case 'intent':
    case 'carga':
      return isHero(e.from) ? null : ['swing', 0.4];
    case 'unleash':
      return MOVE_SON[e.move] ?? null;
    case 'libra':
      return e.que === 'hielo' ? ['para_azul', 0.6] : ['whoosh', 0.7];
    case 'cepo':
      return ['parry', 0.9];
    case 'answer':
      return [(isBeta() && e.color && PARA_SON[e.color]) || 'parry', 0.9];
    case 'replica':
      return e.listo ? null : [PARA_SON[e.color] ?? 'parry', 0.9];
    case 'purge':
      // La verde que limpia sin parar nada.
      return isBeta() ? ['para_verde', 0.7] : null;
    case 'fallo':
      return ['deselect', 0.5];
    case 'down':
      return ['thud', 0.7];
    case 'heal':
    case 'raise':
      return ['holy', 0.5];
    case 'maestria':
      return MAESTRIA_SON[e.efecto] ?? null;
    case 'despierta':
      return ['shimmer', 0.4];
    case 'rasgo':
      // (El velo ya suena al levantarse.)
      return e.oro ? ['coin', 0.6] : e.rasgo === 'velo' ? null : ['glint', 0.5];
    case 'phase':
      return ['roar', 0.9];
    case 'summon':
      return ['shimmer', 0.6];
    default:
      return null;
  }
}

/**
 * Devuelve quien pone el sonido y el peso (`impact`: el instante quieto y el temblor) de los sucesos
 * de una pelea, uno a uno y en su orden. `suyo`: si es de los que lleva el jugador.
 */
export function sonidoPelea(
  impact: Pick<Impact, 'blow'>,
  suyo: (id: string) => boolean,
  play: (name: Sfx, volume?: number) => void = (n, v) => audio.play(n, v),
): (e: CombatEvent) => void {
  /** El paso del golpe fuerte del jefe (los golpes de ese paso, suyos, tiemblan). */
  let fuerte = -1;
  /** Cuándo sonó la última reacción verde: la que limpia a varios a la vez suena una vez. */
  let verde = -1;
  return (e) => {
    const snd = soundOf(e, suyo);
    if (snd && !(snd[0] === 'para_verde' && verde === e.step)) play(snd[0], snd[1]);
    if (snd?.[0] === 'para_verde') verde = e.step;
    if (e.kind === 'special') fuerte = e.step;
    // El «¡Parado!» (4c): la escena se para un instante y tiembla.
    else if (e.kind === 'answer' || (e.kind === 'replica' && !e.listo)) impact.blow('parado');
    else if (e.kind === 'hit')
      impact.blow(e.crit ? 'critico' : e.step === fuerte && !suyo(e.from) ? 'fuerte' : 'golpe');
  };
}
