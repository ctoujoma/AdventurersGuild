/**
 * La auditoría del asalto y el tanteo del asedio (`docs/encargos/asedio.md`), con el motor real y
 * semillas fijas. No se usa en el juego.
 *
 *   node tools/textos/esbuild.mjs tools/asedio.ts asedio <parte> [asaltos por punto] [fuerza]
 *
 * Partes: `fuerza` (cuánto aguanta la casa), `casas` (taberna normal y grande), `defensa` (qué pesa cada cosa: guardias, puerta, cerradura, empalizada, plano), `mando`
 * (si cambia algo lo que manda el jugador), `bandas` (cada una, con la misma fuerza) y `salas` (tanteo: los
 * mismos bandidos juntos o repartidos por salas, con la vida que queda entre una y otra).
 */
import { OUT, YARD, Assault, assaultSetup, type AssaultSetup } from '../src/core/assault';
import { newGame } from '../src/core/game';
import { generateHero } from '../src/core/generate';
import { ATTR_MAX } from '../src/core/balance';
import { MAIN_ATTR } from '../src/core/resolve';
import { setBeta } from '../src/core/motor/beta';
import { Rng } from '../src/core/rng';
import { facOf } from '../src/core/rooms';
import type { ClassId } from '../src/core/party';
import type { GameState, Hero, Room } from '../src/core/model';
import type { RoomType } from '../src/data/rooms';

declare const process: { argv: string[] };
setBeta(true);
const PARTE = process.argv[2] ?? 'defensa';
const N = Number(process.argv[3]) || 200;
const CLASES: ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador', 'guerrero'];

function heroe(cls: ClassId, k: string, lvl: number): Hero {
  const h = generateHero(new Rng(`as-${cls}-${k}`), `${cls}-${k}`, { rank: 1, tab: 1, cls });
  h.attrs[MAIN_ATTR[cls]] = Math.min(ATTR_MAX, h.attrs[MAIN_ATTR[cls]] + lvl - h.lvl);
  h.lvl = lvl;
  h.traits = [];
  return h;
}

type Sala = [RoomType, number, number, number];
/** La taberna de `tools/interfaz-asalto` (la cámara, al fondo de la bodega) y otra con la cámara junto a la puerta. */
const LEJOS: Sala[] = [
  ['dormitorio', 1, 1, 3],
  ['armas', 1, 4, 3],
  ['recibidor', 0, 0, 1],
  ['salon', 0, 1, 3],
  ['cocina', 0, 4, 3],
  ['almacen', -1, 0, 1],
  ['bodega', -1, 1, 3],
  ['tesoro', -1, 4, 3],
];
const CERCA: Sala[] = LEJOS.map(([t, f, c, w]) =>
  t === 'cocina' ? ['tesoro', f, c, w] : t === 'tesoro' ? ['cocina', f, c, w] : [t, f, c, w],
);

/** Una taberna grande: los dormitorios, en la tercera planta; la cámara, abajo del todo y al fondo. */
const GRANDE: Sala[] = [
  ['dormitorio', 3, 4, 3],
  ['dormitorio', 2, 4, 3],
  ['biblioteca', 3, 1, 3],
  ['armas', 2, 1, 3],
  ['enfermeria', 1, 1, 3],
  ['armeria', 1, 4, 3],
  ['recibidor', 0, 0, 1],
  ['salon', 0, 1, 3],
  ['cocina', 0, 4, 3],
  ['bodega', -1, 1, 3],
  ['despensa', -1, 4, 3],
  ['alquimia', -2, 1, 3],
  ['tesoro', -2, 4, 3],
];

interface Caso {
  salas?: Sala[];
  guardias?: number;
  camara?: number;
  puerta?: number;
  cofre?: number;
  empal?: number;
  lvl?: number;
  gente?: number;
}
function casa(k: number, c: Caso): GameState {
  const s = newGame(`asedio-${k}`, { tutorial: false });
  const rooms: Room[] = (c.salas ?? LEJOS).map(([type, floor, col, w], i) => ({
    ...{ id: `t${i + 1}`, type, col, floor, w, h: 1, spent: 0 },
    level: type === 'recibidor' ? (c.puerta ?? 1) : type === 'tesoro' ? (c.cofre ?? 1) : 1,
  }));
  s.building = {
    cols: 7,
    rooms,
    dug: [-1, -2].flatMap((y) => [0, 1, 2, 3, 4, 5, 6].map((x) => `${x},${y}`)),
    stairs: [1, 4].flatMap((at) => [2, 1, 0, -1, -2].map((floor) => ({ at, floor }))),
    yard: { establo: 1, patio: 1, empal: c.empal ?? 0 },
  };
  s.fac = facOf(s.building);
  s.day = 40;
  s.gold = 2500;
  s.workers = [];
  const g = c.guardias ?? 0;
  s.heroes = CLASES.slice(0, c.gente ?? 6).map((cls, i) => {
    const h = heroe(cls, `${k}-${i}`, c.lvl ?? 8);
    if (i < g + (c.camara ?? 0)) h.guard = true;
    if (i >= g && i < g + (c.camara ?? 0)) h.post = 'tesoro';
    return h;
  });
  return s;
}

