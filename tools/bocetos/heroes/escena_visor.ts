import { writeFileSync, mkdirSync } from 'node:fs';
import { png } from '../../visor-png';
import { ESCRITORIO } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import type { MarchNow } from '../../../src/world/visor/marcha';
const [dir, conGente] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const crew: MarchNow['crew'] = conGente === '1' ? [
  { id: 'a', name: 'G', seed: 'g-1', cls: 'guerrero', sex: 'm', fate: 'ok' },
  { id: 'b', name: 'P', seed: 'p-1', cls: 'picaro', sex: 'm', fate: 'ok' },
] : [];
const base: MarchNow = { seed: 'escena-rework', terrain: 'pantano', crew, mode: 'walk', night: false, home: false, foe: 'bandido', wild: 0.5, hour: 16, weather: 'claro', day: 3, rival: { heading: 'marismas', idx: 2, guardian: false } } as MarchNow;
const v = new Visor(ESCRITORIO);
let k = 0;
const shot = (m: MarchNow, t: number) => { writeFileSync(`${dir}/${String(k++).padStart(3, '0')}.png`, png(v.frame(m, t), 1, false)); };
for (let i = 0; i < 40; i++) shot(base, i / 10);                       // andando
const fight = { ...base, mode: 'fight' } as MarchNow;
for (let i = 0; i < 50; i++) shot(fight, 4 + i / 10);                  // pelea
const won = { ...base, mode: 'walk', won: true } as MarchNow;
for (let i = 0; i < 40; i++) shot(won, 9 + i / 10);                    // ganada
