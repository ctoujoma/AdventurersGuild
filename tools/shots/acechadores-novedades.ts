// Las imágenes del aviso «acechadores» (25 dic): recortes del visor de 140 × 120 a ×6 (840 × 720),
// de peleas de expedición de verdad (con Beta) en las que el acechador salta y cae en la Trampa.
// `node tools/textos/esbuild.mjs tools/shots/acechadores-novedades.ts an <carpeta>`; luego, a jpg en
// `src/assets/novedades/acechadores-*.jpg`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { acechadorArt } from '../../src/art/acechadores';
import { alpha, PixelBuffer } from '../../src/art/pixel';
import { LIBRE } from '../../src/core/arboles';
import { battleSetup } from '../../src/core/expedition';
import { newGame } from '../../src/core/game';
import type { Expedition, Heading, Hero } from '../../src/core/model';
import { generateHero } from '../../src/core/generate';
import { Rng } from '../../src/core/rng';
import { setBeta } from '../../src/core/motor/beta';
import { ESCRITORIO } from '../../src/world/visor/encuadre';
import { Visor } from '../../src/world/visor/escena';
import type { MarchNow } from '../../src/world/visor/marcha';
import { scriptOf } from '../../src/world/visor/replay';
import { png } from '../visor-png';

setBeta(true);
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const T = { bosque: 'bosque', sierra: 'monte', marismas: 'pantano', ruinas: 'ruina' } as const;
const crop = (b: PixelBuffer, x0: number, y0: number, w: number, h: number) => {
  const o = new PixelBuffer(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) o.data[y * w + x] = b.data[(y0 + y) * b.w + x0 + x]!;
  return o;
};
const save = (n: string, b: PixelBuffer) => writeFileSync(`${dir}/${n}.png`, png(b, 6));

const base = (heading: Heading): MarchNow => ({
  seed: 'acechadores',
  terrain: T[heading],
  crew: [],
  mode: 'walk',
  night: false,
  home: false,
  foe: 'bestia',
  wild: 0.4,
  hour: 11,
  weather: 'claro',
  day: 6,
  heading,
});

// 1 · Los tres, de pie en el camino.
{
  const v = new Visor(ESCRITORIO);
  v.frame(base('bosque'), 0);
  const b = v.frame(base('bosque'), 1);
  const arts = ['lobo_acechador', 'trasgo_cuchillero', 'degollador'].map(
    (f) => acechadorArt(f)!.poses.idle,
  );
  let x = Math.round(160 - (arts.reduce((a, s) => a + s.w, 0) - 24) / 2);
  for (const a of arts) {
    for (let y = 0; y < a.h; y++)
      for (let i = 0; i < a.w; i++) {
        const c = a.data[y * a.w + a.w - 1 - i]!;
        const [px, py] = [x + i, ESCRITORIO.feet - a.h + y];
        if (alpha(c) > 128 && b.inside(px, py)) b.data[py * b.w + px] = c;
      }
    x += a.w - 12;
  }
  save('tres', crop(b, 90, 66, 140, 120));
}

/** Una pelea de ese rumbo con esa semilla: su guion y cómo enseñarla. */
function pelea(heading: Heading, foe: number, seed: string, trampa: boolean) {
  const s = newGame(seed);
  if (trampa) s.arbol = LIBRE;
  const clases = ['guerrero', 'explorador', 'mago', 'clerigo'] as const;
  const heroes = clases.map((cls, i) => ({
    ...generateHero(new Rng(`${seed}-${cls}`), `h${i}`, { cls, rank: 2, tab: 0 }),
    lvl: 10,
    ...(trampa && cls === 'explorador' ? { kit: { rama: 'trampero', ataque: 'trampa' } } : {}),
  })) as Hero[];
  s.heroes = heroes;
  const ids = heroes.map((h) => h.id);
  const e = { heading, heroIds: ids, seed, hours: 30 } as Expedition;
  const sim = battleSetup(s, e, 6, foe);
  const sc = scriptOf(sim, ids, sim.units.filter((u) => u.side === 'e').length);
  const m: MarchNow = {
    ...base(heading),
    crew: heroes.map((h) => ({
      id: h.id,
      name: h.name,
      seed: h.id,
      cls: h.cls,
      sex: h.sex,
      fate: 'ok',
    })),
    mode: 'fight',
    rival: { heading, idx: foe },
    sim,
    pace: 1,
  };
  return { m, sc };
}

/** Corre la pelea hasta esos segundos y guarda el recorte de cada uno. */
function fotos(n: string, m: MarchNow, ats: number[]) {
  const v = new Visor(ESCRITORIO);
  const fin = Math.max(...ats);
  for (let t = 0; t <= fin + 0.05; t += 0.05) {
    const b = v.frame(m, t);
    ats.forEach((at, i) => {
      if (Math.abs(t - at) < 0.025) save(`${n}-${i}`, crop(b, 76, 66, 140, 120));
    });
  }
}

// 2 · El salto por encima de la primera línea. 3 · El que cae en la Trampa.
for (const [n, heading, foe, trampa] of [
  ['salto', 'bosque', 0, false],
  ['trampa', 'sierra', 1, true],
] as const) {
  let hechas = 0;
  for (let i = 0; i < 20 && hechas < 3; i++) {
    const { m, sc } = pelea(heading, foe, `${n}-${i}`, trampa);
    const at = trampa
      ? sc.cepos?.find((c) => c.cierra !== undefined)?.cierra
      : sc.foes.flatMap((f) => f.trips ?? []).find((x) => x.salto && !x.cepo)?.at;
    if (at === undefined) continue;
    console.log(n, i, at);
    fotos(
      `${n}-${hechas++}`,
      m,
      trampa ? [at - 0.8, at + 0.3, at + 0.7, at + 1.1] : [at + 0.15, at + 0.3, at + 0.45],
    );
  }
}

// 4 · La manada, cada uno a por uno.
fotos('manada', pelea('sierra', 0, 'manada-1', false).m, [5, 6.2, 7.4, 8.6, 9.8, 11, 15, 17]);
