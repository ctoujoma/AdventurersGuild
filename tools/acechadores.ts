// La maqueta de los acechadores (lobo, trasgo cuchillero y degollador; `docs/combate-rumbo.md`, parte
// 2b), con los dibujos, el escenario y los efectos del visor. Ya está en el juego
// (`src/art/acechadores.ts`, los colores elegidos); esto queda como registro de la elección.
// `node tools/textos/esbuild.mjs tools/acechadores.ts acechadores <carpeta>` deja los fotogramas de
// cada escena (`<id>/0000.png…`) y los colores a elegir (`color-<id>.png`).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { contrabandistaArt, expFoeArt } from '../src/art/expFoes';
import type { FoeArt, FoePose } from '../src/art/foes';
import { FEET_Y, fightSprites, HAND, type FightPose } from '../src/art/heroes/hero';
import { PixelBuffer } from '../src/art/pixel';
import type { Heading } from '../src/core/model';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import { giroDe, posturaDe } from '../src/world/enMano';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { escenaDe } from '../src/world/visor/galeria';
import { foeFrame, heroOf, SWING } from '../src/world/visor/gente';
import { iluminar, lucesDe } from '../src/world/visor/luces';
import { tintColor } from '../src/world/visor/luz';
import { luzKey, put, putRot, tinted } from '../src/world/visor/pintar';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../src/world/visor/vfx';
import type { Spr } from '../src/world/visor/vfx-util';
import { WEAPONS, type WeaponId } from '../src/world/weapons';
import { png } from './visor-png';

const FPS = 15;
const DUR = 7;
const W = ESCRITORIO.w;

