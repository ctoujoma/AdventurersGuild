// Las animaciones de `tools/fuego.html` (página para decidir el fuego): arder en el cuerpo, de tres
// maneras, y los jefes que cambian el cielo a media vida. Pintadas con el visor de verdad; el estar
// ardiendo es una maqueta (aún no está en `world/visor/`).
// `node tools/textos/esbuild.mjs tools/fuego-maqueta.ts fuego <carpeta>` deja una tira por animación.
import { mkdirSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import type { Heading } from '../src/core/model';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { drawGaleria, GALERIA, type Puesto } from '../src/world/visor/galeria';
import type { MarchNow } from '../src/world/visor/marcha';
import { hash } from '../src/world/visor/tonos';
import { col, dot, eachEdge, eachSolid, type Spr } from '../src/world/visor/vfx-util';
import { png } from './visor-png';

const [dir] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
const e = ESCRITORIO;
const LLAMA = ['#fff1a8', '#fee761', '#feae34', '#f77622', '#e43b44'].map(col);
const HUMO = col('#5a6988');

/** Una lengua de fuego: ancha abajo, en punta arriba, que se mece. */
function lengua(b: PixelBuffer, x: number, y: number, h: number, t: number, i: number): void {
  const alto = Math.max(1, Math.round(h * (0.65 + 0.35 * Math.sin(t * 11 + i * 2.3))));
  for (let k = 0; k <= alto; k++) {
    const u = k / alto;
    const ancho = Math.round((1 - u) * (h > 5 ? 1.6 : 0.6));
    const mece = Math.round(Math.sin(t * 9 + i + k * 0.7) * u * 1.4);
    for (let d = -ancho; d <= ancho; d++)
      dot(
        b,
        x + d + mece,
        y - k,
        LLAMA[Math.min(4, Math.floor(u * 3.2) + (Math.abs(d) === ancho && ancho > 0 ? 2 : 0))]!,
      );
  }
}
function chispas(b: PixelBuffer, s: Spr, t: number, n: number, alto: number): void {
  for (let i = 0; i < n; i++) {
    const u = (t * (0.8 + hash(i) * 0.5) + hash(i + 9)) % 1;
    const x = s.x + (hash(i + 3) - 0.5) * s.img.w * 0.8 + Math.sin(u * 6 + i) * 2;
    const y = s.feet - s.fy * (0.3 + hash(i + 5) * 0.6) - u * alto;
    dot(b, x, y, u > 0.75 ? HUMO : LLAMA[Math.min(4, 1 + Math.floor(u * 5))]!);
  }
}
type Modo = 'llamitas' | 'brasas' | 'antorcha';
function arde(b: PixelBuffer, s: Spr, t: number, modo: Modo): void {
  const arriba: [number, number][] = [];
  eachEdge(s, (x, y, up) => up && arriba.push([x, y]));
  if (modo === 'llamitas') {
    // Cuatro o cinco lenguas cortas repartidas por hombros y espalda, y chispas.
    const n = Math.max(4, Math.round(s.img.w / 7));
    for (let i = 0; i < n; i++) {
      const p = arriba[Math.floor(((i + 0.5) / n) * arriba.length)];
      if (p) lengua(b, p[0], p[1] + 1, 4, t, i);
    }
    chispas(b, s, t, 6, 12);
  } else if (modo === 'brasas') {
    // Solo el borde encendido a ratos y brasas que suben.
    eachEdge(s, (x, y, up, side) => {
      if ((up || side) && hash(x * 7 + y * 13 + Math.floor(t * 8)) < 0.22)
        dot(b, x, y, LLAMA[hash(x + y) < 0.5 ? 2 : 3]!);
    });
    chispas(b, s, t, 12, 18);
  } else {
    // Arde entero: lenguas altas en todo lo de arriba y a los pies.
    const n = Math.max(7, Math.round(s.img.w / 4));
    for (let i = 0; i < n; i++) {
      const p = arriba[Math.floor(((i + 0.5) / n) * arriba.length)];
      if (p) lengua(b, p[0], p[1] + 1, 9, t, i);
    }
    for (let i = 0; i < 5; i++) lengua(b, s.x + (i - 2) * (s.img.w / 6), s.feet + 1, 5, t, i + 20);
    chispas(b, s, t, 12, 20);
  }
  void eachSolid;
}

const N = 20;
/** Una tira de fotogramas (uno debajo de otro), recortada. */
function tira(
  id: string,
  x0: number,
  y0: number,
  w: number,
  h: number,
  n: number,
  f: (i: number) => PixelBuffer,
) {
  const out = new PixelBuffer(w, h * n);
  for (let i = 0; i < n; i++) {
    const b = f(i);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) out.data[(i * h + y) * w + x] = b.data[(y0 + y) * b.w + x0 + x]!;
  }
  writeFileSync(`${dir}/${id}.png`, png(out, 1));
  console.log(id, w, h, n);
}

