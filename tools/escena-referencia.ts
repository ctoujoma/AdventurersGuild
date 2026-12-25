// La escena de las peleas, fotograma a fotograma, para comprobar que un cambio interno no se ve:
// `npm run escena -- grabar <fichero.json>` antes de tocar nada y `npm run escena -- comparar
// <fichero.json>` después. Apunta la huella de cada fotograma (y de dónde está cada uno, del guion y de lo que suena)
// de peleas de verdad con semilla fija: jefes y revanchas en directo, expediciones, manadas y
// guardianes repetidos y en la tira, encargos sin pelea guardada y la vuelta a casa; en escritorio y en
// el móvil, con Beta y sin ella. No guarda nada en el repositorio: el arte cambia a menudo.
// Con `filtro`, solo los casos que lo llevan en el nombre; al comparar, sale 1 si algo cambia.
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { PixelBuffer } from '../src/art/pixel';
import { grupoMano, peleaPrueba, type HeroeMano, type Prueba } from '../src/core/campo';
import { ATAQUES, RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../src/core/clases';
import { CLASSES } from '../src/core/generate';
import { EFECTOS, type EfectoId } from '../src/core/maestrias';
import { newGame } from '../src/core/game';
import type { BossFight, GameState, Heading } from '../src/core/model';
import type { CombatResult } from '../src/core/combat';
import { engineFor } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import { hashString } from '../src/core/rng';
import { BOSSES, type BossKind } from '../src/data/bosses';
import { LEYENDAS, LEYENDA_IDS } from '../src/data/hilos';
import { artesExp, atrasDe, bossNow, dollOf, mandaDe } from '../src/ui/jefeVisor';
import { replayNow } from '../src/ui/expedition';
import { Impact } from '../src/ui/impact';
import { sonidoPelea } from '../src/ui/sonPelea';
import { ESCRITORIO, MOVIL } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import { Guion, stubScript, type Script } from '../src/world/visor/replay';
import type { FoeArt } from '../src/art/foes';
import { ARMAS_DE } from '../src/core/armas';

/** Lo que va la escena por detrás de la pelea en directo y cada cuánto se mira (s). */
const LAG = 0.4;
const CADA = 0.1;
const ENTRADA = 2.6;
/** Lo más que se mira de una pelea (s): da para todas sus fases y no eterniza la prueba. */
const TOPE = 30;

const [modo, fichero, filtro = ''] = process.argv.slice(2);
if (!fichero || (modo !== 'grabar' && modo !== 'comparar')) {
  console.error('uso: npm run escena -- grabar|comparar <fichero.json> [filtro]');
  process.exit(2);
}

/** Por caso, la huella de cada fotograma. */
type Referencia = Record<string, string[]>;
const sale: Referencia = {};

/** El trozo que le toca a este proceso (los casos se reparten entre los núcleos). */
const parte = process.env.PARTE?.split('/').map(Number) as [number, number] | undefined;
let visto = 0;

const huella = (b: PixelBuffer, mas: unknown): string => {
  let h = 7;
  const d = b.data;
  for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]!) | 0;
  return `${(h >>> 0).toString(36)}.${hashString(JSON.stringify(mas)).toString(36)}`;
};

const caso = (nombre: string, f: () => string[]) => {
  if (nombre.includes(filtro) && parte && visto++ % parte[1] === parte[0]) sale[nombre] = f();
};

const PANTALLAS = [
  ['escritorio', ESCRITORIO, { paso: 19, movil: false }],
  ['movil', MOVIL, { paso: 11, movil: true }],
] as const;

/**
 * Cuatro héroes a mano: el `k`-ésimo grupo, con otras habilidades cada vez y, los impares, con
 * legendarias (así salen todos los gestos, reacciones, armas y remates entre todos los casos).
 */
function mano(k: number): HeroeMano[] {
  return Array.from({ length: 4 }, (_, i) => {
    const cls = CLASSES[(k + i) % CLASSES.length]!;
    const { ataques, respuestas } = delArbol(cls);
    const leyendas = LEYENDA_IDS.filter((id) => ARMAS_DE[cls].includes(LEYENDAS[id].arma));
    const n = k * 2 + i;
    return {
      cls,
      lvl: 15,
      ataque: ataques[n % ataques.length]!,
      ataque2: ataques[(n + 1) % ataques.length]!,
      respuesta: respuestas[k % respuestas.length]!,
      ...(k % 2
        ? { leyenda: leyendas[n % leyendas.length]! }
        : { arma: ARMAS_DE[cls][n % ARMAS_DE[cls].length]! }),
    };
  });
}