/** Lo que manda el jugador: se le llama a cada paso. */
type Jugador = (a: Assault, set: AssaultSetup) => void;

interface Suma {
  n: number;
  repelido: number;
  algo: number;
  saqueo: number;
  suelo: number;
  seg: number;
  pelea: number;
  patio: number;
  paso: number;
  camara: number;
  salas: number;
  entran: number;
  abren: number;
  recuperado: number;
  primera: number;
  limpio: number;
}
const CERO: Suma = {
  ...{ n: 0, repelido: 0, algo: 0, saqueo: 0, suelo: 0, seg: 0, pelea: 0, patio: 0, paso: 0 },
  ...{ camara: 0, salas: 0, entran: 0, abren: 0, recuperado: 0, primera: 0, limpio: 0 },
};

function juega(c: Caso, fuerza: number, banda: number | undefined, jugador?: Jugador, n = N): Suma {
  const z = { ...CERO };
  for (let k = 0; k < n; k++) {
    const rng = new Rng(`asedio-${k}-${fuerza}`);
    const set = assaultSetup(casa(k, c), fuerza, rng, undefined, banda ?? k % 6);
    const a = new Assault(set, rng);
    const vault = set.route.at(-1);
    const sitios = new Set<string>();
    let primero: string | undefined;
    let gana: boolean | undefined;
    while (!a.result) {
      jugador?.(a, set);
      a.tick();
      const vivos = a.bands().filter((b) => b.hp > 0 && !b.gone && !b.to);
      const enPelea = new Set(
        vivos
          .filter((b) =>
            a.defs().some((d) => d.awake && d.hp > 0 && !d.to && d.node === b.node && !d.balcon),
          )
          .map((b) => b.node),
      );
      for (const x of enPelea) {
        sitios.add(x);
        primero ??= x;
        z.pelea += 0.1;
        if (x === YARD) z.patio += 0.1;
        else if (x === vault) z.camara += 0.1;
        else z.paso += 0.1;
      }
      // La primera pelea se acaba cuando no quedan de unos o de otros en esa sala.
      if (primero && gana === undefined && !enPelea.has(primero))
        gana = !a.bands().some((b) => b.hp > 0 && !b.gone);
    }
    const r = a.result;
    z.n++;
    z[r.grade!]++;
    const caidos = r.fell.length;
    z.suelo += caidos;
    if (r.grade === 'repelido' && !caidos) z.limpio++;
    z.seg += a.t;
    z.salas += sitios.size;
    if (a.log.some((e) => e.kind === 'broke')) z.entran++;
    if (a.log.some((e) => e.kind === 'open')) z.abren++;
    if (r.recovered > 0) z.recuperado++;
    if (gana === undefined || gana === (r.grade === 'repelido')) z.primera++;
  }
  return z;
}

const p = (x: number, n: number) => `${Math.round((100 * x) / Math.max(1, n))}`.padStart(4);
function fila(nombre: string, z: Suma): void {
  console.log(
    [
      nombre.padEnd(46),
      `rep ${p(z.repelido, z.n)}%`,
      `algo ${p(z.algo, z.n)}%`,
      `saq ${p(z.saqueo, z.n)}%`,
      `limpio ${p(z.limpio, z.n)}%`,
      `suelo ${(z.suelo / z.n).toFixed(1)}`,
      `dura ${(z.seg / z.n).toFixed(0)}s`,
      `pelea ${(z.pelea / z.n).toFixed(0)}s`,
      `patio ${p(z.patio, z.pelea)}%`,
      `paso ${p(z.paso, z.pelea)}%`,
      `cámara ${p(z.camara, z.pelea)}%`,
      `salas ${(z.salas / z.n).toFixed(1)}`,
      `entran ${p(z.entran, z.n)}%`,
      `abren ${p(z.abren, z.n)}%`,
      `recup ${p(z.recuperado, z.n)}%`,
      `1.ª decide ${p(z.primera, z.n)}%`,
    ].join(' · '),
  );
}

