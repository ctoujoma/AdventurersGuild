/**
 * La foto de cada banda de los asaltos para su ficha del bestiario (usuario, 26 dic): los seis
 * juntos, cada banda a su manera, de noche y con la misma luz que las peleas (`luces.ts`: el fuego
 * enciende los cantos y los bultos, y cada uno tira su sombra).
 */
import { bandido } from '../../art/bandas';
import { upsideDown } from '../../art/foes';
import {
  FEET_Y,
  HAND,
  breathe,
  fightSprites,
  heroSprites,
  type FightPose,
} from '../../art/heroes/hero';
import { P } from '../../art/palette';
import { PixelBuffer, rgba } from '../../art/pixel';
import { BANDAS } from '../../core/bandas';
import type { Heading } from '../../core/model';
import { ARMA_MANO } from '../armaMano';
import { WEAPONS } from '../weapons';
import { encuadre } from './encuadre';
import { Visor } from './escena';
import { hearth } from './fuego';
import { escenaDe } from './galeria';
import { SWING, shadow } from './gente';
import { luzKey, put, putRot, tinted } from './pintar';
import { tintColor, type Luz } from './luz';
import { iluminar, type LuzFx } from './luces';
import type { Spr } from './vfx-util';

const E = encuadre(160, 92, 0.34, 0.56, 0.86);
/** Los fotogramas del bucle: el fuego baila y ellos respiran. */
const PASOS = 6;

/** Cómo sale uno: en guardia (con su arma), de frente, brindando, sentado o colgado de una rama. */
type Pose = FightPose | 'frente' | 'alto' | 'bebe' | 'sentado' | 'colgado';

/** Quién (su puesto en la banda), dónde pisa y cómo. */
interface Puesto {
  i: number;
  x: number;
  y: number;
  pose: Pose;
  left?: true;
}

/** Un trasto de la foto: su dibujo, el medio y dónde apoya. */
interface Trasto {
  img: PixelBuffer;
  x: number;
  y: number;
  /** Por delante de la gente (los que se sientan, de cintura para arriba, van detrás). */
  delante?: true;
}

interface Foto {
  heading: Heading;
  gente: readonly Puesto[];
  trastos?: readonly Trasto[];
  /** La hoguera (en el suelo) y las antorchas (la llama). */
  hoguera?: { x: number; y: number };
  luces: readonly LuzFx[];
}

const pinta = (w: number, h: number, f: (b: PixelBuffer) => void) => {
  const b = new PixelBuffer(w, h);
  f(b);
  return b;
};

const cajon = (w: number, h: number) =>
  pinta(w, h, (b) => {
    b.rect(0, 0, w, h, P.black);
    b.rect(1, 1, w - 2, h - 2, P.oak);
    for (let y = 4; y < h - 1; y += 4) b.rect(1, y, w - 2, 1, P.bark);
    b.rect(1, 1, w - 2, 1, P.clay);
    for (const x of [1, w - 3]) {
      b.rect(x, 1, 2, h - 2, P.umber);
      b.set(x, 2, P.fog);
      b.set(x, h - 3, P.fog);
    }
  });

const barril = pinta(14, 16, (b) => {
  b.rect(1, 0, 12, 16, P.black);
  b.rect(0, 3, 14, 10, P.black);
  b.rect(2, 1, 10, 14, P.oak);
  b.rect(1, 4, 12, 8, P.oak);
  b.rect(3, 1, 2, 14, P.clay);
  b.rect(9, 1, 3, 14, P.umber);
  for (const y of [3, 11]) b.rect(1, y, 12, 1, P.steel);
});

/** Un saco lleno, con unas monedas que se le caen. */
const saco = pinta(16, 13, (b) => {
  b.rect(3, 3, 10, 10, P.black);
  b.rect(2, 5, 12, 7, P.black);
  b.rect(6, 0, 4, 4, P.black);
  b.rect(4, 4, 8, 8, P.clay);
  b.rect(3, 6, 10, 5, P.clay);
  b.rect(4, 5, 3, 5, P.tan);
  b.rect(7, 1, 2, 2, P.tan);
  b.rect(6, 3, 4, 1, P.wine);
  for (const [x, y] of [
    [0, 12],
    [14, 12],
    [15, 11],
  ] as const)
    b.set(x, y, P.gold);
});

