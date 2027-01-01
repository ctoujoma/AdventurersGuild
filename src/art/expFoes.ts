/**
 * Los enemigos de las expediciones, cada uno con su dibujo (en el visor y en «Ver la pelea»): los
 * lobos son lobos y el oso es un oso, con el pelaje de su rumbo, y salen tantos como dice el
 * diario (una manada, tres; un oso, uno). Están hechos con los cuerpos de `foeSprites.ts`; los
 * que no había (la culebra de agua, el lobo enorme, el ahogado con algas, el gólem con runas) se
 * hacen aquí. El orden de cada rumbo es el de `expediciones.enemigos.<rumbo>` en los textos.
 */
import { avispaArt, espectroArt, murcielagoArt } from './bichos';
import type { Heading } from '../core/model';
import { guardianDe, guardianOf, type MinionKind } from '../data/rivales';
import { GUARDIAN_VUELTA_CRECE } from '../core/balance';
import { agranda, crecido } from './crecido';
import { trim, upsideDown, type FoeArt, type FoePose, type FoeSeq } from './foes';
import type { Aliento } from './aliento';
import { BOCA, CALCOS } from './expCalcos';
import { PixelBuffer, alpha } from './pixel';

export interface ExpFoe {
  art: FoeArt;
  /** Cuántos salen (una manada, tres; un oso, uno). */
  count: number;
  /** Otros colores del mismo dibujo, para que no salgan todos iguales (los contrabandistas). */
  looks?: readonly FoeArt[];
}

/**
 * Un enemigo calcado (`expCalcos.ts`): sus fotogramas en un lienzo común, pegados abajo y por la
 * cola, y qué fotograma hace cada pose. Caído, panza arriba.
 */
/** Las motas de ceniza (grises). */
const ASH = ['#6e6e80', '#8e8ea0', '#b0b0c0'];
/** Las del jabalí de ceniza: ceniza y alguna brasa. */
const EMBERS = ['#6e6e80', '#8e8ea0', '#6e6e80', '#e8642a', '#f0a030'];

/** Bayer 4×4: el orden en que se borran los píxeles al deshacerse. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Se vuelve ceniza y se la lleva el viento: en `n` pasos se deshace de arriba abajo y lo que se
 * suelta sube y se va hacia atrás en motas grises que se apagan. El último, vacío.
 */
function ashOut(img: PixelBuffer, n: number, motes: readonly string[] = ASH): PixelBuffer[] {
  const pts: { x: number; y: number; c: number; o: number; h: number; g: number }[] = [];
  let top = img.h;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) if (alpha(img.get(x, y))) top = Math.min(top, y);
  const tall = Math.max(1, img.h - top);
  const rnd = (k: number) => {
    const v = Math.sin(k * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = img.get(x, y);
      if (!alpha(c)) continue;
      // Primero lo de arriba y la cabeza (a la derecha), con un poco de azar para que no se corte
      // en líneas.
      const o = 0.45 * ((y - top) / tall) + 0.3 * (1 - x / img.w) + 0.25 * rnd(x * 31 + y * 57 + 1);
      pts.push({ x, y, c, o, h: rnd(x * 17 + y * 89 + 3), g: rnd(x * 7 + y * 13 + 5) });
    }
  return Array.from({ length: n }, (_, i) => {
    const t = ((i + 1) / n) * 1.3;
    const out = new PixelBuffer(img.w, img.h);
    for (const p of pts) {
      if (p.o > t) {
        out.set(p.x, p.y, p.c);
        continue;
      }
      // Solo una de cada cinco motas se ve volar; se va hacia atrás y arriba, y se apaga.
      const q = (t - p.o) / 0.45;
      if (q >= 1 || p.h > 0.2) continue;
      if (q > 0.6 && p.g < (q - 0.6) / 0.4) continue;
      const x = p.x - q * (10 + p.g * 18);
      const y = p.y - q * (6 + p.h * 60) + Math.sin(q * 7 + p.g * 9) * 1.2;
      if (y < 0) continue;
      out.set(x, y, q < 0.15 ? p.c : motes[Math.floor(p.g * motes.length)]!);
    }
    return out;
  });
}

/** El dibujo con una parte `u` (0–1) de sus píxeles borrada en tramado. */
function dissolve(img: PixelBuffer, u: number): PixelBuffer {
  const out = img.clone();
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (BAYER[(y & 3) * 4 + (x & 3)]! < u * 16) out.data[y * img.w + x] = 0;
  return out;
}

/** Todos los fotogramas de cada dibujo calcado, también los que no usa ninguna pose. */
const CUADROS = new WeakMap<FoeArt, readonly PixelBuffer[]>();