const F = Number(process.argv[4]) || 56;

if (PARTE === 'fuerza')
  for (const f of [24, 32, 40, 48, 56, 64, 72, 80])
    fila(`nv8, 2 guardias, fuerza ${f}`, juega({ guardias: 2 }, f, undefined));

if (PARTE === 'defensa') {
  const caso = (nombre: string, c: Caso) => fila(nombre, juega(c, F, undefined));
  caso('sin guardias', {});
  caso('2 en la puerta', { guardias: 2 });
  caso('4 en la puerta (recibidor 3)', { guardias: 4, puerta: 3 });
  caso('2 en la cámara', { camara: 2 });
  caso('2 en la puerta, recibidor 3', { guardias: 2, puerta: 3 });
  caso('2 en la puerta, cámara 4', { guardias: 2, cofre: 4 });
  caso('2 en la puerta, empalizada 1', { guardias: 2, empal: 1 });
  caso('2 en la puerta, empalizada 3', { guardias: 2, empal: 3 });
  caso('sin guardias, recibidor 3 y cámara 4', { puerta: 3, cofre: 4 });
  caso('sin guardias, cámara junto a la puerta', { salas: CERCA });
  caso('2 en la puerta, cámara junto a la puerta', { guardias: 2, salas: CERCA });
}

if (PARTE === 'casas') {
  const caso = (nombre: string, c: Caso, f = F) => fila(nombre, juega(c, f, undefined));
  caso('pequeña, sin guardias, 3 en casa', { gente: 3 }, 40);
  caso('pequeña, 2 en la puerta, 3 en casa', { gente: 3, guardias: 2 }, 40);
  caso('grande, sin guardias, 6 en casa', { salas: GRANDE });
  caso('grande, 2 en la puerta, 6 en casa', { salas: GRANDE, guardias: 2 });
  caso('grande, 2 en la puerta, 3 en casa', { salas: GRANDE, guardias: 2, gente: 3 }, 40);
  caso('grande, sin guardias, puerta 1 y cámara 1', { salas: GRANDE, puerta: 1, cofre: 1 });
  caso('grande, sin guardias, puerta 3 y cámara 4', { salas: GRANDE, puerta: 3, cofre: 4 });
  caso('grande, 1 en la puerta y 2 en la cámara', { salas: GRANDE, guardias: 1, camara: 2 });
}

if (PARTE === 'bandas')
  ['Tuerto', 'Cuervo', 'Ratas', 'Compañía', 'Lobos', 'Mano Negra'].forEach((n, i) =>
    fila(n, juega({ guardias: 2 }, F, i)),
  );

if (PARTE === 'mando') {
  const vivos = (a: Assault) => a.bands().filter((b) => b.hp > 0 && !b.gone);
  const unaVez = (f: (a: Assault, set: AssaultSetup) => void): Jugador => {
    let visto: Assault | undefined;
    return (a, set) => {
      if (a !== visto) f(a, set);
      visto = a;
    };
  };
  const todosA = (sitio: (set: AssaultSetup) => string): Jugador =>
    unaVez((a, set) => {
      for (const d of a.defs()) a.order({ kind: 'move', who: d.id, to: sitio(set) });
    });
  /** Blanco para todos (se vuelve a encender «Auto»: elegir blanco lo apaga). */
  const blanco =
    (elige: (a: Assault) => string | undefined): Jugador =>
    (a) => {
      if (a.step % 10) return;
      const to = elige(a);
      if (!to) return;
      let hubo = false;
      for (const d of a.defs())
        if (d.hp > 0 && d.awake && d.target !== to && a.unit(to)?.node === d.node)
          hubo = a.order({ kind: 'target', who: d.id, to }) || hubo;
      if (hubo) a.order({ kind: 'auto', who: '', on: true });
    };
  const retira: Jugador = (a, set) => {
    if (a.step % 5) return;
    // Quien baja del 30 % se quita de en medio (a la primera sala fuera de la ruta).
    const lejos = [...set.graph.keys()].find(
      (x) => x !== OUT && x !== YARD && !set.route.includes(x),
    );
    if (!lejos) return;
    for (const d of a.defs())
      if (d.hp > 0 && d.awake && !d.to && d.hp / d.max < 0.3 && d.hold !== lejos)
        a.order({ kind: 'move', who: d.id, to: lejos });
  };
  const c: Caso = { guardias: 2 };
  const caso = (nombre: string, j?: Jugador) => fila(nombre, juega(c, F, undefined, j));
  caso('sin tocar nada');
  caso(
    'todos en el recibidor',
    todosA((s) => s.route[0]!),
  );
  caso(
    'todos en el salón',
    todosA((s) => s.route[1]!),
  );
  caso(
    'todos en la cámara',
    todosA((s) => s.route.at(-1)!),
  );
  caso(
    'todos en el patio',
    todosA(() => YARD),
  );
  caso(
    'todos a por el cabecilla',
    blanco((a) => vivos(a).find((b) => b.foe === 'cabecilla')?.id),
  );
  caso(
    'todos a por el más tocado',
    blanco((a) => vivos(a).sort((x, y) => x.hp - y.hp)[0]?.id),
  );
  caso('retirar a quien baja del 30 %', retira);
}

