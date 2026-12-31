/**
 * La escena del visor para la pelea de un jefe (T3.4, con Beta; maquetas aprobadas en
 * `docs/maquetas/combate-jefes-visor/`): el bioma del lugar del jefe y su sitio (`lugar`: el vado,
 * la boca de la cueva, los pinares quemados), su tiempo, la hora (J5) y un muñeco por enemigo de la
 * pelea (el jefe calcado y sus esbirros), con su línea (CB8).
 */
import { estafermo } from '../art/estafermo';
import { bossFoeArt } from '../art/bossCalco';
import { crecido } from '../art/crecido';
import { bloqueArt } from '../art/hielo';
import { CRECE } from '../core/revanchas';
import { deathOf, expGuardianArt, minionArt } from '../art/expFoes';
import type { FoeArt } from '../art/foes';
import type { Unit } from '../core/fight';
import type { BossFight, ExpWeather, GameState, Heading } from '../core/model';
import { BOSSES, type BossKind } from '../data/bosses';
import { foeDef } from '../data/enemigos';
import { PLACE_INFO } from '../data/places';
import type { Lugar, MarchNow } from '../world/visor/marcha';
import { alpha, PixelBuffer } from '../art/pixel';
import { hourAt, replayNow, visorHour } from './expedition';
import { foeFrame, foesOf } from '../world/visor/gente';
import type { MinionKind } from '../data/rivales';
import { t } from '../textos';

/** Cómo es el sitio de cada jefe: su lugar (si el bioma no lo tiene), el tiempo y lo lejos. */
const SITIO: Record<BossKind, { lugar?: Lugar; weather: ExpWeather; wild: number }> = {
  bestia: { lugar: 'vado', weather: 'claro', wild: 0.7 },
  ahogado: { weather: 'niebla', wild: 0.9 },
  sierpe: { lugar: 'cueva', weather: 'claro', wild: 0.8 },
  jabali: { lugar: 'quemado', weather: 'claro', wild: 0.55 },
  reina: { weather: 'claro', wild: 0.9 },
  dragona: { weather: 'nieve', wild: 1 },
  archivero: { weather: 'claro', wild: 0.6 },
};

/** La hora de una pelea que se resolvió sola (de noche). */
const NOCHE = 23;

/** El grupo en la escena; con un segundo puñal, quien lleva una maestría de puñal. */
const grupoDe = (f: BossFight): MarchNow['crew'] =>
  f.heroes.map((h) => {
    const e = f.sim?.setup.units.find((u) => u.id === h.id)?.efecto;
    return {
      ...h,
      fate: 'ok' as const,
      ...(e === 'doble' || e === 'veneno' ? { segundo: true as const } : {}),
    };
  });

/**
 * La escena de la pelea de un jefe, sin los muñecos ni la pelea (eso va aparte): `live`, si el
 * jugador la ve ahora, al llegar el aviso (a la hora del juego); si no, la de cuando se vio en
 * directo (`fight.clock`) o, si se resolvió sola, de noche con más luna (J5).
 */
export function bossNow(game: GameState, f: BossFight, live: boolean): MarchNow {
  // Una pelea de expedición (el campo de pruebas, T4.3, o su «Ver la pelea») o de un encargo sin
  // jefe: la escena de la expedición o del encargo, con su enemigo; los muñecos van aparte
  // (`artesExp`).
  const ex = f.exp || f.quest ? replayNow(game, f) : null;
  if (ex) {
    const hour = f.hora ?? (live ? visorHour(game) : (ex.hour ?? NOCHE));
    return {
      ...ex,
      rival: undefined,
      sim: undefined,
      crew: grupoDe(f),
      mode: 'fight',
      hour,
      night: hour >= 20 || hour < 5.5,
      foe: 'grande',
    };
  }
  const sitio = SITIO[f.boss];
  const terrain = f.terrain ?? PLACE_INFO[f.place]?.terrain ?? 'campo';
  const hour = f.hora ?? (live ? visorHour(game) : f.clock !== undefined ? hourAt(f.clock) : NOCHE);
  const night = hour >= 20 || hour < 5.5;
  const dress = Object.fromEntries(
    game.heroes
      .filter((h) => h.dress && f.heroes.some((x) => x.id === h.id))
      .map((h) => [h.id, h.dress!]),
  );
  return {
    seed: `jefe-${f.boss}-${f.place}`,
    terrain,
    crew: grupoDe(f),
    mode: 'fight',
    night,
    home: false,
    foe: 'grande',
    wild: sitio.wild,
    hour,
    weather: f.tiempo ?? sitio.weather,
    day: game.day,
    dress,
    // Los fondos de los jefes son solo para su pelea (usuario): las de expedición, sin lugar.
    ...(!f.foe && sitio.lugar ? { lugar: sitio.lugar } : {}),
    ...(!live && f.clock === undefined ? { luna: true } : {}),
  };
}

