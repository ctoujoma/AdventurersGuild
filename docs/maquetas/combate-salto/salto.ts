// Fotogramas de un salto (el cuerpo a cuerpo salta adelante y atrás) con el visor de verdad, en
// el encuadre de la pelea en directo (escritorio ×5, móvil ×2). Desde la raíz:
// `node tools/textos/esbuild.mjs docs/maquetas/combate-salto/salto.ts salto <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../../../tools/visor-png';
import { foeUnits } from '../../../src/core/combat';
import { fightRoster } from '../../../src/core/chains';
import { newGame } from '../../../src/core/game';
import { setBeta } from '../../../src/core/motor/beta';
import type { BossFight } from '../../../src/core/model';
import { ida, lineaHeroe, lineasEnemigos, GOLPE } from '../../../src/core/filas';
import { encuadreHueco, AUMENTO } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import { coloca } from '../../../src/world/visor/gente';
import { stubScript } from '../../../src/world/visor/replay';
import { aumentoQueCabe } from '../../../src/ui/lienzo';
import { atrasDe, bossNow, dollOf } from '../../../src/ui/jefeVisor';
import type { MarchNow } from '../../../src/world/visor/marcha';

setBeta(true);
const [dir = 'salto'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const boss = 'reina';
const s = newGame('salto');
const fight: BossFight = { boss, place: 'cripta', won: false, heroes: fightRoster(s.heroes) } as BossFight;
const units = foeUnits(boss, 3, 4);
const arts = units.map((u) => dollOf(boss, u));
const atras = units.map(atrasDe);
const N = fight.heroes.length;
const sc = stubScript(N, arts.length, true, 100);
const heroes = s.heroes;
sc.heroes.forEach((t, i) => {
  t.row = heroes[i] ? lineaHeroe(heroes[i]!).row : 1;
  t.acts = [];
  t.taken = [];
});
const lf = lineasEnemigos(units.map((u) => ({ ranged: u.ranged, foe: u.foe })));
sc.foes.forEach((t, j) => {
  t.row = lf[j]!.row;
  t.acts = [];
  t.taken = [];
  t.downAt = Infinity;
});
// El primero de delante salta a por el primer enemigo de delante; luego, un esqueleto a por él.
const hi = sc.heroes.findIndex((t) => t.row === 0);
const fj = sc.foes.findIndex((t) => t.row === 0);
const g = ida(0, 0);
sc.heroes[hi]!.trips = [{ at: 1, go: g, back: g, to: fj }];
sc.heroes[hi]!.acts.push({ at: 1 + g, kind: 'golpe', blows: [{ to: fj, amount: 0, crit: false }] });
sc.foes[fj]!.trips = [{ at: 3, go: g, back: g, to: hi }];
sc.foes[fj]!.acts.push({ at: 3 + g, kind: 'golpe', blows: [{ to: hi, amount: 0, crit: false }] });
const momentos: [string, number][] = [
  ['heroe-ida', 1 + g / 2],
  ['heroe-golpe', 1 + g + 0.15],
  ['heroe-vuelta', 1 + g + GOLPE + g / 2],
  ['enemigo-ida', 3 + g / 2],
  ['enemigo-vuelta', 3 + g + GOLPE + g / 2],
  ['quietos', 0.5],
];
for (const [W, H, wide, tag] of [
  [1280, 536, true, 'esc'],
  [420, 586, false, 'mov'],
] as const) {
  const filas = { paso: wide ? 19 : 11, movil: !wide };
  const mk = (at: number): MarchNow => ({
    ...bossNow(s, fight, true),
    foes: arts,
    vivo: { script: sc, at, entrada: 2.6, jefe: boss, atras, filas },
  });
  const ks = wide ? [...AUMENTO.jefe, 2, 1] : [...AUMENTO.movil, 1];
  const k = aumentoQueCabe(ks, W, H, wide, (e) => coloca(e, mk(0), arts, N).cabe);
  const e = encuadreHueco(W, H, k, wide);
  const v = new Visor(e);
  console.log(tag, 'x' + k);
  for (const [n, at] of momentos)
    writeFileSync(`${dir}/${n}-${tag}.png`, png(v.frame(mk(at), 10 + at, { travel: 0 }), k));
}
