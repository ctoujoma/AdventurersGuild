// R3 (parte 4): una pelea de prueba de verdad (motor y visor del juego, con Beta) y, por cada
// especial de héroe, una hoja con sus fotogramas: para mirar los gestos en la pelea sin abrir el
// juego. `node tools/textos/esbuild.mjs tools/r3-pelea.ts pelea <carpeta> [clase:ataque,…] [jefe]`
// `RE=<ids en su orden>`: además, lo que responde cada uno, y sus reacciones en vez de los especiales.
// (de serie: guerrero:escudazo,mago:bola,clerigo:castigo,picaro:golpe_bajo contra la bestia).
import { mkdirSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import type { FoeArt } from '../src/art/foes';
import { STEP } from '../src/core/combat';
import { peleaMontada, type HeroeMano } from '../src/core/campo';
import type { AtaqueId, RespuestaId } from '../src/core/clases';
import { newGame } from '../src/core/game';
import { engineFor } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import type { BossKind } from '../src/data/bosses';
import { atrasDe, bossNow, dollOf } from '../src/ui/jefeVisor';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { GESTOS, duraDe } from '../src/world/visor/gestos';
import { REACCIONES } from '../src/world/visor/reacciones';
import { Guion } from '../src/world/visor/replay';
import { png } from './visor-png';

setBeta(true);
const [dir, grupo, jefe] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
const RE = process.env.RE?.split(',') as RespuestaId[] | undefined;
const mano: HeroeMano[] = (grupo ?? 'guerrero:escudazo,mago:bola,clerigo:castigo,picaro:golpe_bajo')
  .split(',')
  .map((x, i) => {
    const [cls, ataque] = x.split(':');
    const respuesta = RE?.[i];
    return {
      cls: cls as ClassId,
      lvl: 8,
      ataque: ataque as AtaqueId,
      ...(respuesta ? { respuesta } : {}),
    };
  });
const s = newGame('r3-pelea');
const fight = peleaMontada(
  {
    pelea: { kind: 'jefe', boss: (jefe ?? 'bestia') as BossKind },
    grupo: 'mano',
    mano,
    lvl: null,
    hora: 13,
    tiempo: null,
    semilla: 'r3',
    aguante: (process.env.AGUANTE ?? 'todos') as 'todos',
  },
  s,
);
const setup = fight.sim!.setup;
const c = engineFor(setup).combat(setup, [], true);
const heroIds = fight.heroes.map((h) => h.id);
const arts: FoeArt[] = c.foes().map((u) => dollOf(fight.boss, u));
const atras = c.foes().map(atrasDe);
const g = new Guion(
  STEP,
  heroIds,
  c.foes(),
  c.foes().length,
  heroIds.map((id) => c.unit(id)?.row),
);
// La pelea entera (unos minutos de pelea bastan para ver cada especial varias veces).
let seen = 0;
while (!c.result && c.t < 60) {
  c.tick();
  for (; seen < c.events.length; seen++) g.feed(c.events[seen]!);
  g.poll(c.units, c.t);
}
const base = bossNow(s, fight, true);
const visor = new Visor(ESCRITORIO);
const e = visor.e;
const N = 10;
const hecho = new Set<string>();
/** Lo que se enseña: de cuándo a cuándo (s de la pelea). */
const tomas: { id: string; at: number; at0: number; largo: number }[] = [];
for (const ev of RE ? [] : c.events) {
  if (ev.kind !== 'skill' || !heroIds.includes(ev.from) || hecho.has(ev.skill)) continue;
  const ge = GESTOS[ev.skill];
  if (!ge) continue;
  hecho.add(ev.skill);
  // Desde 4b, con su carga (el aviso) delante: de que empieza a cargar a que acaba la acción.
  const cg = [...c.events]
    .reverse()
    .find((x) => x.kind === 'carga' && x.from === ev.from && x.step <= ev.step);
  const at = ev.step * STEP;
  const at0 = cg ? cg.step * STEP : ev.step * STEP - ge.pega;
  const largo = ev.step * STEP - ge.pega + duraDe(ge) - at0;
  tomas.push({ id: ev.skill, at, at0, largo });
}
if (RE)
  g.script.heroes.forEach((h) => {
    const r = h.reacciones?.find((x) => !hecho.has(x.id));
    if (!r) return;
    hecho.add(r.id);
    const ge = REACCIONES[r.id];
    tomas.push({ id: r.id, at: r.at, at0: r.at - ge.pega, largo: duraDe(ge) });
  });
for (const { id, at: cuando, at0, largo } of tomas) {
  const y0 = Math.max(0, e.feet - 70);
  const y1 = Math.min(e.h, e.feet + 10);
  const x0 = Math.round(e.w * 0.22);
  const W = Math.round(e.w * 0.72) - x0;
  const H = y1 - y0;
  const out = new PixelBuffer(W * 2 + 1, (H + 1) * (N / 2));
  out.data.fill(0xff251418);
  for (let i = 0; i < N; i++) {
    const at = at0 + ((i + 0.5) / N) * largo;
    const b = visor.frame(
      {
        ...base,
        foes: arts,
        vivo: {
          script: g.script,
          at,
          entrada: 2.6,
          jefe: fight.boss,
          atras,
          filas: { paso: 19, movil: false },
        },
      },
      10 + at,
      { travel: 0 },
    );
    const ox = (i % 2) * (W + 1);
    const oy = Math.floor(i / 2) * (H + 1);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        out.data[(oy + y) * out.w + ox + x] = b.data[(y0 + y) * b.w + x0 + x]!;
  }
  writeFileSync(`${dir}/${id}.png`, png(out, 3));
  console.log(id, cuando.toFixed(1));
}