/** Un número de una cadena (para que cada esbirro muera a su manera, siempre la misma). */
function seedNum(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return h;
}

/**
 * Quién manda al otro lado, para la escena en directo: el jefe de la historia o, en una expedición o
 * un encargo, la ficha del enemigo (el cielo que trae un guardián a media vida).
 */
export function mandaDe(f: BossFight): { jefe: BossKind } | { foe?: string } {
  if (!f.foe) return { jefe: f.boss };
  const foe = f.sim?.setup.units.find((u) => u.side === 'e')?.foe;
  return foe ? { foe } : {};
}

/** El muñeco de una unidad enemiga de la pelea de un jefe: el jefe calcado (más grande en su revancha), su esbirro o el hielo. */
export function dollOf(
  boss: BossKind,
  u: Pick<Unit, 'id' | 'kind' | 'bloque'>,
  revancha = false,
): FoeArt {
  if (u.bloque) return bloqueArt();
  if (u.kind === 'jefe') return crecido(bossFoeArt(boss), revancha ? CRECE : 1);
  return deathOf(minionArt(BOSSES[boss].minion), seedNum(`${boss}:${u.id}`) % 97);
}

/** Va en la segunda línea (CB8): pega de lejos o lanza conjuros (solo la escena). */
export const atrasDe = (u: Pick<Unit, 'foe'>): boolean => {
  const d = foeDef(u.foe);
  return !!d && (!!d.lejos || !!d.detras);
};

/** La cabeza de cada jefe en su dibujo quieto: x, y, ancho y alto. */
const CARA_JEFE: Record<BossKind, readonly [number, number, number, number]> = {
  bestia: [30, 5, 25, 23],
  archivero: [24, 10, 21, 21],
  ahogado: [36, 1, 25, 26],
  sierpe: [50, 18, 25, 25],
  jabali: [50, 10, 31, 30],
  reina: [33, 4, 25, 27],
  dragona: [62, 6, 31, 27],
};

/** El recorte de la cabeza de un jefe, también si va crecido (en una revancha). */
export function caraJefe(
  boss: BossKind,
  img: PixelBuffer,
): { x: number; y: number; w: number; h: number } {
  const k = img.w / foeFrame(bossFoeArt(boss), 'idle', 0, 0).w;
  const [x, y, w, h] = CARA_JEFE[boss].map((n) => Math.round(n * k)) as [
    number,
    number,
    number,
    number,
  ];
  return { x, y, w: Math.min(w, img.w - x), h: Math.min(h, img.h - y) };
}

/**
 * El recorte de la ficha de un enemigo (su dibujo quieto): un cuadro en torno a la cabeza, que es
 * lo de más arriba del lado al que mira (la derecha del dibujo) con al menos 3 píxeles seguidos;
 * de un esbirro, todo lo que ocupa. Así no sale negro (el lienzo del jefe tiene mucho vacío).
 */
export function recorteCara(
  img: PixelBuffer,
  big: boolean,
): { x: number; y: number; w: number; h: number } | null {
  let x0 = img.w;
  let x1 = -1;
  let y0 = img.h;
  let y1 = -1;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (alpha(img.get(x, y))) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (!big) {
    const h = Math.min(bh, Math.max(8, Math.round(bw * 0.85)));
    return { x: x0, y: y0, w: bw, h };
  }
  // La cabeza: la primera fila (de arriba abajo) con 3 seguidos en la mitad de delante.
  let hx = x1;
  let hy = y0;
  found: for (let y = y0; y <= y1; y++) {
    let run = 0;
    for (let x = x1; x >= x0 + bw * 0.4; x--) {
      run = alpha(img.get(x, y)) ? run + 1 : 0;
      if (run >= 3) {
        hx = x + 1;
        hy = y;
        break found;
      }
    }
  }
  const s = Math.min(bw, bh, Math.max(16, Math.round(Math.max(bw, bh) * 0.45)));
  const x = Math.max(x0, Math.min(x1 + 1 - s, hx - Math.round(s / 2)));
  const y = Math.max(y0, Math.min(y1 + 1 - s, hy - 2));
  return { x, y, w: s, h: s };
}