/** Una peña con el canto de arriba claro. */
const pena = (w: number, h: number) =>
  pinta(w, h, (b) => {
    for (let y = 0; y < h; y++) {
      const m = Math.max(0, 3 - y);
      b.rect(m, y, w - m * 2, 1, P.black);
      if (y && w - m * 2 > 2)
        b.rect(m + 1, y, w - m * 2 - 2, 1, y < 3 ? P.fog : y < h * 0.6 ? P.steel : P.slate);
    }
    for (let x = 5; x < w - 4; x += 7) b.rect(x, 3 + (x % 3), 3, 1, P.slate);
  });

/**
 * Un árbol seco y retorcido: el tronco, a la derecha, y una rama gorda hacia la izquierda que se
 * afina hasta la punta (por arriba, casi llana: es donde se posan o de donde cuelgan).
 */
const seco = (w: number, h: number, rama: number) =>
  pinta(w, h, (b) => {
    const x0 = w - 24;
    /** Un palo que se afina y se tuerce, de (x, y) hacia (dx, dy), en `n` pasos. */
    const palito = (x: number, y: number, dx: number, dy: number, n: number, g: number) => {
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const t = Math.max(1, Math.round(g * (1 - u)));
        const X = Math.round(x + dx * k + Math.sin(u * 5) * 1.5);
        const Y = Math.round(y + dy * k + Math.sin(u * 4) * 1.5);
        b.rect(X - 1, Y - 1, t + 2, t + 2, P.black);
      }
      for (let k = 0; k < n - 1; k++) {
        const u = k / n;
        const t = Math.max(1, Math.round(g * (1 - u)));
        const X = Math.round(x + dx * k + Math.sin(u * 5) * 1.5);
        const Y = Math.round(y + dy * k + Math.sin(u * 4) * 1.5);
        b.rect(X, Y, t, t, P.umber);
        b.set(X, Y, P.rust);
      }
    };
    // Las ramas de arriba y las que salen de la gorda.
    palito(x0 + 6, rama + 4, 0.7, -0.9, 14, 5);
    palito(x0 + 4, rama + 6, 0.9, 0.35, 16, 4);
    // El tronco, con su vaivén, y las raíces.
    const eje = (y: number) => x0 + Math.round(Math.sin(y / 11) * 2.2);
    const medio = (y: number) => {
      const pie = Math.max(0, y - (h - 9));
      return 4 + Math.round((y / h) * 2 + (pie * pie) / 9);
    };
    for (let y = rama; y < h; y++) b.rect(eje(y) - medio(y) - 1, y, medio(y) * 2 + 2, 1, P.black);
    for (let y = rama + 1; y < h; y++) {
      const [e, m] = [eje(y), medio(y)];
      b.rect(e - m, y, m * 2, 1, P.umber);
      b.rect(e - m, y, 2, 1, P.rust);
      if (y % 4) b.set(e + ((y >> 2) % 3) - 1, y, P.bark);
      b.rect(e + m - 2, y, 2, 1, P.bark);
    }
    // Un nudo.
    b.rect(eje(rama + 26) - 2, rama + 25, 4, 4, P.bark);
    b.rect(eje(rama + 26) - 1, rama + 26, 2, 2, P.black);
    // La rama gorda: la punta sube un poco.
    for (let x = 0; x <= x0; x++) {
      const u = x / x0;
      const g = 1 + Math.round(u * u * 5);
      const y = rama - (x < 10 ? Math.round((10 - x) / 3) : 0);
      b.rect(x, y, 1, g + 3, P.black);
      b.rect(x, y + 1, 1, g + 1, P.umber);
      b.set(x, y + 1, P.rust);
      if (x % 9 > 5) b.set(x, y + 1 + (g >> 1), P.bark);
    }
    for (const [u, dx, n] of [
      [0.12, -0.5, 7],
      [0.36, 0.4, 8],
      [0.8, -0.3, 9],
    ] as const)
      palito(Math.round(x0 * u), rama + 4, dx, 0.8, n, 2);
  });

/** Un farol en el suelo, encendido. */
const farol = pinta(7, 10, (b) => {
  b.rect(2, 0, 3, 1, P.black);
  b.rect(0, 1, 7, 9, P.black);
  b.rect(1, 2, 5, 1, P.steel);
  b.rect(1, 3, 5, 5, P.gold);
  b.rect(2, 4, 3, 3, P.lemon);
  b.rect(3, 3, 1, 5, P.white);
});