if (PARTE === 'salas') {
  // Tanteo: nuestros héroes esperan en una sala y les llegan los bandidos de cada «sala» de la
  // base, con la vida que les quede. (Con el motor de hoy, en el que solo se defiende: no hay ventaja de
  // quien asalta ni de quien guarda; sirve para la cuenta de salas y vida.)
  const G = new Map([
    [OUT, [{ to: YARD, dur: 1 }]],
    [
      YARD,
      [
        { to: OUT, dur: 1 },
        { to: 'sala', dur: 1 },
      ],
    ],
    ['sala', [{ to: YARD, dur: 1 }]],
  ]);
  const reparto: [string, number[][]][] = [
    ['los 6 juntos', [[0, 1, 2, 3, 4, 5]]],
    [
      '3 salas: 2, 2 y 2 (cabecilla al final)',
      [
        [4, 5],
        [2, 3],
        [0, 1],
      ],
    ],
    ['4 salas: 1, 1, 2 y 2', [[5], [4], [2, 3], [0, 1]]],
    ['5 salas: 1, 1, 1, 1 y 2', [[5], [4], [3], [2], [0, 1]]],
    [
      'suena la alarma en la 1.ª: 2 y 4',
      [
        [4, 5],
        [0, 1, 2, 3],
      ],
    ],
  ];
  for (const cura of [0, 0.12])
    for (const [nombre, salas] of reparto) {
      let toma = 0;
      let suelo = 0;
      let vida = 0;
      let seg = 0;
      const hasta = salas.map(() => 0);
      for (let k = 0; k < N; k++) {
        const s = casa(k, { guardias: 4, gente: 4, puerta: 3 });
        const set = assaultSetup(s, F, new Rng(`salas-${k}-${F}`), undefined, k % 6);
        // Todos despiertos y sin la ventaja de la guardia.
        let ds = set.defenders.map((d) => ({
          ...d,
          at: YARD,
          guard: true,
          hp: d.hp / 1.5,
          full: d.full! / 1.5,
        }));
        for (const d of ds) d.power -= 3;
        let bien = true;
        for (const [i, quien] of salas.entries()) {
          const bandits = quien.flatMap((x) => set.bandits[x] ?? []);
          if (!bandits.length) continue;
          const a = new Assault(
            {
              ...set,
              graph: G,
              route: ['sala'],
              defenders: ds,
              bandits,
              door: 0,
              lock: 0,
              arrive: 1,
              yard: 0,
            },
            `salas-${k}-${i}`,
          );
          const r = a.run();
          seg += a.t;
          if (r.grade !== 'repelido' || r.fell.length >= ds.length) {
            bien = false;
            suelo += ds.length;
            break;
          }
          hasta[i]!++;
          suelo += r.fell.length;
          ds = ds
            .filter((d) => !r.fell.includes(d.id))
            .map((d) => ({ ...d, hp: Math.min(d.full, d.full * ((r.hp?.[d.id] ?? 1) + cura)) }));
        }
        if (bien) {
          toma++;
          vida += ds.reduce((x, d) => x + d.hp / d.full, 0) / ds.length;
        }
      }
      console.log(
        `${nombre.padEnd(42)} · respiro ${Math.round(cura * 100)}% · toman la base ${p(toma, N)}% · en el suelo ${(suelo / N).toFixed(1)} · vida al ganar ${p(vida, toma)}% · dura ${(seg / N).toFixed(0)}s · pasan de cada sala ${hasta.map((x) => p(x, N)).join('')}`,
      );
    }
}