/** Los de una partida nueva, con sus rasgos y lo que llevan puesto. */
const deCasa = (s: GameState) => {
  s.heroes.forEach((h) => (h.lvl = 12));
  return s.heroes.slice(0, 4);
};

/**
 * Una pelea en directo, como en `BossFight`: el guion crece y la escena va detrás. `pulsa`: con un
 * jugador que para todo lo que puede y lanza sus especiales; si no, «Auto».
 */
function directo(
  s: GameState,
  f: BossFight,
  pantalla: (typeof PANTALLAS)[number],
  pulsa: boolean,
): string[] {
  const { setup } = f.sim!;
  const motor = engineFor(setup);
  const c = motor.combat(setup, [], !pulsa);
  const ids = f.heroes.map((h) => h.id);
  const exp = f.exp ? artesExp(s, f) : null;
  const arte = (u: Parameters<typeof dollOf>[1]): FoeArt =>
    exp ? exp(u) : dollOf(f.boss, u, !!setup.revancha);
  const arts = c.foes().map(arte);
  const atras = c.foes().map(atrasDe);
  const g = new Guion(
    motor.STEP,
    ids,
    c.foes(),
    arts.length,
    ids.map((id) => c.unit(id)?.row),
  );
  const [, e, filas] = pantalla;
  const v = new Visor(e);
  const base = bossNow(s, f, true);
  const out: string[] = [];
  let vistos = 0;
  let T = Infinity;
  for (let i = 0; ; i++) {
    const at = -ENTRADA + i * CADA;
    if (at > T + 5 || (T === Infinity && at > TOPE)) break;
    while (!c.result && c.t < at + LAG) {
      if (pulsa)
        for (const id of ids) {
          const ch = c.choices!(id);
          const foe = ch.respuesta?.ready ? ch.respuesta.para[0] : undefined;
          if (foe) c.order({ kind: 'respond', who: id, to: foe });
          else if (ch.ataque?.ready) c.order({ kind: 'skill', who: id });
          else if (ch.ataque2?.ready) c.order({ kind: 'skill', who: id, r: 2 });
        }
      c.tick();
      for (; vistos < c.events.length; vistos++) {
        const x = c.events[vistos]!;
        const nuevo = x.kind === 'summon' && x.nuevo ? c.unit(x.to) : undefined;
        if (nuevo) {
          arts.push(arte(nuevo));
          atras.push(atrasDe(nuevo));
        }
        g.feed(x);
        if (nuevo) g.rowOf(nuevo.id, nuevo.row);
      }
      g.poll(c.units, c.t);
      const fin = c.result as CombatResult | null;
      if (fin) {
        T = fin.steps * motor.STEP;
        g.end(fin.won, T);
      }
    }
    const m: MarchNow = {
      ...base,
      foes: arts,
      vivo: {
        script: g.script,
        at,
        entrada: ENTRADA,
        ...mandaDe(f),
        atras,
        filas,
        ...(at >= T ? { fin: { won: c.result!.won, at: T } } : {}),
      },
    };
    out.push(huella(v.frame(m, i * CADA, { travel: Math.min(0, at) * 16 }), v.cajas));
  }
  out.push(hashString(JSON.stringify(g.script)).toString(36));
  // Lo último, lo que suena y lo que pesa cada golpe.
  const oido: unknown[] = [];
  const impact = new Impact(true);
  impact.blow = (k) => void oido.push(k);
  const suena = sonidoPelea(
    impact,
    (id) => ids.includes(id),
    (n, vol) => oido.push([n, vol]),
  );
  for (const x of c.events) suena(x);
  out.push(hashString(JSON.stringify(oido)).toString(36));
  return out;
}

/** Un trozo del camino: la pelea (repetida o en la tira) y lo que viene al acabar. */
function camino(m: MarchNow, dura: number, pantalla: (typeof PANTALLAS)[number]): string[] {
  const v = new Visor(pantalla[1]);
  const out: string[] = [];
  for (let t = 0; t < dura; t += CADA) out.push(huella(v.frame(m, t), v.cajas));
  // Al acabar: ganada, los caídos en el suelo y a andar; perdida, los enemigos los ven marchar.
  const luego: MarchNow = { ...m, mode: 'walk', ...(m.won ? {} : { stay: true, hurry: true }) };
  for (let t = 0; t < 5; t += CADA) out.push(huella(v.frame(luego, dura + t), v.cajas));
  return out;
}