/** Un asta sin bandera: solo la cuerda, que cuelga. */
const asta = pinta(9, 74, (b) => {
  b.rect(3, 0, 3, 74, P.black);
  b.rect(4, 1, 1, 72, P.tan);
  b.rect(3, 0, 3, 3, P.gold);
  for (let y = 4; y < 24; y++) b.set(6 + (y > 8 ? 1 : 0) + (y > 18 ? 1 : 0), y, P.sand);
});

/** Una antorcha clavada (la llama la pone `llama`). */
const palo = pinta(4, 26, (b) => {
  b.rect(0, 0, 4, 26, P.black);
  b.rect(1, 1, 2, 24, P.oak);
  b.rect(0, 0, 4, 4, P.bark);
});

const FUEGO = '#ff9a4a';
const LUNA = '#8fb4ff';

/** Las seis, en el orden de `asaltos.bandas`. */
const FOTOS: readonly Foto[] = [
  // El Tuerto Garra celebra un golpe: subido al botín, espada en alto.
  {
    heading: 'bosque',
    trastos: [
      { img: cajon(26, 16), x: 80, y: 76 },
      { img: barril, x: 134, y: 82, delante: true },
      { img: saco, x: 58, y: 82 },
      { img: palo, x: 108, y: 74 },
      { img: farol, x: 32, y: 83 },
    ],
    gente: [
      { i: 0, x: 80, y: 61, pose: 'up' },
      { i: 1, x: 42, y: 77, pose: 'up' },
      { i: 2, x: 124, y: 76, pose: 'alto' },
      { i: 3, x: 135, y: 68, pose: 'bebe', left: true },
      { i: 4, x: 102, y: 82, pose: 'ready', left: true },
      { i: 5, x: 22, y: 81, pose: 'ready' },
    ],
    luces: [
      { x: 108, y: 46, color: FUEGO, r: 92, k: 0.95 },
      { x: 32, y: 78, color: FUEGO, r: 40, k: 0.6 },
    ],
  },
  // Los Cuervo, posados en el árbol seco, a la luna.
  {
    heading: 'sierra',
    trastos: [
      { img: seco(112, 66, 14), x: 100, y: 80 },
      { img: farol, x: 86, y: 82 },
      { img: pena(24, 12), x: 24, y: 78 },
    ],
    gente: [
      { i: 1, x: 56, y: 31, pose: 'ready' },
      { i: 2, x: 78, y: 31, pose: 'frente' },
      { i: 3, x: 104, y: 31, pose: 'ready', left: true },
      { i: 5, x: 24, y: 67, pose: 'windup' },
      { i: 4, x: 104, y: 82, pose: 'ready', left: true },
      { i: 0, x: 66, y: 83, pose: 'ready' },
    ],
    luces: [
      { x: 24, y: 6, color: LUNA, r: 120, k: 0.75 },
      { x: 86, y: 76, color: FUEGO, r: 44, k: 0.7 },
    ],
  },
  // Las Ratas, unas encima de otras.
  {
    heading: 'marismas',
    trastos: [
      { img: saco, x: 36, y: 82 },
      { img: saco, x: 128, y: 80 },
      { img: palo, x: 48, y: 74 },
    ],
    gente: [
      { i: 1, x: 65, y: 82, pose: 'alto' },
      { i: 2, x: 82, y: 82, pose: 'frente' },
      { i: 3, x: 99, y: 82, pose: 'alto' },
      { i: 4, x: 73, y: 62, pose: 'alto' },
      { i: 5, x: 91, y: 62, pose: 'alto' },
      { i: 0, x: 82, y: 42, pose: 'up' },
    ],
    luces: [{ x: 48, y: 46, color: FUEGO, r: 84, k: 0.9 }],
  },
  // La Compañía forma ante su asta pelada; el embozado, a lo suyo.
  {
    heading: 'ruinas',
    trastos: [
      { img: asta, x: 68, y: 76 },
      { img: pena(26, 16), x: 143, y: 76 },
      { img: palo, x: 116, y: 72 },
    ],
    gente: [
      { i: 3, x: 34, y: 73, pose: 'ready' },
      { i: 4, x: 128, y: 82, pose: 'ready', left: true },
      { i: 5, x: 144, y: 64, pose: 'sentado' },
      { i: 1, x: 54, y: 78, pose: 'ready' },
      { i: 2, x: 105, y: 80, pose: 'ready', left: true },
      { i: 0, x: 80, y: 84, pose: 'frente' },
    ],
    luces: [{ x: 116, y: 44, color: FUEGO, r: 84, k: 0.9 }],
  },
  // Los Lobos aúllan alrededor de la hoguera.
  {
    heading: 'bosque',
    trastos: [
      { img: pena(34, 16), x: 80, y: 72 },
      { img: cajon(20, 10), x: 34, y: 86, delante: true },
      { img: barril, x: 124, y: 85, delante: true },
    ],
    gente: [
      { i: 0, x: 80, y: 57, pose: 'alto' },
      { i: 5, x: 48, y: 72, pose: 'up' },
      { i: 4, x: 146, y: 74, pose: 'ready', left: true },
      { i: 1, x: 34, y: 77, pose: 'sentado' },
      { i: 2, x: 107, y: 76, pose: 'alto' },
      { i: 3, x: 124, y: 71, pose: 'bebe', left: true },
    ],
    hoguera: { x: 80, y: 84 },
    luces: [{ x: 80, y: 74, color: FUEGO, r: 88, k: 1 }],
  },
  // Mano Negra acecha: dos cuelgan de la rama y los demás salen de lo oscuro.
  {
    heading: 'bosque',
    trastos: [
      { img: seco(150, 76, 4), x: 88, y: 80 },
      { img: farol, x: 88, y: 83 },
    ],
    gente: [
      { i: 2, x: 52, y: 10, pose: 'colgado' },
      { i: 4, x: 108, y: 10, pose: 'colgado', left: true },
      { i: 1, x: 24, y: 76, pose: 'ready' },
      { i: 5, x: 132, y: 78, pose: 'ready', left: true },
      { i: 3, x: 104, y: 82, pose: 'windup', left: true },
      { i: 0, x: 72, y: 84, pose: 'ready' },
    ],
    luces: [
      { x: 88, y: 72, color: FUEGO, r: 72, k: 0.95 },
      { x: 10, y: 0, color: LUNA, r: 90, k: 0.5 },
    ],
  },
];

