// La maqueta de los ataques de área de los enemigos (`docs/combate-rumbo.md`, parte 2b, sección 5):
// los ocho, con los dibujos, el escenario y los efectos del visor. Nada de esto está en el juego.
// `node tools/textos/esbuild.mjs tools/areas.ts areas <carpeta> [escena]` deja los fotogramas de
// cada escena (`<id>/0000.png…`).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { bossFoeArt } from '../src/art/bossCalco';
import { tinyMask } from '../src/art/digits';
import { expFoeArt, expGuardianArt } from '../src/art/expFoes';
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
import { luzAt, tintColor } from '../src/world/visor/luz';
import { climaFase, type Invoca } from '../src/world/visor/cielo-fase';
import { luzKey, put, putRot, tinted } from '../src/world/visor/pintar';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../src/world/visor/vfx';
import { drawFuego } from '../src/world/visor/vfx-fuego';
import { col, dot, type Spr } from '../src/world/visor/vfx-util';
import { WEAPONS, type WeaponId } from '../src/world/weapons';
import { png } from './visor-png';

const FPS = 15;
const DUR = 6.4;
const AVISA = 0.5;
const PEGA = 2.1;

const entre = (s: number, a: number, b: number) => s >= a && s < b;
const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
const at = (s: number, t0: number, d: number) => (s - t0) / d;

const HEROES: { cls: ClassId; x: number; arma: WeaponId; z: number }[] = [
  { cls: 'explorador', x: 34, arma: 'arco', z: 0 },
  { cls: 'mago', x: 64, arma: 'baston', z: 2 },
  { cls: 'picaro', x: 146, arma: 'daga', z: -3 },
  { cls: 'guerrero', x: 122, arma: 'espada', z: 3 },
];
const TODOS = [0, 1, 2, 3];
const DELANTE = [2, 3];

/** Un golpe que se ve: cuándo, a quién y cuánto. */
interface Golpe {
  t: number;
  a: number;
  n: number;
  /** El color de la cifra (si no, blanco). */
  color?: string;
}
interface Escena {
  heading: Heading;
  hour: number;
  quien: () => FoeArt;
  /** A quién avisa (el aro azul en el suelo). */
  a: number[];
  golpes: Golpe[];
  x?: number;
}
const fuerte = (ids: number[], n: number, dt = 0.12): Golpe[] =>
  ids.map((a, i) => ({ t: PEGA + 0.35 + i * dt, a, n: n + ((a * 3) % 5) }));

const ESCENAS: Record<string, Escena> = {
  aliento: {
    heading: 'ruinas',
    hour: 18.5,
    quien: () => expGuardianArt('ruinas', 0),
    a: DELANTE,
    golpes: [
      ...fuerte(DELANTE, 34),
      ...[3.3, 4, 4.7, 5.4].map((t) => ({ t, a: 3, n: 5, color: '#f77622' })),
    ],
  },
  aliento_helado: {
    heading: 'sierra',
    hour: 11,
    quien: () => bossFoeArt('dragona'),
    a: TODOS,
    golpes: fuerte([2, 3, 1, 0], 17),
    x: 262,
  },
  lamento: {
    heading: 'ruinas',
    hour: 21.5,
    quien: () => bossFoeArt('reina'),
    a: TODOS,
    golpes: fuerte([2, 3, 1, 0], 8),
  },
  ola: {
    heading: 'marismas',
    hour: 9,
    quien: () => expGuardianArt('marismas', 1),
    a: TODOS,
    golpes: fuerte([2, 3, 1, 0], 16, 0.2),
  },
  zarpazo: {
    heading: 'bosque',
    hour: 16,
    quien: () => expFoeArt('bosque', 2).art,
    a: DELANTE,
    golpes: fuerte(DELANTE, 31),
  },
  granizo: {
    heading: 'sierra',
    hour: 14,
    quien: () => bossFoeArt('dragona'),
    a: TODOS,
    golpes: [1, 3, 0, 2, 3, 1].map((a, i) => ({
      t: PEGA + 0.5 + i * 0.5,
      a,
      n: 11 + ((i * 5) % 4),
    })),
    x: 262,
  },
  lluvia: {
    heading: 'ruinas',
    hour: 18.5,
    quien: () => expGuardianArt('ruinas', 0),
    a: [0, 1],
    golpes: [0, 1, 2, 3, 4].flatMap((i) => [
      { t: PEGA + 0.5 + i * 0.75, a: 0, n: 5, color: '#f77622' },
      { t: PEGA + 0.6 + i * 0.75, a: 1, n: 5, color: '#f77622' },
    ]),
  },
  barrido: {
    heading: 'bosque',
    hour: 16,
    quien: () => expFoeArt('bosque', 4).art,
    a: TODOS,
    golpes: fuerte([2, 3, 1, 0], 21),
  },
};