/** Un gesto suelto (reacción, especial o maestría) con un guion a mano: los que el azar no saca. */
function suelto(pon: (sc: Script) => void, home: boolean): string[] {
  const f = peleaPrueba({ kind: 'jefe', boss: 'bestia' }, grupoMano(mano(1)), null, 'ref-suelto');
  const script = stubScript(4, 2, true, 99);
  for (const x of [...script.heroes, ...script.foes])
    Object.assign(x, { acts: [], taken: [], downAt: Infinity });
  [...script.heroes, ...script.foes].forEach((x, i) => (x.row = i === 0 || i === 2 ? 0 : 1));
  script.T = 9;
  pon(script);
  const arts = [
    dollOf('bestia', { id: 'jefe', kind: 'jefe' }),
    dollOf('reina', { id: 'x', kind: 'esbirro' }),
  ];
  const [, e, filas] = PANTALLAS[0];
  const v = new Visor(e);
  const base = { ...bossNow(newGame('ref'), f, true), home, foes: arts };
  const out: string[] = [];
  for (let at = 0.4; at < 4; at += 0.06) {
    const vivo = { script, at, entrada: ENTRADA, atras: [false, true], filas };
    out.push(huella(v.frame({ ...base, vivo }, at, { travel: 0 }), v.cajas));
  }
  return out;
}

const RUMBOS: Heading[] = ['bosque', 'sierra', 'marismas', 'ruinas'];

/** Todos los casos (de los que cada proceso pinta su parte). */
function pinta(): void {
  for (const beta of [true, false]) {
    setBeta(beta);
    const b = beta ? 'beta' : 'sin-beta';
    let k = 0;
    // En directo: solo con Beta (sin ella, los jefes no van en el visor).
    if (beta) {
      const montadas: [string, Prueba][] = [
        ...(Object.keys(BOSSES) as BossKind[]).flatMap((boss): [string, Prueba][] => [
          [`jefe-${boss}`, { kind: 'jefe', boss }],
          [`revancha-${boss}`, { kind: 'jefe', boss, vez: 1 }],
        ]),
        ...RUMBOS.flatMap((heading) =>
          [0, 1, 2, 3].map((foe): [string, Prueba] => [
            `campo-${heading}-${foe}`,
            { kind: 'expedicion', heading, foe, guardian: foe === 2 },
          ]),
        ),
      ];
      for (const [id, p] of montadas)
        for (const casa of [false, true]) {
          const grupo = k;
          if (casa) k++;
          // (Los de casa, solo contra los jefes: rasgos y ropa.)
          if (casa && p.kind !== 'jefe') continue;
          const pantallas = casa ? PANTALLAS.slice(0, 1) : PANTALLAS;
          for (const pantalla of pantallas)
            caso(`${b}/directo/${id}${casa ? '-casa' : ''}/${pantalla[0]}`, () => {
              const s = newGame(`ref-${id}`);
              const heroes = casa ? deCasa(s) : grupoMano(mano(grupo));
              return directo(
                s,
                peleaPrueba(p, heroes, casa ? s : null, `ref-${id}`),
                pantalla,
                !casa,
              );
            });
        }
    }
    if (beta)
      for (const home of [false, true]) {
        const lado = home ? 'reves' : 'derecho';
        for (const id of Object.keys(RESPUESTAS) as RespuestaId[])
          caso(`${b}/reaccion/${id}/${lado}`, () =>
            suelto((sc) => {
              const h = sc.heroes[0]!;
              h.reacciones = [
                { at: 1, id, foe: 0, al: 2 },
                { at: 2.6, id, foe: 1, al: 0, magia: true },
              ];
              h.parados = [{ at: 1, color: 'rojo', foe: 0 }];
            }, home),
          );
        for (const skill of Object.keys(ATAQUES) as AtaqueId[])
          caso(`${b}/especial/${skill}/${lado}`, () =>
            suelto((sc) => {
              sc.heroes.forEach((h, i) => {
                h.cargas = [{ at: 0.5 + i * 0.2, warn: 1.5, skill, foe: i % 2, ally: (i + 1) % 4 }];
                h.acts.push({ at: 2 + i * 0.2, kind: 'habilidad', blows: [], skill, foe: i % 2 });
              });
            }, home),
          );
        for (const efecto of Object.keys(EFECTOS) as EfectoId[])
          caso(`${b}/maestria/${efecto}/${lado}`, () =>
            suelto((sc) => {
              sc.heroes[0]!.maestrias = [{ at: 1.2, efecto, to: 1, s: 1.5, antes: 0 }];
            }, home),
          );
      }
    // Repetidas a su paso, en la tira (deprisa) y volviendo a casa.
    for (const heading of RUMBOS)
      for (const foe of [0, 1, 2, 3])
        for (const pantalla of PANTALLAS)
          for (const como of ['repetida', 'tira', 'vuelta'] as const)
            caso(`${b}/${como}/${heading}-${foe}/${pantalla[0]}`, () => {
              const s = newGame(`ref-${heading}`);
              const p: Prueba = { kind: 'expedicion', heading, foe, guardian: foe === 3 };
              const heroes = foe % 2 ? deCasa(s) : grupoMano(mano(foe + RUMBOS.indexOf(heading)));
              const f = peleaPrueba(p, heroes, s, `ref-${heading}-${foe}`);
              const res = engineFor(f.sim!.setup).combat(f.sim!.setup, [], true).run();
              f.won = res.won;
              const { pace, ...m } = replayNow(s, f)!;
              const dura = Math.min(como === 'repetida' ? TOPE : 14, res.steps * 0.1 + 2);
              const con: MarchNow = { ...m, home: como === 'vuelta', hour: 9 + foe * 4 };
              if (como !== 'tira') con.pace = pace;
              return camino(con, dura, pantalla);
            });
    // Los encargos sin pelea guardada: un guion de relleno.
    for (const won of [true, false])
      for (const foe of ['bestia', 'grande', 'alimana', 'bandido'] as const)
        caso(`${b}/relleno/${foe}-${won ? 'ganada' : 'perdida'}`, () => {
          const f = peleaPrueba(
            { kind: 'jefe', boss: 'bestia' },
            grupoMano(mano(1)),
            null,
            'ref-relleno',
          );
          const m = bossNow(newGame('ref'), f, true);
          return camino({ ...m, foe, won, loop: !won }, 12, PANTALLAS[0]);
        });
  }
}