/** Los caracteres de los colores de `ramp` en los calcos (`expCalcos.ts`). */
const IDX = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function calcoArt(
  kind: FoeArt['kind'],
  what: string,
  pose: Record<Exclude<FoePose, 'down'>, number> & { down?: number },
  big = false,
  seq?: Partial<Record<FoeSeq, number[]>>,
  o: {
    /** Al acabar de morir, se deshace en tramado en tantos pasos. */
    fade?: number;
    /** O se vuelve ceniza que se lleva el viento, en tantos pasos y con estas motas. */
    ash?: number;
    motes?: readonly string[];
    /** Otros colores para el mismo dibujo (el lobo gris de la sierra, del lobo del bosque). */
    ramp?: (ramp: readonly string[]) => readonly string[];
    /** Otras muertes (fotogramas), además de `seq.down`. */
    downAlt?: number[][];
    /** Otro nombre que el del calco (para el visor: el Viejo Jabalí embiste como un jabalí). */
    as?: string;
  } = {},
): FoeArt {
  const { fade = 0, ash = 0 } = o;
  const base = CALCOS[what]!;
  const c = o.ramp ? { ...base, ramp: o.ramp(base.ramp) } : base;
  const w = Math.max(...c.frames.map((f) => f[0]!.length));
  const h = Math.max(...c.frames.map((f) => f.length));
  const col = (ch: string) => {
    const i = IDX.indexOf(ch);
    return i >= 0 ? c.ramp[i]! : BOCA[ch as keyof typeof BOCA];
  };
  const frames = c.frames.map((f) => {
    const b = new PixelBuffer(w, h);
    f.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch !== '.') b.set(x, h - f.length + y, col(ch));
      }),
    );
    return b;
  });
  const poses = {} as Record<FoePose, PixelBuffer>;
  for (const k of Object.keys(pose) as FoePose[]) poses[k] = frames[pose[k]!]!;
  // Caído: el suyo si lo tiene (la sanguijuela reventada); si no, se deshace (abajo).
  if (pose.down === undefined) poses.down = trim(upsideDown(poses.idle));
  const iw = c.frames[pose.idle]![0]!.length;
  // Con varios fotogramas por pose, los pies van donde pisa de verdad (el centro de las filas de
  // abajo), que es por donde se alinean los fotogramas (`tools/bocetos/enemigos`).
  const low = c.frames[pose.idle]!.slice(-3);
  const xs = low.flatMap((r) => [...r].flatMap((ch, x) => (ch === '.' ? [] : [x])));
  const foot =
    seq && xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : Math.round(iw / 2);
  const art: FoeArt = {
    kind,
    what: o.as ?? what,
    poses,
    foot,
    chest: Math.round(h / 2),
    span: iw,
    big,
  };
  if (seq) {
    art.seq = {};
    for (const k of Object.keys(seq) as (keyof typeof seq)[])
      art.seq[k] = seq[k]!.map((i) => frames[i]!);
    // Al acabar de morir se deshace en `fade` pasos (tramado, como el fundido del paisaje) y no
    // queda nada: caído, ya no se ve.
    const d = art.seq.down;
    if (ash && d?.length) {
      const gone = ashOut(d[d.length - 1]!, ash, o.motes);
      art.seq.down = [...d, ...gone];
      poses.down = gone[gone.length - 1]!;
    } else if (fade && d?.length) {
      const last = d[d.length - 1]!;
      const gone = Array.from({ length: fade }, (_, i) => dissolve(last, (i + 1) / fade));
      art.seq.down = [...d, ...gone];
      poses.down = gone[gone.length - 1]!;
    }
  }
  if (o.downAlt) art.downAlt = o.downAlt.map((d) => d.map((i) => frames[i]!));
  CUADROS.set(art, frames);
  // Sin muerte dibujada (el bosque): herido, se deshace en tramado en vez de quedar panza arriba.
  if (pose.down === undefined) {
    const h = poses.hurt;
    const gone = [0.25, 0.5, 0.75, 1].map((u) => dissolve(h, u));
    art.seq = { ...art.seq, down: [h, h, ...gone] };
    poses.down = gone[gone.length - 1]!;
  }
  return art;
}

/**
 * La misma rampa con otro tono: cada color pasa a `hue` (grados) con `sat` de saturación (por la
 * que tenía) y se aclara (`lift`: 0 igual, 1 blanco) sin perder el orden de oscuro a claro.
 */