const CIELO: Record<string, Invoca> = { granizo: 'ventisca', lluvia: 'ceniza' };

function cifra(b: PixelBuffer, n: string, x: number, y: number, color: string) {
  const m = tinyMask(n);
  const x0 = Math.round(x - m.w / 2);
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < m.w && j < 5 && m.on(i, j);
  for (let j = -1; j <= 5; j++)
    for (let i = -1; i <= m.w; i++) {
      if (on(i, j)) dot(b, x0 + i, y + j, col(color));
      else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))
        dot(b, x0 + i, y + j, col('#181425'));
    }
}
/** Pasa el dibujo a frío (aterido) o a violeta (sin fuerza); `k`, cuánto. */
function teñido(src: PixelBuffer, [R, G, B]: [number, number, number], k: number): PixelBuffer {
  const o = src.clone();
  for (let i = 0; i < o.data.length; i++) {
    const c = o.data[i]!;
    const [r, g, bl] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
    if (!(c >>> 24) || r + g + bl < 150) continue;
    const m = (v: number, a: number) => Math.round(v + (a - v) * k);
    o.data[i] = ((c >>> 24) << 24) | (m(bl, B) << 16) | (m(g, G) << 8) | m(r, R);
  }
  return o;
}

function cuadro(v: Visor, id: string, e: Escena, s: number): PixelBuffer {
  const m = escenaDe({ heading: e.heading, hour: e.hour });
  const b = v.frame(m, s, { hour: e.hour });
  const l = v.luz(m, { hour: e.hour });
  const lk = luzKey(l);
  const floor = v.e.feet;
  const quien = e.quien();
  const dura = id === 'granizo' ? 3.2 : id === 'lluvia' ? 0.8 : 1.3;
  let [foe, u]: [FoePose, number] = ['idle', 0];
  if (entre(s, AVISA, PEGA)) [foe, u] = ['windup', tramo(s, AVISA, PEGA)];
  else if (entre(s, PEGA, PEGA + Math.min(dura, 1.4)))
    [foe, u] = ['strike', tramo(s, PEGA, PEGA + Math.min(dura, 1.4)) * 0.99];
  const qimg = tinted(foeFrame(quien, foe, u, s), l, lk);
  const qx = e.x ?? 226;
  const q: Spr = { img: qimg, x: qx, feet: floor, fx: quien.foot, fy: qimg.h - 1, left: true };

  const tocado = (i: number) => e.golpes.find((g) => g.a === i && entre(s, g.t, g.t + 0.3));
  const heroes = HEROES.map((h, i) => {
    let x = h.x;
    // La ola se lleva a los de delante; vuelven andando a su sitio.
    let anda = false;
    if (id === 'ola' && DELANTE.includes(i)) {
      const t0 = PEGA + 0.4 + (i === 3 ? 0.2 : 0);
      const ida = tramo(s, t0, t0 + 0.5);
      const vuelta = tramo(s, t0 + 1.5, t0 + 3);
      x -= Math.round((1 - (1 - ida) ** 2) * (1 - vuelta) * 34);
      anda = ida > 0 && vuelta < 1;
    }
    const helado = id === 'aliento_helado' && s > PEGA + 0.5;
    // Aterido, el golpe se prepara y sale a la mitad de velocidad.
    const ritmo = helado ? 0.45 : 1;
    const p = (s * ritmo + i * 0.55) % 1.8;
    let pose: FightPose = entre(p, 1, 1.3) ? 'windup' : entre(p, 1.3, 1.6) ? 'strike' : 'ready';
    if (tocado(i) && !tocado(i)!.color) {
      pose = 'ready';
      x -= 3;
    }
    if (anda) pose = 'ready';
    const o = heroOf({
      id: `galeria-${h.cls}`,
      name: '',
      seed: `galeria-${h.cls}`,
      cls: h.cls,
      sex: 'f',
      fate: 'ok',
    });
    const po = posturaDe(h.arma, pose);
    let img = tinted(fightSprites(o.look, o.marks)[po], l, lk);
    if (helado) img = teñido(img, [150, 210, 245], 0.4);
    if (id === 'lamento' && s > PEGA + 0.6) img = teñido(img, [150, 120, 190], 0.32);
    const spr: Spr = { img, x, feet: floor + h.z, fx: 9, fy: FEET_Y, left: false };
    return { h, i, po, spr, pega: pose === 'strike' && p < 1.45 && p > 1.3 };
  });
  const de = (i: number) => heroes[i]!.spr;

  const fx: Fx[] = [
    {
      k: 'icono',
      x: qx,
      y: floor - qimg.h - 2,
      color: 'azul',
      a: at(s, AVISA, PEGA - AVISA),
    },
    ...e.a.map((i): Fx => ({
      k: 'firma',
      x: de(i).x,
      floor,
      rx: 9,
      color: 'azul',
      a: at(s, AVISA, PEGA - AVISA),
    })),
  ];
  const G = at(s, PEGA, 1.5);
  if (id === 'aliento' || id === 'aliento_helado') {
    const ms = quien.breath!.mouths;
    const mo = ms[foe === 'strike' ? Math.min(ms.length - 1, Math.floor(u * ms.length)) : 0]!;
    fx.push({
      k: 'breath',
      kind: quien.breath!.kind,
      x: qx - (mo.x - quien.foot),
      y: floor - (qimg.h - 1) + mo.y,
      tx: id === 'aliento' ? 134 : 60,
      ty: floor - 3,
      floor,
      a: at(s, PEGA + 0.1, 1.2),
      seed: 3,
    });
  }
  if (id === 'aliento') {
    if (entre(s, PEGA + 0.7, DUR - 0.5))
      fx.push({
        k: 'brasas',
        x: 113,
        y: floor - 3,
        w: 20,
        h: 5,
        a: 0.15 + (((s - PEGA) * 0.5) % 0.6),
        seed: 4,
        n: 14,
      });
    if (s > PEGA + 0.6)
      fx.push({ k: 'arde', spr: de(3), t: s, f: tramo(DUR - s, 0.2, 1) * 0.9, seed: 2 });
  }
  if (id === 'aliento_helado')
    for (const i of TODOS)
      fx.push({
        k: 'escarcha',
        x: de(i).x,
        feet: floor + HEROES[i]!.z,
        a: at(s, PEGA + 0.5, 4.2),
        seed: i,
        spr: de(i),
      });
  if (id === 'lamento') {
    fx.push({ k: 'lamento', x: qx - 6, y: floor - qimg.h + 14, x1: 34, floor, a: G, seed: 2 });
    for (const i of TODOS)
      fx.push({
        k: 'escarcha',
        x: de(i).x,
        feet: floor + HEROES[i]!.z,
        a: at(s, PEGA + 0.5, 4),
        seed: i,
        spr: de(i),
        tono: 'violeta',
      });
  }
  if (id === 'ola')
    fx.push({
      k: 'ola',
      x0: qx - 12,
      x1: 26,
      floor: floor + 1,
      a: at(s, PEGA + 0.1, 1.6),
      seed: 2,
    });
  if (id === 'zarpazo')
    DELANTE.forEach((i, j) => {
      const t0 = PEGA + 0.3 + j * 0.12;
      fx.push({ k: 'claw', x: de(i).x + 2, y: floor - 14, dir: 1, a: at(s, t0, 0.45) });
      fx.push({
        k: 'golpe',
        x: de(i).x + 6,
        y: floor - 14,
        color: 'azul',
        a: at(s, t0, 0.5),
        big: true,
        seed: i,
        lado: 1,
      });
      fx.push({ k: 'dust', x: de(i).x - 2, y: floor, a: at(s, t0, 0.5), w: 6 });
    });
  if (id === 'granizo')
    for (const g of e.golpes) {
      const x = de(g.a).x;
      fx.push({ k: 'firma', x, floor, rx: 7, color: 'azul', a: at(s, g.t - 0.5, 0.5) });
      fx.push({
        k: 'granizo',
        x0: x - 9,
        x1: x + 9,
        floor,
        a: at(s, g.t - 0.35, 1.3),
        seed: g.t * 10,
      });
      fx.push({
        k: 'golpe',
        x: x + 4,
        y: floor - 20,
        color: 'azul',
        a: at(s, g.t, 0.4),
        seed: g.t * 7,
      });
    }
  if (id === 'lluvia' && s > PEGA) {
    // La nube de ceniza encendida que cae sobre una zona, y lo que arde debajo.
    const f = Math.min(tramo(s, PEGA, PEGA + 0.5), tramo(DUR - s, 0, 0.6));
    for (let i = 0; i < 120 * f; i++) {
      const r = Math.sin(i * 91.7) * 43758.5;
      const fr = r - Math.floor(r);
      const k = (s * (0.55 + fr * 0.5) + fr * 7) % 1;
      const x = 20 + ((i * 29.3 + fr * 11) % 64) - k * 5 + Math.sin(k * 9 + i) * 1.5;
      const y = floor - 84 + k * 88;
      const c =
        i % 4 === 0 ? '#fee761' : i % 4 === 1 ? '#f77622' : i % 4 === 2 ? '#8b9bb4' : '#5a6988';
      dot(b, Math.round(x), Math.round(y), col(c));
      if (i % 3) dot(b, Math.round(x) + 1, Math.round(y), col(c));
      if (i % 4 === 1) dot(b, Math.round(x), Math.round(y) - 1, col('#a22633'));
    }
    fx.push({
      k: 'brasas',
      x: 20,
      y: floor - 3,
      w: 58,
      h: 6,
      a: 0.15 + (((s - PEGA) * 0.5) % 0.6),
      seed: 8,
      n: 18,
    });
    for (const i of [0, 1]) fx.push({ k: 'arde', spr: de(i), t: s + i, f: f * 0.8, seed: i });
  }
  if (id === 'barrido') {
    fx.push({ k: 'coletazo', x0: qx - 16, x1: 26, floor, a: at(s, PEGA + 0.15, 1.1), seed: 2 });
    fx.push({ k: 'dust', x: qx - 26, y: floor, a: at(s, PEGA + 0.2, 0.6), w: 18 });
  }

  // La Dragona de Ceniza, siempre en llamas (como en el juego, `gente.ts`).
  if (quien.arde) fx.push({ k: 'arde', spr: q, t: s, f: 1, seed: 5, entera: true });
  drawFxSuelo(b, fx, l);
  const pon = (x: Spr) => put(b, x.img, x.x, x.feet, x.fx, x.fy, x.left);
  const cola: [number, () => void][] = [
    [
      floor + 1,
      () => {
        pon(q);
        for (const f of fx) if (f.k === 'arde' && f.spr === q) drawFuego(b, f);
      },
    ],
    ...heroes.map((h): [number, () => void] => [
      h.spr.feet,
      () => {
        pon(h.spr);
        const wp = WEAPONS[h.h.arma];
        const hd = HAND[h.po];
        putRot(
          b,
          wp.img,
          h.spr.x + hd.x - 9,
          h.spr.feet - FEET_Y + hd.y,
          wp.px,
          wp.py,
          giroDe(h.h.arma, h.po, SWING),
          false,
          (c) => tintColor(c, l),
        );
        for (const f of fx) if (f.k === 'arde' && f.spr === h.spr) drawFuego(b, f);
      },
    ]),
  ];
  for (const [, f] of cola.sort((a, c) => a[0] - c[0])) f();
  drawFxScene(b, fx, l);
  iluminar(b, [...heroes.map((h) => h.spr), q], lucesDe(fx), floor, l.night);
  drawFxGlow(b, fx, l);
  // Las cifras: las que recibe el grupo y, en el Lamento, lo poco que pega después.
  for (const g of e.golpes) {
    const k = tramo(s, g.t, g.t + 0.8);
    if (k > 0 && k < 1)
      cifra(b, String(g.n), de(g.a).x, Math.round(floor - 36 - k * 9), g.color ?? '#ff5c5c');
  }
  if (id === 'lamento')
    for (const i of DELANTE)
      for (let c = 0; c < 4; c++) {
        const t0 = c * 1.8 + 1.35 - i * 0.55;
        const k = tramo(s, t0, t0 + 0.7);
        if (k > 0 && k < 1)
          cifra(
            b,
            t0 > PEGA + 0.4 ? '9' : '14',
            qx - 34 - (i - 2) * 14,
            Math.round(floor - 44 - k * 8),
            t0 > PEGA + 0.4 ? '#b9a2d8' : '#ffffff',
          );
      }
  return b;
}

/** Solo la franja de la pelea (el cielo de arriba sobra). */
function recorta(b: PixelBuffer, y0: number, h: number): PixelBuffer {
  const o = new PixelBuffer(b.w, h);
  o.data.set(b.data.subarray(y0 * b.w, (y0 + h) * b.w));
  return o;
}

setBeta(true);
const [out = 'areas', solo] = process.argv.slice(2);
for (const [id, e] of Object.entries(ESCENAS)) {
  if (solo && solo !== id) continue;
  const dir = `${out}/${id}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const v = new Visor(ESCRITORIO);
  // Los de la segunda fase, con el cielo que trae el jefe.
  const cielo = CIELO[id];
  if (cielo) v.luz = () => luzAt(e.hour, climaFase(cielo));
  for (let i = 0; i < DUR * FPS; i++) {
    const b = cuadro(v, id, e, i / FPS);
    writeFileSync(
      `${dir}/${String(i).padStart(4, '0')}.png`,
      png(recorta(b, v.e.feet - 96, Math.min(116, b.h - v.e.feet + 96)), 3),
    );
  }
}
console.log('hecho');
