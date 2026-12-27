/**
 * Prototipo: que los enemigos respondan a nuestros especiales. Cuánto cambia lo que se gana contra
 * los jefes según quién responde (nadie, el jefe, todos) y cómo se juega. Grupos de cuatro como
 * los de `jefes-medida.ts` (equipados y con árbol, sin maestrías), y el jefe con su fuerza de verdad.
 * Determinista. No se usa en el juego.
 *
 *   node tools/textos/esbuild.mjs tools/replicas.ts replicas [--n 60] [--nv 5,10,15] [--solo reina]
 *        [--p 1] [--every 5] [--stun 0.8] [--jugador auto,no,responde,mira] [--quien nadie,jefe]
 */
import { JEFE_PESO } from '../src/core/balance';
import { COLOR_ESPECIAL, type AtaqueId } from '../src/core/clases';
import { heroUnit, jefeFuerza, jefePara, questFoes, setupCombat } from '../src/core/combat';
import { engineFor, type CombatRun } from '../src/core/motor';
import { MOVES } from '../src/core/movimientos';
import { conReplica, type QuienReplica } from '../src/core/replicas';
import type { BossKind } from '../src/data/bosses';
import { arbolDe, BASE, grupo } from './grupo-jefes';

declare const process: { argv: string[] };
const argv = process.argv.slice(2);
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1]! : d);
const N = Number(opt('--n', '60'));
const NIVELES = opt('--nv', '5,10,15').split(',').map(Number);
const JUGADORES = opt('--jugador', 'auto,no,responde,mira').split(',');
const QUIENES = opt('--quien', 'nadie,jefe,todos').split(',') as QuienReplica[];
const CIFRAS = {
  p: Number(opt('--p', '1')),
  every: Number(opt('--every', '5')),
  stun: Number(opt('--stun', '0.8')),
};
const COLORES = Number(opt('--colores', '2'));
const ESPERA = Number(opt('--espera', '5'));
const SOLO = opt('--solo', '');
const JEFES = (Object.keys(JEFE_PESO) as BossKind[]).filter(
  (b) => !SOLO || SOLO.split(',').includes(b),
);

function pelea(b: BossKind, lvl: number, k: number, quien: QuienReplica) {
  const st = arbolDe('arbol');
  const hs = grupo(k, lvl, st, true, 4);
  const us = hs.map((h) => heroUnit(h, { fac: BASE.fac, party: hs, arbol: st }));
  const seed = `m-${b}-${k}`;
  const foes = questFoes(
    b,
    [{ diff: 0 }],
    seed,
    jefeFuerza(b, Array(4).fill(lvl), jefePara(b, { slots: 4 })),
  );
  return setupCombat(seed, b, us, conReplica(foes, quien, CIFRAS, COLORES));
}

/** Uno que juega: responde (o no), lanza lo suyo en cuanto puede y, si «mira», guarda lo que le pararían. */
function juega(
  c: CombatRun,
  responde: boolean,
  mira: boolean,
  listo: Record<string, number>,
): void {
  const hs = c.heroes().filter((h) => h.hp > 0);
  const fs = c.foes().filter((f) => f.hp > 0);
  const lista = new Set(
    fs.flatMap((f) =>
      f.replica && !f.replicaCarga && !f.stun && !f.intent ? f.replica.colores : [],
    ),
  );
  let cebo = false;
  const corte = fs.find((f) => f.intent && MOVES[f.intent.move].family === 'amarillo');
  for (const u of hs) {
    const ch = c.choices!(u.id);
    const r = ch.respuesta;
    if (responde && r?.ready && (r.para.length || r.to.length))
      c.order({ who: u.id, kind: 'respond' });
    for (const [a, n] of [
      [ch.ataque, 1],
      [ch.ataque2, 2],
    ] as const) {
      if (!a?.ready) continue;
      const id = a.id as AtaqueId;
      if (id === 'curar' || id === 'levantar' || id === 'provocar') {
        if (!hs.some((h) => h.hp < h.max * 0.6) && id !== 'levantar') continue;
      }
      // «Mira»: con la reacción lista, solo suelta uno de ese color de cebo; el resto, después.
      const color = COLOR_ESPECIAL[id]!;
      if (mira && lista.has(color)) {
        // (Sin esperar más de `ESPERA` s: antes, de cebo.)
        const desde = (listo[`${u.id}${n}`] ??= c.t);
        if (c.t - desde < ESPERA || cebo) continue;
        cebo = true;
      }
      const to = id === 'punalada' && corte ? { to: corte.id } : {};
      if (c.order({ who: u.id, kind: 'skill', r: n, ...to })) {
        delete listo[`${u.id}${n}`];
        break;
      }
    }
  }
}

console.log(
  `Grupos de cuatro al azar, ${N} peleas por punto. ${COLORES} colores ${JSON.stringify(CIFRAS)}`,
);
for (const j of JUGADORES)
  for (const quien of QUIENES) {
    const filas = JEFES.map((b) => {
      let w = 0;
      let n = 0;
      let t = 0;
      let esp = 0;
      let par = 0;
      for (const lvl of NIVELES)
        for (let k = 0; k < N; k++) {
          const set = pelea(b, lvl, k, quien);
          if (j === 'no') for (const u of set.units) if (u.side === 'h') u.response = undefined;
          const c = engineFor(set).combat(set, [], false);
          const listo: Record<string, number> = {};
          while (!c.result) {
            if (j !== 'auto') juega(c, j !== 'no', j === 'mira', listo);
            c.tick();
          }
          n++;
          if (c.result.won) w++;
          t += c.t;
          for (const e of c.events) {
            if (e.kind === 'carga') esp++;
            if (e.kind === 'replica' && !e.listo) par++;
          }
        }
      return { b, g: (100 * w) / n, t: t / n, esp: esp / n, par: par / n };
    });
    const med = (f: (x: (typeof filas)[number]) => number) =>
      filas.reduce((a, x) => a + f(x), 0) / filas.length;
    console.log(
      `${j.padEnd(8)} ${quien.padEnd(5)} | ${filas.map((x) => `${x.b} ${x.g.toFixed(0)}%`.padEnd(13)).join('')}| media ${med((x) => x.g).toFixed(1)}% ${med((x) => x.t).toFixed(0)}s · especiales ${med((x) => x.esp).toFixed(1)}, parados ${med((x) => x.par).toFixed(1)}`,
    );
  }
