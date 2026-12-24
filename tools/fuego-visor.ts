// El fuego en peleas de guardianes de verdad (con Beta): la Dragona de Ceniza en llamas, quien arde
// y los cielos que traen al pasar de fase, sin tormenta y con ella.
// `node tools/textos/esbuild.mjs tools/fuego-visor.ts fv <carpeta>`: por pelea, fotos (antes y
// después de la fase) y, de la Dragona de Ceniza, una tira para animar.
import { mkdirSync, writeFileSync } from 'node:fs';
import { battleSetup } from '../src/core/expedition';
import { newGame } from '../src/core/game';
import type { Expedition, Heading } from '../src/core/model';
import { setBeta } from '../src/core/motor/beta';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import { scriptOf } from '../src/world/visor/replay';
import { png } from './visor-png';

setBeta(true);
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const T = { bosque: 'bosque', sierra: 'monte', marismas: 'pantano', ruinas: 'ruina' } as const;
const PASO = 0.05;

function pelea(id: string, heading: Heading, idx: number, hour: number, o: { tormenta?: true }) {
  const s = newGame('fuego');
  s.heroes.forEach((h) => (h.lvl = 20));
  const heroes = s.heroes.slice(0, 4);
  const ids = heroes.map((h) => h.id);
  const e = { heading, heroIds: ids, seed: 'fuego', hours: 30 } as Expedition;
  const sim = battleSetup(s, e, 7, idx, 1, true, 0.5);
  const sc = scriptOf(sim, ids, sim.units.filter((u) => u.side === 'e').length);
  const fase = sc.foes[0]!.phases?.[0];
  const arde = [...sc.heroes, ...sc.foes].flatMap((t) => t.arde ?? []);
  console.log(id, `T ${sc.T}`, `fase ${fase}`, 'arde', JSON.stringify(arde.slice(0, 6)));
  const m: MarchNow = {
    seed: 'fuego',
    terrain: T[heading],
    crew: heroes.map((h) => ({
      id: h.id,
      name: h.name,
      seed: h.id,
      cls: h.cls,
      sex: h.sex,
      fate: 'ok',
    })),
    mode: 'fight',
    night: false,
    home: false,
    foe: 'grande',
    wild: 0.7,
    hour,
    weather: 'claro',
    day: 12,
    heading,
    rival: { heading, idx, guardian: true, ...o },
    sim,
    pace: 1,
  };
  const v = new Visor(ESCRITORIO);
  const fotos = [
    ['a', (fase ?? 8) - 1],
    ['b', (fase ?? 8) + 6],
    ['c', (arde.find((x) => sc.heroes.some((h) => h.arde?.includes(x))) ?? { from: 5 }).from + 1],
  ] as const;
  let k = 0;
  for (let i = 0; i * PASO < sc.T; i++) {
    const t = i * PASO;
    const b = v.frame(m, t);
    for (const [n, at] of fotos)
      if (Math.abs(t - at) < PASO / 2) writeFileSync(`${dir}/${id}-${n}.png`, png(b, 2));
    if (id.startsWith('ceniza') && t >= fotos[2][1] - 2 && k < 120)
      writeFileSync(`${dir}/${id}-t${String(k++).padStart(3, '0')}.png`, png(b, 1));
  }
}
pelea('ceniza-13', 'ruinas', 0, 13, {});
pelea('ceniza-22', 'ruinas', 0, 22, {});
pelea('reina', 'ruinas', 1, 13, {});
pelea('reina-tormenta', 'ruinas', 1, 13, { tormenta: true });
pelea('jabali', 'bosque', 2, 13, {});
pelea('jabali-tormenta', 'bosque', 2, 13, { tormenta: true });
pelea('dragona', 'sierra', 2, 13, {});
