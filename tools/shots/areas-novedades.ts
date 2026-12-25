// Las imágenes del aviso «areas» (25 dic): recortes del visor de 140 × 120 a ×6 (840 × 720), de peleas
// de verdad (con Beta) en las que el enemigo suelta su ataque de área. Los héroes no lanzan sus
// especiales, para que se vea el suyo.
// `node tools/textos/esbuild.mjs tools/shots/areas-novedades.ts an <carpeta>`; luego, a jpg en
// `src/assets/novedades/areas-*.jpg`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../../src/art/pixel';
import { peleaMontada, type HeroeMano, type Prueba } from '../../src/core/campo';
import { STEP } from '../../src/core/combat';
import { newGame } from '../../src/core/game';
import { engineFor } from '../../src/core/motor';
import { setBeta } from '../../src/core/motor/beta';
import { artesExp, atrasDe, bossNow, dollOf, mandaDe } from '../../src/ui/jefeVisor';
import { ESCRITORIO } from '../../src/world/visor/encuadre';
import { Visor } from '../../src/world/visor/escena';
import { Guion } from '../../src/world/visor/replay';
import { png } from '../visor-png';

setBeta(true);
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });

/** Una pelea contra ese (`fase`: ya a media vida) y sus recortes, tantos segundos tras el ataque. */
function fotos(n: string, pelea: Prueba, name: string | undefined, fase: boolean, ds: number[]) {
  const s = newGame('areas');
  const mano = (['guerrero', 'picaro', 'mago', 'clerigo'] as const).map((cls): HeroeMano => ({
    cls,
    lvl: 10,
  }));
  const fight = peleaMontada(
    {
      pelea,
      grupo: 'mano',
      mano,
      lvl: null,
      hora: 13,
      tiempo: null,
      semilla: 'areas',
      aguante: 'todos',
    },
    s,
  );
  const setup = fight.sim!.setup;
  for (const u of setup.units) {
    u.max *= 6;
    u.hp = u.max;
    if (u.side === 'h') {
      u.response = undefined;
      u.ability = undefined;
      u.ability2 = undefined;
    }
  }
  const c = engineFor(setup).combat(setup, [], true);
  const jefe = c.foes()[0]!;
  if (fase) jefe.hp = jefe.max / 2 + 1;
  const deExp = artesExp(s, fight);
  const arts = c.foes().map((u) => (fight.exp ? deExp(u) : dollOf(fight.boss, u)));
  const atras = c.foes().map(atrasDe);
  const ids = fight.heroes.map((h) => h.id);
  const g = new Guion(
    STEP,
    ids,
    c.foes(),
    c.foes().length,
    ids.map((id) => c.unit(id)?.row),
  );
  let seen = 0;
  while (!c.result && c.t < 60) {
    c.tick();
    for (; seen < c.events.length; seen++) g.feed(c.events[seen]!);
    g.poll(c.units, c.t);
  }
  const u = c.events.find((e) => e.kind === 'unleash' && e.move === 'barrido' && e.name === name);
  if (!u) throw new Error(`${n}: no sale ${name}`);
  const base = bossNow(s, fight, true);
  const v = new Visor(ESCRITORIO);
  const t0 = u.step * STEP;
  for (let k = -20; k / 10 <= Math.max(...ds) + 0.01; k++) {
    const at = t0 + k / 10;
    const b = v.frame(
      {
        ...base,
        foes: arts,
        vivo: {
          script: g.script,
          at,
          entrada: 2.6,
          ...mandaDe(fight),
          atras,
          filas: { paso: 19, movil: false },
        },
      },
      10 + at,
      { travel: 0 },
    );
    const i = ds.findIndex((d) => Math.abs(d - k / 10) < 0.01);
    if (i < 0) continue;
    const o = new PixelBuffer(140, 120);
    for (let y = 0; y < 120; y++)
      for (let x = 0; x < 140; x++) o.data[y * 140 + x] = b.data[(66 + y) * b.w + 56 + x]!;
    writeFileSync(`${dir}/${n}-${i}.png`, png(o, 6));
  }
}

const guardian = (heading: 'ruinas', foe: number): Prueba => ({
  kind: 'expedicion',
  heading,
  foe,
  guardian: true,
  dist: 10,
});
fotos('fuego', guardian('ruinas', 0), 'aliento', false, [0.2, 0.4, 0.6, 1]);
fotos('ola', { kind: 'jefe', boss: 'ahogado' }, 'ola', false, [0.5, 0.8, 1.1, 1.4]);
fotos('granizo', { kind: 'jefe', boss: 'dragona' }, 'granizo', true, [0.7, 1.2, 1.7, 2.2]);
fotos('lluvia', guardian('ruinas', 0), 'lluvia_ceniza', true, [1, 1.8, 2.6, 3.4]);
fotos('remedio', { kind: 'jefe', boss: 'jabali' }, undefined, false, [0.8, 1.6, 2.4, 3.2]);