// ---- Colores: el dibujo de siempre con otro tono.
type Tono = { hue: number; sat: number; luz: number };
function hsl(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - (c / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
/** Pasa los píxeles que dice `si` a `t` (tono, saturación y cuánta luz de la suya). */
function tinte(b: PixelBuffer, t: Tono, si: (r: number, g: number, b: number) => boolean) {
  const out = b.clone();
  for (let i = 0; i < out.data.length; i++) {
    const c = out.data[i]!;
    if (!(c >>> 24)) continue;
    const [r, g, bl] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
    if (!si(r, g, bl)) continue;
    const l = (Math.max(r, g, bl) + Math.min(r, g, bl)) / 510;
    const [R, G, B] = hsl(t.hue, t.sat, Math.min(0.95, l * t.luz)).map((v) => Math.round(v * 255));
    out.data[i] = ((c >>> 24) << 24) | (B! << 16) | (G! << 8) | R!;
  }
  return out;
}
/** El enemigo con todos sus fotogramas pasados por `f` (cada uno, una vez). */
function cada(a: FoeArt, f: (b: PixelBuffer) => PixelBuffer): FoeArt {
  const m = new Map<PixelBuffer, PixelBuffer>();
  const g = (b: PixelBuffer) => m.get(b) ?? (m.set(b, f(b)), m.get(b)!);
  const poses = Object.fromEntries(Object.entries(a.poses).map(([k, b]) => [k, g(b)]));
  const seq = Object.fromEntries(Object.entries(a.seq ?? {}).map(([k, bs]) => [k, bs!.map(g)]));
  return { ...a, poses: poses as FoeArt['poses'], seq };
}
const pelo = (r: number, g: number) => !(r > 115 && r > g * 1.8);
const verde = (r: number, g: number, b: number) => g > r + 6 && g > b;

// ---- El trasgo, sin garrote y con un cuchillo: lo que se borra y dónde va la hoja, por fotograma.
type Corte = { r: [number, number, number, number][]; x: number; y: number; deg: number };
const QUIETO: Corte = {
  r: [
    [25, 0, 31, 12],
    [26, 13, 31, 14],
  ],
  x: 26,
  y: 12,
  deg: 25,
};
const CORTES: Record<string, Corte> = {
  windup0: {
    r: [
      [12, 0, 20, 5],
      [17, 6, 20, 6],
    ],
    x: 21,
    y: 6,
    deg: -50,
  },
  windup1: {
    r: [
      [2, 3, 13, 5],
      [2, 6, 10, 6],
      [2, 7, 9, 8],
    ],
    x: 14,
    y: 4,
    deg: -75,
  },
  strike0: { r: [[32, 4, 44, 16]], x: 32, y: 12, deg: 92 },
  strike1: { r: [[34, 7, 44, 17]], x: 34, y: 12, deg: 98 },
  strike2: { r: [[23, 13, 31, 22]], x: 23, y: 16, deg: 115 },
  strike3: { r: [[27, 10, 34, 18]], x: 27, y: 13, deg: 95 },
};
/** Las filas de cada fotograma en su calco (van a ras de abajo). */
const FILAS: Record<string, number> = { windup0: 27, windup1: 25 };
function conCuchillo(a: FoeArt): FoeArt {
  const pon = (src: PixelBuffer, c: Corte, filas = 22) => {
    // Hueco a la derecha, para que quepa la hoja.
    const b = src.clone();
    const oy = src.h - filas;
    for (const [x0, y0, x1, y1] of c.r)
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) if (b.inside(x, y + oy)) b.clear(x, y + oy);
    const d = WEAPONS.daga;
    putRot(b, d.img, c.x, c.y + oy, d.px, d.py, c.deg);
    return b;
  };
  const s = a.seq!;
  const q = new Map<PixelBuffer, PixelBuffer>();
  const quieto = (b: PixelBuffer) => q.get(b) ?? (q.set(b, pon(b, QUIETO)), q.get(b)!);
  const seq = {
    ...s,
    idle: s.idle!.map(quieto),
    windup: s.windup!.map((b, i) => pon(b, CORTES[`windup${i}`]!, FILAS[`windup${i}`])),
    strike: s.strike!.map((b, i) => pon(b, CORTES[`strike${i}`]!)),
  };
  return {
    ...a,
    seq,
    poses: {
      ...a.poses,
      idle: seq.idle[0]!,
      idle2: seq.idle[2]!,
      windup: seq.windup[1]!,
      strike: seq.strike[1]!,
    },
  };
}

const lobo = expFoeArt('bosque', 0).art;
const gris = expFoeArt('sierra', 0).art;
const trasgo = expFoeArt('sierra', 1).art;
const manto = contrabandistaArt(0);
const L = (a: FoeArt, t: Tono) => cada(a, (b) => tinte(b, t, pelo));
const T = (t: Tono) => cada(conCuchillo(trasgo), (b) => tinte(b, t, verde));
const C = (t: Tono) => cada(manto, (b) => tinte(b, t, verde));

const COLORES: Record<string, FoeArt> = {
  lobo_hoy: lobo,
  lobo_a: L(lobo, { hue: 28, sat: 0.38, luz: 1 }),
  lobo_b: L(lobo, { hue: 14, sat: 0.5, luz: 1 }),
  lobo_c: L(lobo, { hue: 240, sat: 0.14, luz: 0.55 }),
  gris_hoy: gris,
  gris_a: L(gris, { hue: 32, sat: 0.3, luz: 1 }),
  gris_b: L(gris, { hue: 16, sat: 0.4, luz: 1 }),
  gris_c: L(gris, { hue: 225, sat: 0.14, luz: 0.55 }),
  trasgo_hoy: trasgo,
  trasgo_a: T({ hue: 62, sat: 0.5, luz: 1.05 }),
  trasgo_b: T({ hue: 44, sat: 0.55, luz: 1.05 }),
  trasgo_c: T({ hue: 76, sat: 0.45, luz: 0.8 }),
  degollador_hoy: manto,
  degollador_a: C({ hue: 240, sat: 0.12, luz: 0.7 }),
  degollador_b: C({ hue: 354, sat: 0.6, luz: 0.75 }),
  degollador_c: C({ hue: 275, sat: 0.35, luz: 0.8 }),
};

// ---- La escena: dos de delante y dos detrás; el acechador salta sobre el primero de atrás.
const at = (s: number, t0: number, d: number) => (s - t0) / d;
const entre = (s: number, a: number, b: number) => s >= a && s < b;
const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));