/**
 * El nombre de un enemigo en la barra: de un esbirro, el de su clase (Esqueleto, Lobo…; por su
 * ficha o, si no la tiene, la de los esbirros del jefe); de los demás, el suyo.
 */
export function nombreDe(
  u: Pick<Unit, 'kind' | 'foe' | 'name' | 'bloque'>,
  minion?: MinionKind,
): string {
  if (u.kind !== 'esbirro' || u.bloque) return u.name;
  const k = u.foe?.startsWith('esbirro_') ? u.foe.slice('esbirro_'.length) : minion;
  return k ? t(`peleas.esbirros.${k}`) : u.name;
}

/** Los que van en grupo: en la barra, cada uno con el nombre de lo que es, no el de la manada. */
const SUELTOS = [
  'lobos',
  'lobos_grises',
  'trasgos',
  'sanguijuelas',
  'esqueletos',
  'ratas',
  'murcielagos',
  'avispas',
  'murcielago_acechador',
  'avispa_acechadora',
  'espectro',
  'espectro_violeta',
  'lobo_acechador',
  'lobo_gris_acechador',
  'trasgo_cuchillero',
  'degollador',
] as const;
const BANDIDOS = ['cabecilla', 'maton', 'arquero'] as const;

/** Las fichas de la barra de arriba: el jefe, en grande; si son varios iguales, todos pequeños. */
export function fichaBarra(
  u: Pick<Unit, 'kind' | 'foe' | 'name'>,
  jefes: number,
  name: string,
  minion?: MinionKind,
): { name: string; big: boolean } {
  if (u.kind !== 'jefe') return { name: nombreDe(u, minion), big: false };
  if (jefes < 2) return { name, big: true };
  const k = SUELTOS.find((f) => f === u.foe);
  const b = BANDIDOS.find((f) => f === u.foe);
  return {
    name: k ? t(`peleas.sueltos.${k}`) : b ? t(`peleas.bandidos.${b}`) : name,
    big: false,
  };
}

/**
 * Los muñecos de una pelea de expedición en directo, uno por unidad enemiga y en su orden: los
 * del enemigo (o la manada) y sus esbirros, como en «Ver la pelea»; los que se invoquen luego, el
 * dibujo del último esbirro (o del enemigo).
 */
export function artesExp(game: GameState, f: BossFight): (u: Pick<Unit, 'kind' | 'foe'>) => FoeArt {
  const ex = replayNow(game, f);
  const all = ex ? foesOf({ ...ex, mode: 'fight' }) : [];
  const units = f.sim?.setup.units.filter((u) => u.side === 'e') ?? [];
  const minions = units.filter((u) => u.kind === 'esbirro').length;
  const main = Math.max(1, all.length - minions);
  let i = 0;
  let j = 0;
  return (u) => {
    if (u.foe === 'muneco_paja') return estafermo;
    const art =
      u.kind === 'esbirro'
        ? (all[Math.min(main + j++, all.length - 1)] ?? all[0])
        : all[Math.min(i++, main - 1)];
    return art ?? bossFoeArt('bestia');
  };
}

/** Un guardián de las expediciones, en guardia y quieto. */
export const guardianQuieto = (h: Heading, n: number): PixelBuffer =>
  foeFrame(expGuardianArt(h, n), 'idle', 0, 0);
/** Y solo su cabeza, para los emblemas. */
export const guardianCara = (h: Heading, n: number): PixelBuffer => caraDe(expGuardianArt(h, n));
/** La cabeza de un enemigo, quieto. */
export function caraDe(art: FoeArt): PixelBuffer {
  const img = foeFrame(art, 'idle', 0, 0);
  const r = recorteCara(img, art.big);
  if (!r) return img;
  const b = new PixelBuffer(r.w, r.h);
  for (let y = 0; y < r.h; y++)
    for (let x = 0; x < r.w; x++) {
      const c = img.get(r.x + x, r.y + y);
      if (c) b.set(x, y, c);
    }
  return b;
}