function recolor(
  ramp: readonly string[],
  o: { hue: number; sat: number; lift: number },
): readonly string[] {
  return ramp.map((h) => {
    const v = parseInt(h.slice(1), 16);
    const [r, g, b] = [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
    // La boca y la sangre, como estaban.
    if (r > 0.45 && r > g * 1.8) return h;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    let l = (mx + mn) / 2;
    const s0 = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
    l = l + (1 - l) * o.lift * Math.sqrt(l);
    const s = Math.min(1, s0 * o.sat + 0.06);
    // HSL a RGB
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const hh = (o.hue / 60) % 6;
    const x = c * (1 - Math.abs((hh % 2) - 1));
    const [r1, g1, b1] =
      hh < 1
        ? [c, x, 0]
        : hh < 2
          ? [x, c, 0]
          : hh < 3
            ? [0, c, x]
            : hh < 4
              ? [0, x, c]
              : hh < 5
                ? [x, 0, c]
                : [c, 0, x];
    const m = l - c / 2;
    const to = (u: number) =>
      Math.round(Math.max(0, Math.min(1, u + m)) * 255)
        .toString(16)
        .padStart(2, '0');
    return '#' + to(r1) + to(g1) + to(b1);
  });
}

/** Cómo se hace cada enemigo de cada rumbo (en el orden de los textos). */
const FOES: Record<Heading, readonly (() => ExpFoe)[]> = {
  bosque: [
    () => ({
      // Respira; se agacha, salta y muerde; herido, se encoge; muere y queda tendido.
      art: calcoArt(
        'bestia',
        'lobo',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 8, hurt: 11, down: 18 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6],
          strike: [7, 8, 9, 10],
          hurt: [11, 12, 13, 14],
          down: [15, 16, 17, 18],
        },
      ),
      count: 3,
    }),
    () => ({
      // Respira; escarba, carga y embiste; herido, se encabrita; muere y queda tendido.
      art: calcoArt(
        'bestia',
        'jabali',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 7, strike: 8, hurt: 11, down: 18 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6, 7],
          strike: [8, 9, 10],
          hurt: [11, 12, 13, 14],
          down: [15, 16, 17, 18],
        },
      ),
      count: 1,
    }),
    () => ({
      art: calcoArt(
        'bestia',
        'oso',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 7, strike: 8, hurt: 11, down: 18 },
        false,
        // Respira; se alza y suelta el zarpazo; herido, ruge y se encoge; muere y queda tendido.
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6, 7],
          strike: [8, 9, 10],
          hurt: [12, 11, 13, 14],
          down: [15, 16, 17, 18],
        },
      ),
      count: 1,
    }),
    () => ({
      art: calcoArt(
        'bestia',
        'huargo',
        { idle: 0, idle2: 7, walk1: 6, walk2: 7, windup: 2, strike: 4, hurt: 1, down: 13 },
        true,
        // Muere: se encabrita, agacha la cabeza, se desploma, se oscurece y queda en ceniza, que se
        // lleva el viento.
        // Herido, se encabrita aullando (el primero de la muerte) y vuelve.
        { hurt: [8, 8, 1], down: [8, 9, 10, 11, 12, 13, 13], idle: [0, 14], windup: [3, 2, 5] },
        { ash: 6 },
      ),
      count: 1,
    }),
    // El trol verde, otro grande del bosque (usuario, 29 de noviembre).
    () => ({ art: trolArt(), count: 1 }),
    () => volador(avispaArt(0)),
    () => volador(murcielagoArt(0)),
  ],
  sierra: [
    () => ({
      // El lobo del bosque, más claro y frío: de pelo de nieve.
      art: calcoArt(
        'bestia',
        'lobo',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 8, hurt: 11, down: 18 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6],
          strike: [7, 8, 9, 10],
          hurt: [11, 12, 13, 14],
          down: [15, 16, 17, 18],
        },
        { ramp: (r) => recolor(r, { hue: 215, sat: 0.12, lift: 0.3 }) },
      ),
      count: 3,
    }),
    () => ({
      // Respira con el garrote al hombro; lo echa atrás y descarga; herido, se le escapa y lo
      // recoge; al morir lo suelta, cae y queda tendido junto a él.
      art: calcoArt(
        'trasgo',
        'trasgo',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 7, hurt: 11, down: 20 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6],
          strike: [7, 8, 9, 10],
          hurt: [11, 12, 14],
          down: [15, 16, 17, 18, 19, 20],
        },
      ),
      count: 3,
    }),
    () => ({
      // El oso del bosque, pardo: menos rojo, más terroso y con las puntas más claras.
      art: calcoArt(
        'bestia',
        'oso',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 7, strike: 8, hurt: 11, down: 18 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6, 7],
          strike: [8, 9, 10],
          hurt: [12, 11, 13, 14],
          down: [15, 16, 17, 18],
        },
        { ramp: (r) => recolor(r, { hue: 30, sat: 0.72, lift: 0.1 }) },
      ),
      count: 1,
    }),
    () => ({ art: giganteArt(), count: 1 }),
    () => volador(avispaArt(0)),
    () => volador(murcielagoArt(1)),
    () => ({
      art: espectroArt(),
      count: 1,
      looks: [espectroArt(0), espectroArt(2)],
    }),
  ],
  marismas: [
    () => ({
      // Verde y, al atacar, se llena de sangre (roja).
      art: calcoArt(
        'alimana',
        'sanguijuela',
        { idle: 0, idle2: 6, walk1: 4, walk2: 5, windup: 7, strike: 8, hurt: 1, down: 5 },
        false,
        { idle: [0, 9, 6, 9], windup: [2, 7], strike: [8], hurt: [1] },
      ),
      count: 3,
    }),
    () => ({
      // Esqueleto con verdín y garrote: respira; lo levanta y barre hasta clavarlo en el agua;
      // herido, se descoyunta; muere de dos maneras: se desarma y queda tendido, o se sienta y
      // se queda así.
      art: calcoArt(
        'muerto',
        'ahogado',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 7, hurt: 11, down: 20 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6],
          strike: [7, 8, 9],
          hurt: [11, 12, 13, 14],
          down: [15, 16, 17, 18, 20],
        },
        { downAlt: [[15, 19]] },
      ),
      count: 1,
    }),
    () => ({
      // Calcado de su hoja (usuario, 29 de noviembre), a tamaño de héroe: capucha verde y saco a la
      // espalda. Respira; se agacha, saca la daga, tajo y estocada, y vuelve; herido, se dobla; al
      // morir suelta el saco y la daga y queda tendido.
      art: contrabandistaArt(),
      count: 3,
      looks: CAPAS.map((_, i) => contrabandistaArt(i)),
    }),
    () => ({
      // Calcada de su hoja (usuario, 29 de noviembre): respira enroscada; abre la boca, se lanza
      // fuera del agua y muerde estirada; herida, salpica; dos muertes: se hunde salpicando, o
      // queda tendida y se va aplanando.
      art: calcoArt(
        'alimana',
        'culebra',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 8, hurt: 11, down: 18 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6],
          strike: [7, 8, 8, 8, 9],
          hurt: [11, 12, 13, 14],
          down: [15, 16, 18],
        },
        { downAlt: [[15, 16, 17, 19, 20]] },
      ),
      count: 1,
    }),
    // El enemigo grande de las marismas (usuario, 29 de noviembre): el ahogado a la escala de su hoja.
    () => ({ art: ahogadoGrandeArt(), count: 1 }),
    // El trol verde, otro grande de las marismas (usuario, 29 de noviembre).
    () => ({ art: trolArt(), count: 1 }),
    () => volador(avispaArt(2)),
    () => volador(murcielagoArt(0)),
    () => ({
      art: espectroArt(),
      count: 1,
      looks: [espectroArt(0), espectroArt(2)],
    }),
  ],
  ruinas: [
    () => ({
      // Calcado de su hoja (usuario, 29 de noviembre): con casco, escudo y garrote. Respira; carga
      // el garrote atrás y arriba, lo lanza en estocada, barre abajo y vuelve; herido, se dobla;
      // al morir pierde el casco, se desarma y queda tendido (con los ojos ya apagados).
      art: calcoArt(
        'muerto',
        'esqueleto',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 7, strike: 8, hurt: 12, down: 21 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 5, 4, 3, 2, 1],
          windup: [6, 7],
          strike: [8, 9, 10],
          hurt: [12, 13, 14, 15],
          down: [16, 17, 18, 19, 20, 21],
        },
      ),
      count: 3,
    }),
    () => ({
      // Calcado de su hoja (usuario, 29 de noviembre), a tamaño de héroe: sombrero con pluma y
      // saco. Respira; se agacha, daga arriba, tajo y estocada, y vuelve; herido, se dobla; al
      // morir pierde el sombrero y la daga y queda tendido. Cada uno con su ropa.
      art: saqueadorArt(),
      count: 3,
      looks: ROPAS.map((_, i) => saqueadorArt(i)),
    }),
    () => ({
      // Calcadas de su hoja (usuario, 29 de noviembre): respira; se encoge, se alza, salta y
      // muerde; herida, se encoge; dos muertes: patas arriba, o tendida de lado.
      art: calcoArt(
        'alimana',
        'rata',
        { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 7, hurt: 11, down: 18 },
        false,
        {
          idle: [0, 1, 2, 3, 4, 3, 2, 1],
          windup: [5, 6],
          strike: [7, 8, 9],
          hurt: [11, 12, 13, 14, 15],
          down: [16, 17, 18],
        },
        { downAlt: [[16, 19, 20, 21]] },
      ),
      count: 3,
    }),
    () => ({
      // El gigante de las nieves en piedra (usuario, 29 de noviembre: «usar gigante de las nieves
      // cambiándole el color»): lo azul y blanco del cuerpo pasa a piedra; el garrote, igual.
      art: giganteArt((r) =>
        r.map((h) => (isBlue(h) ? recolor([h], { hue: 34, sat: 0.28, lift: 0.04 })[0]! : h)),
      ),
      count: 1,
    }),
    () => volador(murcielagoArt(0)),
    () => ({
      art: espectroArt(),
      count: 1,
      looks: [espectroArt(0), espectroArt(2)],
    }),
  ],
};

