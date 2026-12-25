// «Bajo tierra» de las sanguijuelas (`core/combat.ts`, `vaPorAbajo`): cuánto cambia las peleas de las
// marismas y cómo se ve. `node tools/textos/esbuild.mjs tools/tunel.ts tunel mide [n]` (con y sin él, a
// varios niveles) o `… tunel <carpeta> [movil]` (los fotogramas de la escena, para un vídeo, y una hoja).
import { mkdirSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import { Combat } from '../src/core/combat';
import { battleSetup } from '../src/core/expedition';
import { newGame } from '../src/core/game';
import { generateHero } from '../src/core/generate';
import type { Expedition, Hero } from '../src/core/model';
import { setBeta } from '../src/core/motor/beta';
import { Rng } from '../src/core/rng';
import { FOES, type FoeDef } from '../src/data/enemigos';
import { ESCRITORIO, MOVIL } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import { scriptOf } from '../src/world/visor/replay';
import { png } from './visor-png';

setBeta(true);
const [que = 'mide', arg] = process.argv.slice(2);
const IX = 0;
const CLASES = ['guerrero', 'explorador', 'mago', 'clerigo'] as const;

function pelea(seed: string, lvl: number, dist: number) {
  const s = newGame(seed);
  const heroes = CLASES.map((cls, i) => ({
    ...generateHero(new Rng(`${seed}-${cls}`), `h${i}`, { cls, rank: 2, tab: 0 }),
    lvl,
  })) as Hero[];
  s.heroes = heroes;
  const e = {
    heading: 'marismas',
    heroIds: heroes.map((h) => h.id),
    seed,
    hours: 30,
  } as Expedition;
  return { heroes, sim: battleSetup(s, e, dist, IX) };
}

if (que === 'mide') {
  const n = Number(arg ?? 150);
  const F = FOES as Record<string, FoeDef>;
  const ficha = F.sanguijuelas!;
  const [, tunel] = ficha.moves;
  const casos: [string, FoeDef][] = [
    ['sin él', { ...ficha, moves: ficha.moves.slice(0, 1) }],
    ...[0.9, 1.2].map((power): [string, FoeDef] => [
      `con él, ${power}`,
      { ...ficha, moves: [ficha.moves[0]!, { ...tunel!, power }] },
    ]),
  ];
  for (const [lvl, dist] of [
    [3, 4],
    [5, 6],
    [8, 9],
    [10, 12],
  ] as const)
    for (const [txt, def] of casos) {
      F.sanguijuelas = def;
      let [gana, vida, dura] = [0, 0, 0];
      let foes = 0;
      for (let k = 0; k < n; k++) {
        const { sim } = pelea(`tn-${k}`, lvl, dist);
        foes += sim.units.filter((u) => u.side === 'e').length;
        const c = new Combat(sim);
        while (!c.result) c.tick();
        const hs = c.units.filter((u) => u.side === 'h');
        gana += c.result.won ? 1 : 0;
        vida += hs.reduce((a, u) => a + Math.max(0, u.hp) / u.max, 0) / hs.length;
        dura += c.t;
      }
      const m = (x: number, d = 0) => (x / n).toFixed(d);
      console.log(
        `nv${lvl} día ${dist} · ${txt.padEnd(12)} gana ${m(gana * 100)} % · vida ${m(vida * 100)} % · ${m(dura)} s · ${m(foes, 1)} sanguijuelas`,
      );
    }
} else {
  mkdirSync(que, { recursive: true });
  const E = arg === 'movil' ? MOVIL : ESCRITORIO;
  for (let k = 0; k < 30; k++) {
    const { heroes, sim } = pelea(`tv-${k}`, 8, 6);
    const ids = heroes.map((h) => h.id);
    const sc = scriptOf(sim, ids, sim.units.filter((u) => u.side === 'e').length);
    const at = sc.foes.flatMap((f) => f.trips ?? []).find((x) => x.tunel)?.at;
    if (at === undefined) continue;
    const m = {
      heading: 'marismas',
      hour: 11,
      weather: 'claro',
      terrain: 'pantano',
      foe: 'sierpe',
      wild: 0.4,
      night: false,
      home: false,
      day: 6,
      seed: 'tunel',
      crew: heroes.map((h) => ({
        id: h.id,
        name: h.name,
        seed: h.id,
        cls: h.cls,
        sex: h.sex,
        fate: 'ok',
      })),
      mode: 'fight',
      rival: { heading: 'marismas', idx: 0 },
      sim,
      pace: 1,
    } as unknown as MarchNow;
    const v = new Visor(E);
    let n = 0;
    const ats = [-0.6, 0.15, 0.3, 0.7, 1, 1.25, 1.4, 1.6, 2.1, 2.45, 2.9, 3.75].map((x) => at + x);
    const hoja = new PixelBuffer(E.w * 3 + 4, (E.h + 2) * 4);
    for (let t = 0; t <= ats.at(-1)! + 0.05; t += 0.05) {
      const b = v.frame(m, t);
      if (t > at - 1.2) writeFileSync(`${que}/v${String(++n).padStart(3, '0')}.png`, png(b, 3));
      ats.forEach((x, i) => {
        if (Math.abs(t - x) < 0.025)
          hoja.blit(b, (i % 3) * (E.w + 2), Math.floor(i / 3) * (E.h + 2));
      });
    }
    writeFileSync(`${que}/tunel.png`, png(hoja, 2));
    console.log('semilla', k, 'a los', at, 's');
    break;
  }
}