interface H {
  cls: ClassId;
  x: number;
  arma: WeaponId;
}
const HEROES: H[] = [
  { cls: 'explorador', x: 34, arma: 'arco' },
  { cls: 'mago', x: 64, arma: 'baston' },
  { cls: 'picaro', x: 146, arma: 'daga' },
  { cls: 'guerrero', x: 134, arma: 'espada' },
];
const HONDO = [0, 2, -3, 3];

interface Escena {
  heading: Heading;
  hour: number;
  quien: FoeArt;
  otros: FoeArt[];
  trampa?: boolean;
}
const ESCENAS: Record<string, Escena> = {
  lobo: { heading: 'bosque', hour: 16, quien: COLORES.lobo_a!, otros: [lobo, lobo] },
  trampa: {
    heading: 'bosque',
    hour: 16,
    quien: COLORES.lobo_a!,
    otros: [lobo, lobo],
    trampa: true,
  },
  trasgo: { heading: 'sierra', hour: 11, quien: COLORES.trasgo_a!, otros: [trasgo, trasgo] },
  degollador: {
    heading: 'ruinas',
    hour: 18.5,
    quien: COLORES.degollador_a!,
    otros: [contrabandistaArt(3), contrabandistaArt(1)],
  },
};

const AVISA = 0.7;
const SALTA = 2.5;
const CAE = 3.05;
const GIRA = 5.05;

