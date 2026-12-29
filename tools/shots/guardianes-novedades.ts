// Las imágenes del aviso «guardianes» (24 dic): recortes del visor de 210 × 180 a ×4 (840 × 720).
// `node tools/textos/esbuild.mjs tools/shots/guardianes-novedades.ts gn <carpeta>`; luego, a jpg en
// `src/assets/novedades/guardianes-*.jpg`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../visor-png';
import { PixelBuffer, alpha } from '../../src/art/pixel';
import { expGuardianArt } from '../../src/art/expFoes';
import { ESCRITORIO } from '../../src/world/visor/encuadre';
import { Visor } from '../../src/world/visor/escena';
import type { MarchNow } from '../../src/world/visor/marcha';
import type { Heading } from '../../src/core/model';
import { wildAt } from '../../src/ui/expedition';

const [dir] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
const T = { bosque: 'bosque', sierra: 'monte', marismas: 'pantano', ruinas: 'ruina' } as const;
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'T', seed: 'toda-3', cls: 'explorador', sex: 'f', fate: 'ok' },
  { id: 'c', name: 'O', seed: 'odo-11', cls: 'mago', sex: 'm', fate: 'ok' },
];
const base = (heading: Heading, dia: number): MarchNow => ({
  seed: 'novedades-guardianes',
  terrain: T[heading],
  crew,
  mode: 'walk',
  night: false,
  home: false,
  foe: 'bestia',
  wild: wildAt(dia),
  hour: 11,
  weather: 'claro',
  day: dia,
  heading,
});
const frame = (m: MarchNow, t: number) => {
  const v = new Visor(ESCRITORIO);
  v.frame(m, 0);
  return v.frame(m, t);
};
const crop = (b: PixelBuffer, x0: number, y0: number, w: number, h: number) => {
  const o = new PixelBuffer(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) o.data[y * w + x] = b.data[(y0 + y) * b.w + x0 + x]!;
  return o;
};
const paste = (b: PixelBuffer, s: PixelBuffer, x0: number, y0: number, flip = false) => {
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const c = s.data[y * s.w + (flip ? s.w - 1 - x : x)]!;
      if (alpha(c) > 128 && b.inside(x0 + x, y0 + y)) b.data[(y0 + y) * b.w + x0 + x] = c;
    }
};
const save = (name: string, b: PixelBuffer) => writeFileSync(`${dir}/${name}.png`, png(b, 4));
const fight = (heading: Heading, idx: number, vuelta = 0, dia = 10) =>
  frame(
    { ...base(heading, dia), mode: 'fight', rival: { heading, idx, guardian: true, vuelta } },
    1.2,
  );

// 1 · Los tres del bosque, en fila, de pie en el camino.
{
  const b = frame({ ...base('bosque', 6), crew: [] }, 1);
  const feet = ESCRITORIO.feet;
  const arts = [0, 1, 2].map((n) => expGuardianArt('bosque', n).poses.idle);
  const total = arts.reduce((a, x) => a + Math.round(x.w * 0.72), 0) + arts[2]!.w * 0.28;
  let x = Math.round(160 - total / 2);
  for (const a of arts) {
    paste(b, a, x, feet - a.h, true);
    x += Math.round(a.w * 0.72);
  }
  save('tres', crop(b, 55, 20, 210, 180));
}
// 2–4 · Peleas: la Reina de la Cripta, el Viejo Gólem y el gólem en su 2.ª vuelta.
save('conocidos', crop(fight('ruinas', 1), 60, 20, 210, 180));
save('tercero', crop(fight('ruinas', 2, 0, 16), 60, 20, 210, 180));
save('vuelven', crop(fight('ruinas', 2, 2, 24), 60, 20, 210, 180));
// 5 · El bosque el día 4 y el día 16, uno encima del otro.
{
  const o = new PixelBuffer(210, 180);
  paste(o, crop(frame(base('bosque', 4), 1), 55, 72, 210, 90), 0, 0);
  paste(o, crop(frame(base('bosque', 16), 1), 55, 72, 210, 90), 0, 90);
  for (let x = 0; x < 210; x++) o.data[89 * 210 + x] = o.data[90 * 210 + x] = 0xff1a1a1a;
  save('salvaje', o);
}