/** Los que vuelan (`art/bichos.ts`): tres, del color de su sitio (el tercero, el del acechador). */
function volador(art: FoeArt): ExpFoe {
  return { art, count: 3 };
}

const cache = new Map<string, ExpFoe>();

let ahogadoGrande: FoeArt | undefined;

/**
 * El ahogado a la escala de su hoja (~57 px): el ahogado gigante de las marismas, con ahogados de
 * esbirros. Las mismas animaciones y las dos muertes que el ahogado.
 */
export function ahogadoGrandeArt(): FoeArt {
  ahogadoGrande ??= calcoArt(
    'muerto',
    'ahogado_grande',
    { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 7, hurt: 11, down: 20 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 3, 2, 1],
      windup: [5, 6],
      strike: [7, 8, 9],
      hurt: [11, 12, 13, 14],
      down: [15, 16, 17, 18, 20],
    },
    { downAlt: [[15, 19]] },
  );
  return ahogadoGrande;
}

/**
 * Los colores de la capa del contrabandista (usuario, 29 de noviembre: «versiones de distintos
 * colores»): la verde de la hoja y otras, con el tono (grados) y la saturación. Solo cambia lo
 * verde (la capa y la capucha); el cuero, la piel y el saco, como están.
 */
const CAPAS = [null, { hue: 352, sat: 1 }, { hue: 215, sat: 0.9 }, { hue: 32, sat: 0.8 }] as const;

const contrabandistas: FoeArt[] = [];

/** Lo verde de una rampa (la capa): el verde manda sobre el rojo y el azul. */
const isGreen = (h: string) => {
  const v = parseInt(h.slice(1), 16);
  const [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255];
  return g > r + 10 && g >= b;
};

/**
 * El contrabandista de las marismas (`capa`: su color, de `CAPAS`); también los bandidos de la
 * tira de los encargos. Respira con los quietos 1 y 2 de la hoja y uno con una fila menos en el
 * pecho (21): los otros quietos de la hoja cambian de ancho.
 */
export function contrabandistaArt(capa = 0): FoeArt {
  const c = CAPAS[capa % CAPAS.length]!;
  contrabandistas[capa % CAPAS.length] ??= calcoArt(
    'bandido',
    'contrabandista',
    { idle: 1, idle2: 21, walk1: 1, walk2: 21, windup: 6, strike: 8, hurt: 11, down: 20 },
    false,
    {
      idle: [1, 2, 1, 21, 21, 21],
      windup: [5, 6],
      strike: [7, 8, 9],
      hurt: [11, 12, 13, 14],
      down: [15, 16, 17, 18, 19, 20],
    },
    c
      ? {
          ramp: (r) =>
            r.map((h) => (isGreen(h) ? recolor([h], { hue: c.hue, sat: c.sat, lift: 0 })[0]! : h)),
        }
      : {},
  );
  return contrabandistas[capa % CAPAS.length]!;
}

/**
 * La Sierpe Blanca (guardiana de la sierra) y, con otro dibujo de cabeza (`what`) y otra rampa, los
 * demás dragones (usuario, 29 de noviembre: los tres dragones «con colores» y «algún detalle
 * distinto en la cabeza»). Respira, abre las alas y ruge, echa el aliento; herido; al morir se
 * encabrita, se dobla, se desploma y se deshace.
 */
function dragonArt(
  what = 'dragon',
  ramp?: (r: readonly string[]) => readonly string[],
  /** Al morir, en ceniza con estas motas (como el jabalí de ceniza) en vez de deshacerse. */
  motes?: readonly string[],
  breath: Aliento = 'hielo',
): FoeArt {
  const art = calcoArt(
    'grande',
    what,
    { idle: 13, idle2: 14, walk1: 2, walk2: 4, windup: 6, strike: 8, hurt: 23, down: 24 },
    true,
    {
      idle: [13, 14, 15, 16, 17, 16, 15, 14],
      windup: [18, 6],
      // Con la cabeza adelante, echando el aliento (el chorro es un efecto, no viene en el dibujo:
      // `art/aliento.ts`): el 29 (del taller de enemigos, 20 de diciembre) y el 8. Sin el 7, que
      // tiene otra postura y la boca en otro sitio (usuario, 30 de noviembre).
      strike: [29, 8],
      // Herido: el 23 y el 28 (del taller).
      hurt: [23, 28],
      down: [19, 20, 21, 22, 24, 24],
    },
    { ...(motes ? { ash: 7, motes } : { fade: 4 }), ...(ramp ? { ramp } : {}) },
  );
  // Una boca por fotograma del golpe, en el dibujo entero (abajo a ras): la del 8
  // (`dragones_calco.py`, `BOCAS`) y la del 29, con la cabeza 6 px más atrás y 1 más abajo.
  const h = art.poses.idle.h;
  const at = (i: number, x: number, y: number) => ({
    x,
    y: h - CALCOS[what]!.frames[i]!.length + y,
  });
  art.breath = { kind: breath, mouths: [at(29, 59, 27), at(8, 65, 26)] };
  return art;
}

let sierpe: FoeArt | undefined;