function cuadro(v: Visor, e: Escena, s: number): PixelBuffer {
  const m = escenaDe({ heading: e.heading, hour: e.hour });
  const b = v.frame(m, s, { hour: e.hour });
  const l = v.luz(m, { hour: e.hour });
  const lk = luzKey(l);
  const floor = v.e.feet;
  const maga = HEROES[1]!;
  const x0 = 282;
  const x1 = e.trampa ? 104 : maga.x + 27;
  const vuelo = tramo(s, SALTA, CAE);
  const caido = s >= CAE;
  const qx = x0 - vuelo * (x0 - x1);
  const qy = floor - 1 - Math.sin(vuelo * Math.PI) * 48;
  // Sus golpes una vez dentro (en la trampa, ninguno: está clavado).
  const muerde = e.trampa ? -1 : [CAE, 4.05, 6.3].find((t0) => entre(s, t0, t0 + 0.45));
  // El guerrero se gira y va a por él (con la trampa no hace falta).
  const va = e.trampa ? 0 : tramo(s, GIRA, GIRA + 0.45);
  const tajo = !e.trampa && entre(s, 5.75, 6.15);
  const flechas = e.trampa ? [3.9, 5.3] : [];
  const herido =
    (!e.trampa && entre(s, 5.85, 6.25)) ||
    flechas.some((f) => entre(s, f + 0.35, f + 0.7)) ||
    (e.trampa && entre(s, CAE, CAE + 0.45));
  let foe: FoePose = 'idle';
  let u = 0;
  if (entre(s, AVISA, SALTA)) [foe, u] = ['windup', tramo(s, AVISA, SALTA)];
  else if (entre(s, SALTA, CAE)) [foe, u] = ['strike', 0.1];
  else if (herido) [foe, u] = ['hurt', 0.3];
  else if (muerde !== undefined && muerde > 0) [foe, u] = ['strike', at(s, muerde, 0.45)];

  const qimg = tinted(foeFrame(e.quien, foe, u, s), l, lk);
  const q: Spr = {
    img: qimg,
    x: Math.round(qx),
    feet: Math.round(qy),
    fx: e.quien.foot,
    fy: qimg.h - 1,
    left: true,
  };

  // Los de delante se pegan como siempre.
  const pares = [186, 226].map((x, j) => {
    const w = e.otros[j]!;
    const p = ((s + j * 0.9) % 2.2) - 1.2;
    const g: [FoePose, number] =
      p > 0 && p < 0.35
        ? ['windup', p / 0.35]
        : p >= 0.35 && p < 0.75
          ? ['strike', (p - 0.35) / 0.4]
          : ['idle', 0];
    const img = tinted(foeFrame(w, g[0], g[1], s + j * 0.4), l, lk);
    return {
      img,
      x: x - (g[0] === 'strike' ? 5 : 0),
      feet: floor + (j ? 3 : -1),
      fx: w.foot,
      fy: img.h - 1,
      left: true,
    } as Spr;
  });

  const heroes = HEROES.map((h, i) => {
    let x = h.x;
    let left = false;
    let pose: FightPose = 'ready';
    const p = (s + i * 0.7) % 2;
    if (i >= 2 && !(i === 3 && va > 0))
      pose = entre(p, 1.2, 1.5) ? 'windup' : entre(p, 1.5, 1.8) ? 'strike' : 'ready';
    if (i === 1 && muerde !== undefined && muerde > 0) {
      pose = 'ready';
      x -= 3;
    }
    if (i === 3 && va > 0) {
      left = true;
      x -= Math.round(va * 14);
      pose = entre(s, 5.5, 5.75) ? 'windup' : tajo ? 'strike' : 'ready';
    }
    if (i === 0)
      for (const f of flechas)
        if (entre(s, f - 0.4, f)) pose = 'windup';
        else if (entre(s, f, f + 0.3)) pose = 'strike';
    const o = heroOf({
      id: `galeria-${h.cls}`,
      name: '',
      seed: `galeria-${h.cls}`,
      cls: h.cls,
      sex: 'f',
      fate: 'ok',
    });
    const po = posturaDe(h.arma, pose);
    const img = tinted(fightSprites(o.look, o.marks)[po], l, lk);
    return { h, po, spr: { img, x, feet: floor + HONDO[i]!, fx: 9, fy: FEET_Y, left } as Spr };
  });

  const mg = heroes[1]!.spr;
  const fx: Fx[] = [
    { k: 'arco', x0, x1, floor, h: 48, color: 'rojo', a: at(s, AVISA, SALTA - AVISA) },
    { k: 'firma', x: mg.x, floor, rx: 8, color: 'rojo', a: at(s, AVISA, CAE - AVISA) },
    { k: 'icono', x: x0, y: floor - qimg.h - 4, color: 'rojo', a: at(s, AVISA, SALTA - AVISA) },
    { k: 'dust', x: x0, y: floor, a: at(s, SALTA, 0.5), w: 10 },
    { k: 'dust', x: x1, y: floor, a: at(s, CAE, 0.6), w: 14 },
  ];
  if (entre(s, SALTA, CAE)) {
    const pts: [number, number][] = [];
    for (let i = 8; i >= 1; i--) {
      const k = tramo(s - i * 0.025, SALTA, CAE);
      pts.push([x0 - k * (x0 - x1), floor - 10 - Math.sin(k * Math.PI) * 48]);
    }
    fx.push({ k: 'estela', pts, color: 'rojo' });
  }
  if (e.trampa) {
    fx.push({ k: 'cepo', x: x1, floor, cierra: caido ? s - CAE : -1, t: s });
    fx.push({
      k: 'golpe',
      x: x1,
      y: floor - 4,
      color: 'morado',
      a: at(s, CAE, 0.5),
      big: true,
      seed: 2,
    });
    if (s >= CAE + 0.1) fx.push({ k: 'estado', estado: 'clavado', spr: q, t: s - CAE, seed: 1 });
    for (const f of flechas) {
      fx.push({ k: 'bolt', what: 'flecha', x0: 42, x1: x1 - 12, y: floor - 13, a: at(s, f, 0.35) });
      fx.push({
        k: 'golpe',
        x: x1 - 8,
        y: floor - 13,
        color: 'naranja',
        a: at(s, f + 0.35, 0.4),
        seed: 4,
        lado: -1,
      });
    }
  } else {
    fx.push({
      k: 'golpe',
      x: mg.x + 7,
      y: floor - 14,
      color: 'rojo',
      a: at(s, CAE, 0.5),
      big: true,
      seed: 3,
      lado: 1,
    });
    for (const t0 of [4.05, 6.3])
      fx.push({ k: 'impact', x: mg.x + 5, y: floor - 13, a: at(s, t0 + 0.12, 0.3), big: false });
    fx.push({ k: 'impact', x: q.x + 10, y: floor - 13, a: at(s, 5.85, 0.3), big: true });
  }

  drawFxSuelo(b, fx, l);
  const pon = (x: Spr) => put(b, x.img, x.x, x.feet, x.fx, x.fy, x.left);
  const ponH = (h: (typeof heroes)[number]) => {
    pon(h.spr);
    const wp = WEAPONS[h.h.arma];
    const hd = HAND[h.po];
    const dx = hd.x - 9;
    putRot(
      b,
      wp.img,
      h.spr.x + (h.spr.left ? -dx : dx),
      h.spr.feet - FEET_Y + hd.y,
      wp.px,
      wp.py,
      giroDe(h.h.arma, h.po, SWING),
      h.spr.left,
      (c) => tintColor(c, l),
    );
  };
  const cola: [number, () => void][] = [
    ...heroes.map((h): [number, () => void] => [h.spr.feet, () => ponH(h)]),
    ...pares.map((p): [number, () => void] => [p.feet, () => pon(p)]),
  ];
  // En el aire, por delante de todos; en tierra, en su sitio.
  cola.push([vuelo > 0 && vuelo < 1 ? 999 : floor + 1, () => pon(q)]);
  for (const [, f] of cola.sort((a, c) => a[0] - c[0])) f();
  drawFxScene(b, fx, l);
  iluminar(b, [...heroes.map((h) => h.spr), ...pares, q], lucesDe(fx), floor, l.night);
  drawFxGlow(b, fx, l);
  return b;
}

