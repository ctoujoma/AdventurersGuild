// Tráiler v2: juega una pelea de verdad (motor y visor del juego, sin navegador) y guarda su lista
// de sucesos o sus fotogramas a tamaño nativo.
// `node tools/textos/esbuild.mjs tools/trailer/v2/pelea.ts <nombre> <spec.json> lista`
// `… <spec.json> toma <carpeta> <desde> <hasta> [velocidad]` (s de pelea; 60 fotogramas por segundo)
// `… <spec.json> tiempos <carpeta> <tiempos.json>` (el instante de pelea de cada fotograma)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { FoeArt } from '../../../src/art/foes';
import { STEP } from '../../../src/core/combat';
import { peleaMontada, type Montaje } from '../../../src/core/campo';
import { newGame } from '../../../src/core/game';
import { engineFor } from '../../../src/core/motor';
import { setBeta } from '../../../src/core/motor/beta';
import { setLang } from '../../../src/textos';
import { artesExp, atrasDe, bossNow, dollOf, mandaDe } from '../../../src/ui/jefeVisor';
import { encuadre } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import { Guion } from '../../../src/world/visor/replay';
import { png } from '../../visor-png';

setBeta(true);
setLang('en');
const [spec, modo, dir, a, b, vel] = process.argv.slice(2);
/** Un montaje del Campo de pruebas, con el cuadro (`w`, `h`, `hor`, `suelo`, `pies`) y cuánto dura. */
const S = JSON.parse(readFileSync(spec!, 'utf8')) as Partial<Montaje> & {
  pelea: Montaje['pelea'];
  w?: number;
  h?: number;
  hor?: number;
  suelo?: number;
  pies?: number;
  dura?: number;
  paso?: number;
  /** Multiplica la vida del jefe o del grupo (para que no acabe antes). */
  vida?: { h?: number; e?: number };
  lugar?: string;
  wild?: number;
  terreno?: string;
};
const s = newGame('trailer');
const fight = peleaMontada(
  {
    grupo: S.mano ? 'mano' : 'serie',
    mano: [],
    lvl: 15,
    hora: null,
    tiempo: null,
    semilla: 'v2',
    aguante: 'nadie',
    ...S,
  },
  s,
);
const setup = fight.sim!.setup;
for (const u of setup.units) {
  const k = (u.side === 'h' ? S.vida?.h : S.vida?.e) ?? 1;
  u.max *= k;
  u.hp *= k;
}
const c = engineFor(setup).combat(setup, [], true);
const ids = fight.heroes.map((h) => h.id);
const rev = !!setup.revancha;
const exp = fight.exp ? artesExp(s, fight) : null;
const doll = (u: Parameters<typeof dollOf>[1]) => (exp ? exp(u) : dollOf(fight.boss, u, rev));
const arts: FoeArt[] = c.foes().map(doll);
const n0 = c.foes().length;
const atras = c.foes().map(atrasDe);
const g = new Guion(
  STEP,
  ids,
  c.foes(),
  n0,
  ids.map((id) => c.unit(id)?.row),
);
let seen = 0;
const dura = S.dura ?? 60;
while (!c.result && c.t < dura) {
  c.tick();
  for (; seen < c.events.length; seen++) {
    const e = c.events[seen]!;
    // Lo que quita la quemadura gota a gota, sin cifra (como en los duelos): ensucia la toma.
    if (!(e.kind === 'hit' && e.quema)) g.feed(e);
  }
  g.poll(c.units, c.t);
}
for (const u of c.foes().slice(n0)) {
  arts.push(doll(u));
  atras.push(atrasDe(u));
}
if (modo === 'lista') {
  for (const e of c.events) {
    if (['trip', 'chance', 'warn', 'cover', 'special'].includes(e.kind)) continue;
    const { kind, step, ...r } = e as unknown as Record<string, unknown>;
    if (kind === 'hit' && !(r as { crit?: boolean }).crit && !process.env.TODO) continue;
    console.log((Number(step) * STEP).toFixed(2), kind, JSON.stringify(r).replace(/["{}]/g, ''));
  }
  console.log('fin', c.t.toFixed(1), JSON.stringify(c.result?.won), 'jefe', arts.length);
} else {
  const base = { ...bossNow(s, fight, false) } as ReturnType<typeof bossNow>;
  if (S.lugar !== undefined) (base as { lugar?: string }).lugar = S.lugar || undefined;
  if (S.wild !== undefined) base.wild = S.wild;
  if (S.terreno) (base as { terrain: string }).terrain = S.terreno;
  delete base.luna;
  const v = new Visor(
    encuadre(S.w ?? 480, S.h ?? 270, S.hor ?? 0.5, S.suelo ?? 0.66, S.pies ?? 0.78),
  );
  mkdirSync(dir!, { recursive: true });
  const FPS = Number(process.env.FPS ?? 60);
  const k = Number(vel ?? 1);
  const ts: number[] =
    modo === 'tiempos'
      ? (JSON.parse(readFileSync(a!, 'utf8')) as number[])
      : Array.from(
          { length: Math.round(((Number(b) - Number(a)) / k) * FPS) },
          (_, i) => Number(a) + (i / FPS) * k,
        );
  const t0 = ts[0]!;
  const fin = c.result ? { won: c.result.won, at: c.t } : undefined;
  const cuadro = (at: number, reloj: number) =>
    v.frame(
      {
        ...base,
        foes: arts,
        vivo: {
          script: g.script,
          at,
          entrada: 1.6,
          ...mandaDe(fight),
          atras,
          filas: { paso: S.paso ?? 19, movil: false },
          ...(fin && at >= fin.at ? { fin } : {}),
        },
      },
      reloj,
    );
  // Antes de la toma, unos segundos a saltos: el cielo y lo que queda en el suelo, en su sitio.
  for (let t = Math.max(-1.6, t0 - 6); t < t0; t += 0.1) cuadro(t, t + 10);
  ts.forEach((t, i) =>
    writeFileSync(`${dir}/${String(i).padStart(4, '0')}.png`, png(cuadro(t, t + 10), 1)),
  );
  console.log(dir, ts.length);
}