const X0 = Math.round(e.w * 0.27);
const W = Math.round(e.w * 0.52);
const Y0 = e.feet - 66;
const H = 76;
const quieto = GALERIA.find((g) => g.id === 'm_veneno')!;
for (const modo of ['llamitas', 'brasas', 'antorcha'] as const)
  for (const hour of [13, 23]) {
    const v = new Visor(e);
    tira(`arde-${modo}-${hour}`, X0, Y0, W, H, N, (i) => {
      const t = i / 10;
      let p: Puesto | undefined;
      const b = drawGaleria(
        v,
        { ...quieto, make: (q) => ((p = q), []) },
        { heading: 'bosque', hour },
        t,
        t,
      );
      arde(b, p!.heroe, t, modo);
      arde(b, p!.enemigo, t + 3, modo);
      return b;
    });
  }
/** Un golpe de la galería y, desde `desde`, a quién le queda ardiendo. */
function golpe(id: string, quien: 'heroe' | 'enemigo', desde: number, heading: Heading) {
  const g = GALERIA.find((x) => x.id === id)!;
  const v = new Visor(e);
  tira(`golpe-${id}`, X0, Y0, W, H, 34, (i) => {
    const s = i / 10;
    let p: Puesto | undefined;
    const b = drawGaleria(
      v,
      {
        ...g,
        make: (q, x) => {
          p = q;
          return x < g.dur ? g.make!(q, x) : [];
        },
        ...(g.actores ? { actores: (x: number) => (x < g.dur ? g.actores!(x) : {}) } : {}),
      },
      { heading, hour: 18 },
      s,
      s,
    );
    if (s >= desde) arde(b, p![quien], s, 'llamitas');
    return b;
  });
}
golpe('bola_fuego', 'enemigo', 1.1, 'bosque');
golpe('aliento_fuego', 'heroe', 0.9, 'ruinas');

// Los cielos: el guardián antes y después de media vida.
const T = { bosque: 'bosque', sierra: 'monte', marismas: 'pantano', ruinas: 'ruina' } as const;
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'c', name: 'O', seed: 'odo-11', cls: 'mago', sex: 'm', fate: 'ok' },
];
const pelea = (heading: Heading, idx: number, tormenta: boolean): MarchNow => ({
  seed: 'fuego-cielos',
  terrain: T[heading],
  crew,
  mode: 'fight',
  night: false,
  home: false,
  foe: 'bestia',
  wild: 0.7,
  hour: 13,
  weather: 'claro',
  day: 12,
  heading,
  rival: { heading, idx, guardian: true, ...(tormenta ? { tormenta } : {}) },
});
const cielo = (id: string, h: Heading, idx: number, hora?: number) => {
  const v = new Visor(e);
  const n = 16;
  tira(`cielo-${id}`, Math.round(e.w * 0.17), 4, 210, e.feet + 6, n, (i) => {
    const t = i * 0.25;
    const cambia = t >= 1.5;
    const k = Math.max(0, Math.min(1, (t - 1.5) / 1.5));
    return v.frame(pelea(h, idx, cambia && !hora), t, hora ? { hour: 13 + (hora - 13) * k } : {});
  });
};
cielo('sierra', 'sierra', 2);
cielo('bosque', 'bosque', 2);
cielo('ruinas', 'ruinas', 1, 23);