/**
 * El ojo de la Sierpe Blanca (rojo; la hoja solo lo trae al rugir, herida y al morir): en
 * `dragon_ojos` también en los de pie y con el aliento (`dragones_calco.py`), y cada dragón le da
 * su color en la rampa.
 */
const OJO_DRAGON = '#c8203a';

/**
 * La sierpe de Sierra Parda (jefa de su historia): la Sierpe Blanca solo con otro color (usuario,
 * 29 de noviembre): rojiza, con sombras y alas que tiran a granate.
 */
export function sierpeArt(): FoeArt {
  sierpe ??= dragonArt(
    'dragon_ojos',
    (r) =>
      r.map((h) =>
        h === OJO_DRAGON
          ? '#f4d03c'
          : isBlue(h)
            ? retone(h, { hue: 14, dark: -10, sat: 0.66, l0: 0.05, l1: 0.86, gamma: 1.9 })
            : h,
      ),
    undefined,
    'fuego',
  );
  return sierpe;
}

let dragonaCeniza: FoeArt | undefined;

/**
 * La Dragona de Ceniza (guardiana de las ruinas): la Sierpe Blanca en gris carbón con las sombras
 * y las alas encendidas como brasas, y al morir se vuelve ceniza que se lleva el viento, con
 * brasas, como el jabalí de ceniza (usuario, 29 de noviembre).
 */
export function dragonaCenizaArt(): FoeArt {
  dragonaCeniza ??= dragonArt(
    'dragon_ojos',
    (r) => r.map((h) => (h === OJO_DRAGON ? '#ffc640' : isBlue(h) ? brasa(h) : h)),
    EMBERS,
    // La de ceniza echa fuego, como la roja (usuario, 30 de noviembre): un aliento menos.
    'fuego',
  );
  dragonaCeniza.arde = true;
  return dragonaCeniza;
}

/**
 * Un color de la Sierpe Blanca en ceniza y brasa, por su luz: el contorno (hasta 0,29), carbón; las
 * sombras de las alas y del cuerpo, brasa encendida; lo demás, de ceniza oscura a clara.
 */