if (parte) {
  pinta();
  writeFileSync(fichero, JSON.stringify(sale));
  process.exit(0);
}
const N = availableParallelism();
const trozos = mkdtempSync(join(tmpdir(), 'escena-'));
const salidas = await Promise.all(
  Array.from({ length: N }, async (_, i) => {
    const f = join(trozos, `${i}.json`);
    await promisify(execFile)(process.execPath, [process.argv[1]!, 'grabar', f, filtro], {
      env: { ...process.env, PARTE: `${i}/${N}` },
    });
    return JSON.parse(readFileSync(f, 'utf8')) as Referencia;
  }),
);
Object.assign(sale, ...salidas);
rmSync(trozos, { recursive: true });

const casos = Object.keys(sale).length;
const cuadros = Object.values(sale).reduce((a, x) => a + x.length, 0);
if (modo === 'grabar') {
  writeFileSync(fichero, JSON.stringify(sale));
  console.log(`${casos} casos, ${cuadros} fotogramas en ${fichero}`);
} else {
  if (!existsSync(fichero)) throw new Error(`no está ${fichero}: grábalo antes de cambiar nada`);
  const antes = JSON.parse(readFileSync(fichero, 'utf8')) as Referencia;
  const mal: string[] = [];
  const nombres = new Set([
    ...Object.keys(sale),
    ...Object.keys(antes).filter((x) => x.includes(filtro)),
  ]);
  for (const id of nombres) {
    const [a, d] = [antes[id] ?? [], sale[id] ?? []];
    const n = Math.max(a.length, d.length);
    const distintos = Array.from({ length: n }, (_, i) => i).filter((i) => a[i] !== d[i]);
    if (distintos.length || !n) mal.push(`${id}: ${distintos.length} de ${n} (el ${distintos[0]})`);
  }
  if (mal.length) {
    console.error(`${mal.length} de ${nombres.size} casos cambian:\n${mal.join('\n')}`);
    process.exit(1);
  }
  console.log(`Igual: ${casos} casos, ${cuadros} fotogramas`);
}