/** Solo la franja de la pelea (el cielo de arriba sobra). */
function recorta(b: PixelBuffer, y0: number, h: number): PixelBuffer {
  const o = new PixelBuffer(b.w, h);
  o.data.set(b.data.subarray(y0 * b.w, (y0 + h) * b.w));
  return o;
}

setBeta(true);
const [out = 'acechadores', solo] = process.argv.slice(2);
for (const [id, e] of Object.entries(ESCENAS)) {
  if (solo && solo !== id) continue;
  const dir = `${out}/${id}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const v = new Visor(ESCRITORIO);
  for (let i = 0; i < DUR * FPS; i++) {
    const b = cuadro(v, e, i / FPS);
    writeFileSync(
      `${dir}/${String(i).padStart(4, '0')}.png`,
      png(recorta(b, v.e.feet - 92, Math.min(112, b.h - v.e.feet + 92)), 3),
    );
  }
}
if (!solo)
  for (const [id, a] of Object.entries(COLORES)) {
    const fs = [a.poses.idle, a.seq!.windup!.at(-1)!, a.seq!.strike![1]!];
    const o = new PixelBuffer(
      fs.reduce((n, f) => n + f.w + 2, 0),
      Math.max(...fs.map((f) => f.h)),
    );
    let x = 0;
    for (const f of fs) {
      put(o, f, x, o.h - 1, 0, f.h - 1);
      x += f.w + 2;
    }
    writeFileSync(`${out}/color-${id}.png`, png(o, 4, true));
  }
console.log('hecho', W);
