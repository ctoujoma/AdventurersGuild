// Capturas del fuego con el visor de verdad: la Dragona de Ceniza en llamas y los jefes que cambian
// el cielo al pasar de fase, de día y a su hora.
// `node tools/textos/esbuild.mjs tools/fuego-visor.ts fv <carpeta>`
import { mkdirSync, writeFileSync } from 'node:fs';
import { cenizaArt, dragonaArt, dragonaCenizaArt, reinaArt } from '../src/art/expFoes';
import type { FoeArt } from '../src/art/foes';
import { setBeta } from '../src/core/motor/beta';
import type { BossKind } from '../src/data/bosses';
import type { Terrain } from '../src/data/places';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { drawFuego } from '../src/world/visor/vfx-fuego';
import type { Lugar, MarchNow } from '../src/world/visor/marcha';
import type { Script } from '../src/world/visor/replay';
import type { Spr } from '../src/world/visor/vfx-util';
import { png } from './visor-png';

setBeta(true);
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'c', name: 'O', seed: 'odo-11', cls: 'mago', sex: 'm', fate: 'ok' },
];
const pista = (phases?: number[]) => ({
  acts: [],
  taken: [],
  downAt: Infinity,
  ...(phases ? { phases } : {}),
});
function foto(
  id: string,
  art: FoeArt,
  terrain: Terrain,
  hour: number,
  o: { jefe?: BossKind; lugar?: Lugar; fase?: number; arde?: boolean },
) {
  const v = new Visor(ESCRITORIO);
  const script: Script = {
    T: 99,
    won: false,
    heroes: crew.map(() => pista()),
    foes: [pista(o.fase === undefined ? undefined : [o.fase])],
  };
  let b = v.buf;
  for (let i = 0; i <= 50; i++) {
    const at = 1 + i / 10;
    b = v.frame(
      {
        seed: 'fuego',
        terrain,
        crew,
        mode: 'fight',
        night: false,
        home: false,
        foe: 'grande',
        foes: [art],
        wild: 0.7,
        hour,
        weather: 'claro',
        day: 12,
        ...(o.lugar ? { lugar: o.lugar } : {}),
        vivo: { script, at, entrada: 0, atras: [false], ...(o.jefe ? { jefe: o.jefe } : {}) },
      },
      at,
    );
  }
  if (o.arde) {
    const sprs = (v as unknown as { gente: { sprs: Spr[] } }).gente.sprs;
    const s = sprs.reduce((a, x) => (x.img.w > a.img.w ? x : a));
    drawFuego(b, { k: 'arde', spr: s, t: 6, f: 1, seed: 5, entera: true });
  }
  writeFileSync(`${dir}/${id}.png`, png(b, 2));
}
/** La Dragona de Ceniza en movimiento: 80 fotogramas a 20 por segundo. */
function anima(hour: number) {
  const v = new Visor(ESCRITORIO);
  const script: Script = { T: 99, won: false, heroes: crew.map(() => pista()), foes: [pista()] };
  for (let i = 0; i < 80; i++) {
    const at = 1 + i / 20;
    const b = v.frame(
      {
        seed: 'fuego',
        terrain: 'ruina',
        crew,
        mode: 'fight',
        night: false,
        home: false,
        foe: 'grande',
        foes: [dragonaCenizaArt()],
        wild: 0.7,
        hour,
        weather: 'claro',
        day: 12,
        vivo: { script, at, entrada: 0, atras: [false] },
      },
      at,
    );
    const sprs = (v as unknown as { gente: { sprs: Spr[] } }).gente.sprs;
    const spr = sprs.reduce((a, x) => (x.img.w > a.img.w ? x : a));
    drawFuego(b, { k: 'arde', spr, t: at, f: 1, seed: 5, entera: true });
    // Y un héroe con su quemadura (llamitas).
    const heroe = sprs.filter((x) => x !== spr).sort((p, q) => q.x - p.x)[0];
    if (heroe) drawFuego(b, { k: 'arde', spr: heroe, t: at, f: 1, seed: 2 });
    writeFileSync(`${dir}/anima-${hour}-${String(i).padStart(2, '0')}.png`, png(b, 1));
  }
}
for (const h of [13, 22]) {
  anima(h);
  foto(`dragona-${h}`, dragonaCenizaArt(), 'ruina', h, { arde: true });
  for (const [jefe, art, terrain, lugar] of [
    ['dragona', dragonaArt(), 'monte', undefined],
    ['reina', reinaArt(), 'ruina', undefined],
    ['jabali', cenizaArt(), 'monte', 'quemado'],
  ] as const)
    for (const fase of [undefined, 1])
      foto(`${jefe}-${h}-${fase ? 'b' : 'a'}`, art, terrain, h, { jefe, lugar, fase });
}