function brasa(h: string): string {
  const v = parseInt(h.slice(1), 16);
  const [r, g, b] = [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  const l = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
  const mix = (c0: number[], c1: number[], u: number) =>
    '#' +
    c0
      .map((c, i) =>
        Math.round(c + (c1[i]! - c) * Math.max(0, Math.min(1, u)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  if (l < 0.29) return mix([0x10, 0x0c, 0x0e], [0x2c, 0x22, 0x22], l / 0.29);
  if (l < 0.41) return mix([0x8a, 0x26, 0x10], [0xe8, 0x72, 0x24], (l - 0.29) / 0.12);
  return mix([0x3c, 0x38, 0x3a], [0xb0, 0xaa, 0xa4], (l - 0.41) / 0.52);
}

/**
 * Un color con otro tono y saturación y la luz llevada a [l0, l1], con una curva (`gamma` > 1
 * oscurece los medios sin aplastar los claros): para oscurecer un dibujo claro, como la Sierpe
 * Blanca (`recolor` solo aclara). `dark`: el tono de las sombras (reflejos de otro color), con
 * `darkSat` de saturación.
 */
function retone(
  h: string,
  o: {
    hue: number;
    sat: number;
    l0: number;
    l1: number;
    gamma?: number;
    dark?: number;
    darkSat?: number;
    /** Desde qué luz (0–1) empieza a pasar del tono de las sombras al de las luces. */
    split?: number;
  },
): string {
  const v = parseInt(h.slice(1), 16);
  const [r, g, b] = [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l0 = (mx + mn) / 2;
  const l = o.l0 + l0 ** (o.gamma ?? 1) * (o.l1 - o.l0);
  // Con `dark`, los medios y las sombras van hacia ese tono, más saturado, y las luces hacia `hue`
  // (reflejos de otro color).
  const w = o.dark === undefined ? 1 : Math.max(0, Math.min(1, (l0 - (o.split ?? 0.5)) / 0.35));
  const sat =
    o.darkSat === undefined ? o.sat * (1 + 0.35 * (1 - w)) : o.darkSat + (o.sat - o.darkSat) * w;
  const c = (1 - Math.abs(2 * l - 1)) * Math.min(1, sat);
  // Por el camino corto del círculo de tonos (si no, del naranja al azul pasa por el verde).
  const hue =
    o.dark === undefined ? o.hue : o.dark + (((((o.hue - o.dark) % 360) + 540) % 360) - 180) * w;
  const hh = (((hue % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const [r1, g1, b1] =
    hh < 1
      ? [c, x, 0]
      : hh < 2
        ? [x, c, 0]
        : hh < 3
          ? [0, c, x]
          : hh < 4
            ? [0, x, c]
            : hh < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = l - c / 2;
  const to = (u: number) =>
    Math.round(Math.max(0, Math.min(1, u + m)) * 255)
      .toString(16)
      .padStart(2, '0');
  return '#' + to(r1) + to(g1) + to(b1);
}

/** Lo azul de una rampa (el cuerpo del gigante de las nieves): el azul manda sobre el rojo. */
const isBlue = (h: string) => {
  const v = parseInt(h.slice(1), 16);
  const [r, , b] = [v >> 16, (v >> 8) & 255, v & 255];
  return b > r + 6;
};

/**
 * El gigante de las nieves (la sierra) y, con otra rampa, el gólem de piedra de las ruinas.
 * Respira; guardia y garrote arriba y lo estampa (el de recogerlo bailaba: fuera); herido, se
 * dobla; al morir cae.
 */
function giganteArt(ramp?: (r: readonly string[]) => readonly string[]): FoeArt {
  return calcoArt(
    'grande',
    'gigante',
    { idle: 0, idle2: 12, walk1: 0, walk2: 1, windup: 3, strike: 4, hurt: 7, down: 11 },
    true,
    {
      idle: [0, 0, 12, 12],
      windup: [1, 2, 3],
      strike: [4, 5, 5, 5],
      hurt: [7, 8],
      down: [9, 10, 11],
    },
    ramp ? { ramp } : {},
  );
}

/** Lo morado de una rampa (la ropa del saqueador): el azul y el rojo mandan sobre el verde. */
const isPurple = (h: string) => {
  const v = parseInt(h.slice(1), 16);
  const [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255];
  return b > g + 8 && r > g;
};

/**
 * Los colores de la ropa del saqueador: el morado de la hoja y otros (tono en grados y
 * saturación). Solo cambia lo morado (sombrero, jubón y capa); el pelo, la piel, la pluma y el
 * saco, como están.
 */
const ROPAS = [null, { hue: 140, sat: 0.7 }, { hue: 356, sat: 1 }, { hue: 215, sat: 0.5 }] as const;

const saqueadores: FoeArt[] = [];

/** El saqueador de las ruinas (`ropa`: su color, de `ROPAS`); también bandidos de la tira. */
export function saqueadorArt(ropa = 0): FoeArt {
  const c = ROPAS[ropa % ROPAS.length]!;
  saqueadores[ropa % ROPAS.length] ??= calcoArt(
    'bandido',
    'saqueador',
    { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 8, hurt: 11, down: 20 },
    false,
    {
      idle: [0, 1, 2, 3, 4, 3, 2, 1],
      windup: [5, 6],
      strike: [7, 8, 8, 9],
      hurt: [11, 12, 13, 14],
      down: [15, 16, 17, 18, 19, 20],
    },
    c
      ? {
          ramp: (r) =>
            r.map((h) => (isPurple(h) ? recolor([h], { hue: c.hue, sat: c.sat, lift: 0 })[0]! : h)),
        }
      : {},
  );
  return saqueadores[ropa % ROPAS.length]!;
}

let trol: FoeArt | undefined;

/**
 * El trol verde con garrote, calcado de su hoja (usuario, 29 de noviembre), del tamaño del
 * gigante: la otra bestia enorme de la tira de los encargos y, cuando se decida dónde, un enemigo
 * nuevo de las expediciones. Respira; garrote atrás y arriba, lo estampa en el suelo (polvo) y
 * barre; herido, se dobla; al morir suelta el garrote y cae de espaldas.
 */
export function trolArt(): FoeArt {
  trol ??= calcoArt(
    'grande',
    'trol',
    { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 7, hurt: 10, down: 19 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 3, 2, 1],
      windup: [5, 6],
      strike: [7, 7, 8, 9],
      hurt: [10, 11, 12, 13],
      down: [14, 15, 16, 17, 18, 19],
    },
  );
  return trol;
}

const deaths = new WeakMap<FoeArt, FoeArt[]>();

/**
 * El dibujo con una de sus muertes (`n`, cualquier número: se reparte entre `seq.down` y
 * `downAlt`). Sin otras muertes, el mismo dibujo.
 */
export function deathOf(art: FoeArt, n: number): FoeArt {
  if (!art.downAlt?.length || !art.seq?.down) return art;
  let all = deaths.get(art);
  if (!all) {
    all = [
      art,
      ...art.downAlt.map((d) => ({
        ...art,
        seq: { ...art.seq, down: d },
        poses: { ...art.poses, down: d[d.length - 1]! },
      })),
    ];
    deaths.set(art, all);
  }
  return all[((Math.floor(n) % all.length) + all.length) % all.length]!;
}

let rey: FoeArt | undefined;

/**
 * El Rey Ahogado, jefe de la historia del mismo nombre (hoja del usuario, 27 de noviembre): respira
 * con el ancla al lado; la echa atrás, la levanta, barre y la clava en el suelo; herido, se echa
 * atrás y se encoge; al morir pierde la corona y el ancla, cae de rodillas y queda tendido. Aún sin
 * enganchar en `BOSS_CALCO` (lo hace el agente de expediciones).
 */
export function reyArt(): FoeArt {
  rey ??= calcoArt(
    'muerto',
    'rey',
    { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 6, strike: 7, hurt: 11, down: 20 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 3, 2, 1],
      windup: [5, 6],
      strike: [7, 8, 8, 9],
      hurt: [11, 12, 13, 14],
      down: [15, 16, 17, 18, 19, 20],
    },
  );
  return rey;
}

let dragona: FoeArt | undefined;

/**
 * La dragona de la Corona Blanca, jefa de su historia (hoja del usuario, 1 de diciembre;
 * `dragona_calco.py`, a su tamaño): respira con las alas abiertas; se encoge, alza la cabeza y echa
 * el aliento de hielo (el efecto, `art/aliento.ts`, de la boca de los cuadros 7 y 8); herida, se
 * encabrita y se encoge; al morir se tambalea, cae de lado y queda tendida, y se deshace.
 */
export function dragonaArt(): FoeArt {
  if (!dragona) {
    dragona = calcoArt(
      'grande',
      'dragona',
      { idle: 0, idle2: 1, walk1: 0, walk2: 2, windup: 6, strike: 8, hurt: 12, down: 20 },
      true,
      {
        idle: [0, 1, 2, 3, 4],
        windup: [5, 6],
        strike: [7, 8, 8, 8],
        hurt: [11, 12, 13],
        down: [15, 16, 17, 18, 19, 20],
      },
      { fade: 4 },
    );
    // Las bocas (`dragona_calco.py`, `BOCAS`), en el dibujo entero (abajo a ras).
    const h = dragona.poses.idle.h;
    const at = (i: number, x: number, y: number) => ({
      x,
      y: h - CALCOS.dragona!.frames[i]!.length + y,
    });
    const m8 = at(8, 100, 18);
    dragona.breath = { kind: 'hielo', mouths: [at(7, 103, 23), m8, m8, m8] };
  }
  return dragona;
}

const aranas = new Map<number, FoeArt>();
/** Los colores de la araña: la de la hoja (morada), parda y azulada (los ojos, rojos siempre). */
const PIELES: ((r: readonly string[]) => readonly string[])[] = [
  (r) => r,
  (r) => recolor(r, { hue: 24, sat: 0.9, lift: 0.04 }),
  (r) => recolor(r, { hue: 214, sat: 0.9, lift: 0.06 }),
];

/**
 * La araña de la tira (alimaña; hoja del usuario, 1 de diciembre; `arana_calco.py`, a tamaño de
 * alimaña, como la rata): respira; se encoge, alza las patas de delante, salta y muerde; herida,
 * salta atrás patas arriba y se rehace; al morir se le doblan las patas y queda hecha una bola.
 */
export function aranaArt(piel = 0): FoeArt {
  const k = ((piel % PIELES.length) + PIELES.length) % PIELES.length;
  let a = aranas.get(k);
  if (!a) {
    a = calcoArt(
      'alimana',
      'arana',
      { idle: 0, idle2: 1, walk1: 0, walk2: 2, windup: 10, strike: 12, hurt: 17, down: 31 },
      false,
      {
        idle: [0, 1, 2, 3, 4, 5, 6, 7],
        windup: [9, 10],
        strike: [11, 12, 13, 14],
        hurt: [17, 18, 19, 20, 21],
        down: [25, 26, 27, 28, 29, 30, 31],
      },
      k ? { ramp: PIELES[k] } : {},
    );
    aranas.set(k, a);
  }
  return a;
}

const limos = new Map<number, FoeArt>();
/** Los colores del limo, como los de siempre: verde (el de la hoja), azul y rosa. */
const BABAS: ((r: readonly string[]) => readonly string[])[] = [
  (r) => r,
  (r) => recolor(r, { hue: 192, sat: 1, lift: 0.06 }),
  (r) => r.map((h) => retone(h, { hue: 348, sat: 0.5, l0: 0.2, l1: 0.97, gamma: 0.62 })),
];

/**
 * El limo de la tira (alimaña; hoja del usuario, 2 de diciembre; `limo_calco.py`, a tamaño de
 * alimaña): respira y se aplasta; se estira, se lanza y cae salpicando; herido, se encoge; al morir
 * se derrite en un charco que se seca en gotas.
 */
export function limoArt(baba = 0): FoeArt {
  const k = ((baba % BABAS.length) + BABAS.length) % BABAS.length;
  let a = limos.get(k);
  if (!a) {
    a = calcoArt(
      'alimana',
      'limo',
      { idle: 0, idle2: 1, walk1: 0, walk2: 2, windup: 8, strike: 10, hurt: 16, down: 25 },
      false,
      {
        idle: [0, 1, 2, 3, 4, 5, 6],
        windup: [7, 8],
        strike: [9, 10, 11, 12],
        hurt: [14, 15, 16, 17],
        down: [20, 21, 22, 23, 24, 25],
      },
      k ? { ramp: BABAS[k] } : {},
    );
    // Salta hacia delante y cae salpicando, con los verdes (o azules, o rosas) de su cuerpo: sin
    // el contorno ni el blanco de los ojos.
    const r = BABAS[k]!(CALCOS.limo!.ramp);
    a.leap = { cols: [0.3, 0.5, 0.7, 0.85].map((f) => r[Math.floor(f * r.length)]!) };
    limos.set(k, a);
  }
  return a;
}

let juncal: FoeArt | undefined;

/**
 * La Reina del Juncal, guardiana de las marismas (hoja del usuario, 1 de diciembre;
 * `juncal_calco.py`, a su tamaño): respira con el cetro de raíz y el manto al viento; alza el
 * cetro, lo echa atrás y lo clava al frente; herida, se encoge y se rehace; al morir pierde la
 * corona y el cetro, cae de espaldas y se queda tendida.
 */
export function juncalArt(): FoeArt {
  juncal ??= calcoArt(
    'muerto',
    'juncal',
    { idle: 0, idle2: 1, walk1: 0, walk2: 2, windup: 7, strike: 9, hurt: 13, down: 20 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 5],
      windup: [6, 7],
      strike: [8, 9, 9, 10],
      hurt: [12, 13, 14],
      down: [16, 17, 18, 19, 20],
    },
  );
  return juncal;
}

let reina: FoeArt | undefined;

/**
 * La Reina de la Cripta, jefa de su historia (hoja del usuario, 30 de noviembre; `reina_calco.py`,
 * a su tamaño, un píxel por píxel de la hoja): respira con el cetro y el pelo al viento; alza el
 * cetro, lo barre en un arco de magia y lo clava al frente con un rayo; herida, se encoge y se
 * rehace; al morir pierde la corona y el cetro, cae de espaldas y se queda tendida.
 */
export function reinaArt(): FoeArt {
  reina ??= calcoArt(
    'muerto',
    'reina',
    { idle: 0, idle2: 1, walk1: 0, walk2: 2, windup: 7, strike: 10, hurt: 13, down: 18 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 5],
      windup: [6, 7],
      strike: [8, 9, 10, 10, 11],
      hurt: [12, 13, 14],
      // En la hoja, la muerte va 1, 2, 6, 5, 4, 3 (usuario, 30 de noviembre).
      down: [16, 17, 21, 20, 19, 18],
    },
  );
  return reina;
}

let ceniza: FoeArt | undefined;

/**
 * El jabalí de ceniza, jefe de la historia «Ceniza» (hoja del usuario, 27 de noviembre): resopla;
 * escarba, arranca y embiste agachado hasta dar la cornada hacia arriba; herido, chilla y se
 * encoge; al morir se encabrita, se desploma y se deshace en ceniza y brasas que se lleva el viento.
 */
export function cenizaArt(): FoeArt {
  ceniza ??= calcoArt(
    'grande',
    'ceniza',
    { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 7, strike: 8, hurt: 11, down: 19 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 3, 2, 1],
      windup: [5, 6, 7],
      strike: [8, 9, 10],
      hurt: [11, 12, 13, 14],
      // El montón de ceniza de la hoja quedaba pobre: desde que empieza a deshacerse, se lo lleva
      // el viento en ceniza y brasas.
      down: [15, 16, 17, 18, 18, 19],
    },
    { ash: 7, motes: EMBERS },
  );
  return ceniza;
}

let viejo: FoeArt | undefined;

/**
 * El Viejo Jabalí, segundo guardián del bosque (agente de expediciones, a petición del usuario): el
 * calco del jabalí de ceniza con los tonos del jabalí del bosque, sin brasas. Embiste como un jabalí
 * (estelas y choque) y al morir cae y queda tendido, sin deshacerse.
 */
export function viejoJabaliArt(): FoeArt {
  viejo ??= calcoArt(
    'grande',
    'ceniza',
    { idle: 0, idle2: 2, walk1: 1, walk2: 3, windup: 7, strike: 8, hurt: 11, down: 18 },
    true,
    {
      idle: [0, 1, 2, 3, 4, 3, 2, 1],
      windup: [5, 6, 7],
      strike: [8, 9, 10],
      hurt: [11, 12, 13, 14],
      down: [15, 16, 17, 18],
    },
    { ramp: (r) => deCeniza(r, CALCOS.jabali!.ramp), as: 'viejo_jabali' },
  );
  return viejo;
}

/**
 * Los tonos del jabalí de ceniza llevados a los del jabalí del bosque: cada gris, al color del
 * jabalí de la misma altura de luz; las brasas, a pelo pardo; colmillos y ojos claros, como están.
 */
function deCeniza(from: readonly string[], to: readonly string[]): readonly string[] {
  const rgb = (h: string) =>
    [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  const lum = (h: string) => {
    const [r, g, b] = rgb(h);
    return r * 0.3 + g * 0.59 + b * 0.11;
  };
  // Del jabalí, solo el pelo (fuera el rosa del hocico y el blanco de los colmillos).
  const fur = to
    .filter((h) => {
      const [r, g, b] = rgb(h);
      return !(r > 150 && b > 90 && r > g + 40) && lum(h) < 200;
    })
    .sort((a, b) => lum(a) - lum(b));
  const greys = from.filter((h) => {
    const [r, g] = rgb(h);
    return !(r > 120 && r > g * 1.5) && lum(h) < 200;
  });
  // Por orden de luz (no por cuánta): los grises del de ceniza se amontonan en lo oscuro.
  const order = [...greys].sort((a, b) => lum(a) - lum(b));
  return from.map((h) => {
    const [r, g] = rgb(h);
    if (lum(h) >= 200) return h; // colmillos
    // Brasa: pelo pardo de los tonos medios-claros del jabalí.
    if (r > 120 && r > g * 1.5) return fur[Math.round(fur.length * 0.75)]!;
    const u = order.length > 1 ? order.indexOf(h) / (order.length - 1) : 0;
    return fur[Math.min(fur.length - 1, Math.round(u * (fur.length - 1)))]!;
  });
}

/** De qué enemigo de rumbo sale el dibujo de cada esbirro (`data/rivales.ts`). */
const MINION_FROM: Record<MinionKind, [Heading, number]> = {
  lobo: ['bosque', 0],
  lobo_gris: ['sierra', 0],
  jabato: ['bosque', 1],
  trasgo: ['sierra', 1],
  sanguijuela: ['marismas', 0],
  ahogado: ['marismas', 1],
  esqueleto: ['ruinas', 0],
};

/**
 * El dibujo de un esbirro (usuario, 28 de noviembre: los que se ven junto a su jefe): el mismo
 * calco que el enemigo de su rumbo, a su tamaño.
 */
export function minionArt(kind: MinionKind): FoeArt {
  const [h, i] = MINION_FROM[kind];
  return expFoeArt(h, i).art;
}

/** El enemigo número `idx` del rumbo (siempre el mismo dibujo). */
export function expFoeArt(heading: Heading, idx: number): ExpFoe {
  const key = `${heading}:${idx}`;
  let f = cache.get(key);
  if (!f) {
    const list = FOES[heading];
    f = list[((idx % list.length) + list.length) % list.length]!();
    cache.set(key, f);
  }
  return f;
}

/** El dibujo de cada guardián, por su clave (`data/rivales.ts`), antes de crecer. */
const GUARDIAN_ART: Record<string, () => FoeArt> = {
  bosque: () => expFoeArt('bosque', 3).art,
  bosque_2: viejoJabaliArt,
  jabali_ceniza: cenizaArt,
  sierra: () => dragonArt(),
  guardian_nieves: () => expFoeArt('sierra', 3).art,
  corona_blanca: dragonaArt,
  ahogado_colosal: () => expFoeArt('marismas', 4).art,
  marismas: juncalArt,
  marismas_2: reyArt,
  ruinas: dragonaCenizaArt,
  reina_cripta: reinaArt,
  viejo_golem: () => expFoeArt('ruinas', 3).art,
};

const guardianBase = new Map<string, FoeArt>();

/**
 * El dibujo del guardián de un rumbo en su puesto (0, 1 o 2), ya crecido si lo es; `vuelta`: las
 * veces que ha vuelto en la misma expedición (cada vez, `GUARDIAN_VUELTA_CRECE` más grande).
 */
export function expGuardianArt(heading: Heading, n = 0, vuelta = 0): FoeArt {
  const g = guardianOf(heading, n);
  let base = guardianBase.get(g.key);
  if (!base) guardianBase.set(g.key, (base = (GUARDIAN_ART[g.key] ?? GUARDIAN_ART.bosque)!()));
  const k = (g.crece ?? 1) * (1 + GUARDIAN_VUELTA_CRECE * vuelta);
  return crecido(base, Math.round(k * 100) / 100);
}

/**
 * Un guardián, por su clave, con todos los fotogramas de su hoja a su tamaño (`k`): de ahí salen
 * sus ataques de más (`ataquesGuardianes.ts`).
 */
export function guardianHoja(key: string): {
  art: FoeArt;
  cuadros: readonly PixelBuffer[];
  k: number;
} {
  const base = GUARDIAN_ART[key]!();
  const k = guardianDe(key)?.rival.crece ?? 1;
  const cuadros = CUADROS.get(base) ?? [];
  return {
    art: crecido(base, k),
    cuadros: k === 1 ? cuadros : cuadros.map((b) => agranda(b, k)),
    k,
  };
}

/** El guardián de cada rumbo (su dibujo, en `art/bosses.ts`). */
export const GUARDIAN_OF = {
  bosque: 'colmillo',
  sierra: 'blanca',
  marismas: 'juncal',
  ruinas: 'ceniza',
} as const satisfies Record<Heading, string>;