/** El dibujo de uno en su pose, con sus pies dentro del dibujo. */
function figura(banda: number, p: Puesto, alza: boolean): Omit<Spr, 'x' | 'feet' | 'left'> {
  const q = bandido(banda, BANDAS[banda]!.gente[p.i]!, p.i);
  const suya = (b: PixelBuffer, fy = FEET_Y) => ({ img: alza ? respira(b) : b, fx: 9, fy });
  if (p.pose === 'colgado') {
    const b = fightSprites(q.look, q.marks).ready;
    return { img: cabezaAbajo(b), fx: 9, fy: b.h - 1 - FEET_Y };
  }
  const h = heroSprites(q.look, q.marks);
  if (p.pose === 'frente') return suya(h.idle[0]);
  if (p.pose === 'alto') return suya(h.cheer);
  if (p.pose === 'bebe') return { ...suya(h.drink[alza ? 1 : 0]), fy: h.sit.h - 2 };
  if (p.pose === 'sentado') return { ...suya(h.sit), fy: h.sit.h - 2 };
  return suya(fightSprites(q.look, q.marks)[p.pose]);
}

/** Las variantes, una vez por dibujo (la luz guarda el relieve de cada una). */
const respiros = new WeakMap<PixelBuffer, PixelBuffer>();
const vueltas = new WeakMap<PixelBuffer, PixelBuffer>();
const una = (m: WeakMap<PixelBuffer, PixelBuffer>, f: (b: PixelBuffer) => PixelBuffer) => {
  return (b: PixelBuffer) => {
    let r = m.get(b);
    if (!r) m.set(b, (r = f(b)));
    return r;
  };
};
const respira = una(respiros, breathe);
const cabezaAbajo = una(vueltas, upsideDown);

