// Fondos del visor sin el grupo, para pegar encima a los héroes nuevos (escena_heroes.py).
// Uso: node tools/textos/esbuild.mjs tools/bocetos/heroes/escena_visor2.ts <carpeta>
import { writeFileSync, mkdirSync } from 'node:fs';
import { png } from '../../visor-png';
import { ESCRITORIO } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import type { MarchNow } from '../../../src/world/visor/marcha';
const [dir] = process.argv.slice(2);
type Paso = { modo: MarchNow['mode']; won?: boolean; t0: number; n: number };
const ESCENAS: { id: string; m: Partial<MarchNow>; pasos: Paso[] }[] = [
  { id: 'marismas', m: { terrain: 'pantano', foe: 'bandido', hour: 16, weather: 'claro', rival: { heading: 'marismas', idx: 2 } },
    pasos: [{ modo: 'walk', t0: 6, n: 30 }, { modo: 'fight', t0: 4, n: 50 }, { modo: 'walk', won: true, t0: 9, n: 30 }] },
  { id: 'bosque', m: { terrain: 'bosque', foe: 'bestia', hour: 11, weather: 'lluvia', rival: { heading: 'bosque', idx: 1 } },
    pasos: [{ modo: 'walk', t0: 6, n: 24 }, { modo: 'fight', t0: 4, n: 60 }] },
  { id: 'sierra', m: { terrain: 'monte', foe: 'trasgo', hour: 15, weather: 'niebla', rival: { heading: 'sierra', idx: 0 } },
    pasos: [{ modo: 'walk', t0: 6, n: 40 }] },
  { id: 'ruinas', m: { terrain: 'ruina', foe: 'trasgo', hour: 12, weather: 'claro', rival: { heading: 'ruinas', idx: 0 } },
    pasos: [{ modo: 'wait', t0: 6, n: 30 }] },
];
for (const e of ESCENAS) {
  const v = new Visor(ESCRITORIO); // uno por escena: si no, funde una con otra
  mkdirSync(`${dir}/${e.id}`, { recursive: true });
  let k = 0;
  for (const p of e.pasos) {
    const m = { seed: 'escena-' + e.id, crew: [], night: false, home: false, wild: 0.5, day: 3, ...e.m, mode: p.modo, won: p.won } as MarchNow;
    for (let i = 0; i < p.n; i++) writeFileSync(`${dir}/${e.id}/${String(k++).padStart(3, '0')}.png`, png(v.frame(m, p.t0 + i / 10), 1, false));
  }
}