/** La llama de una antorcha clavada. */
function llama(b: PixelBuffer, x: number, y: number, k: number): void {
  const s = k % 2 ? 1 : 0;
  b.rect(x - 2, y - 3, 4, 4, P.orange);
  b.rect(x - 1 + s, y - 6, 2, 4, P.orange);
  b.rect(x - 1, y - 2, 2, 3, P.lemon);
  b.set(x - s, y - 7 - (k % 3), P.gold);
}

/** Pinta a todos (y sus trastos) en `b`; devuelve los muñecos, para la luz. */
function pegaTodo(b: PixelBuffer, banda: number, k: number, l: Luz): Spr[] {
  const f = FOTOS[banda]!;
  const lk = luzKey(l);
  const sprs: Spr[] = (f.trastos ?? []).map((x) => ({
    img: x.img,
    x: x.x,
    feet: x.y,
    fx: x.img.w >> 1,
    fy: x.img.h - 1,
  }));
  const pon = (delante: boolean) =>
    f.trastos?.forEach((x, n) => {
      const s = sprs[n]!;
      if (!!x.delante === delante) put(b, tinted(s.img, l, lk), s.x, s.feet, s.fx, s.fy);
    });
  pon(false);
  for (const p of f.gente) {
    const s: Spr = {
      ...figura(banda, p, (k + p.i * 2) % PASOS < 3),
      x: p.x,
      feet: p.y,
      left: p.left,
    };
    if (p.y > E.ground + 12) shadow(b, p.x, p.y, 6);
    put(b, tinted(s.img, l, lk), s.x, s.feet, s.fx, s.fy, p.left);
    sprs.push(s);
    if (!(p.pose in HAND)) continue;
    const pose = p.pose as FightPose;
    const arma = ARMA_MANO[bandido(banda, BANDAS[banda]!.gente[p.i]!, p.i).arma] ?? 'daga';
    const w = WEAPONS[arma];
    const hx = (HAND[pose].x - 9) * (p.left ? -1 : 1);
    putRot(
      b,
      w.img,
      p.x + hx,
      p.y - FEET_Y + HAND[pose].y,
      w.px,
      w.py,
      arma === 'arco' ? 0 : SWING[pose],
      p.left,
      (c) => tintColor(c, l),
    );
  }
  pon(true);
  return sprs;
}

const hechas = new Map<number, PixelBuffer[]>();

/** Los fotogramas de la foto de una banda (se hacen una vez). */
export function fotoBanda(banda: number): PixelBuffer[] {
  const hit = hechas.get(banda);
  if (hit) return hit;
  const f = FOTOS[banda] ?? FOTOS[0]!;
  const visor = new Visor(E);
  const m = escenaDe({ heading: f.heading, hour: 21.5 });
  const fondo = visor.frame(m, 1, { hour: 21.5 }).clone();
  const l = visor.luz(m, { hour: 21.5 });
  const out = Array.from({ length: PASOS }, (_, k) => {
    const b = fondo.clone();
    const sprs = pegaTodo(b, banda, k, l);
    const t = 1 - 0.08 * ((k * 2) % 3);
    iluminar(
      b,
      sprs,
      f.luces.map((x) => ({ ...x, k: x.color === LUNA ? x.k : x.k * t })),
      E.feet,
      1,
    );
    // Lo que alumbra, encima y sin teñir.
    for (const x of f.trastos ?? []) {
      if (x.img === palo) llama(b, x.x, x.y - 25, k);
      if (x.img === farol) put(b, farol, x.x, x.y, 3, 9);
    }
    if (f.hoguera) hearth(b, f.hoguera.x, f.hoguera.y, 1, k * 0.2, l, 0);
    return b;
  });
  hechas.set(banda, out);
  return out;
}

const sombras = new Map<number, PixelBuffer>();

/** La misma, en sombra y sin fondo (para la que aún no se conoce). */
export function sombraBanda(banda: number): PixelBuffer {
  const hit = sombras.get(banda);
  if (hit) return hit;
  const b = new PixelBuffer(E.w, E.h);
  const l = new Visor(E).luz(escenaDe({ heading: 'bosque', hour: 12 }), { hour: 12 });
  pegaTodo(b, banda, 0, l);
  const negro = rgba(P.black);
  for (let i = 0; i < b.data.length; i++) if (b.data[i]! >>> 24) b.data[i] = negro;
  sombras.set(banda, b);
  return b;
}
