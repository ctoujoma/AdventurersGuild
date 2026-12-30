// Peleas de verdad (motor v2, Beta) para grabarlas: se juegan enteras y luego se pinta el trozo que se quiera.
import { readFileSync } from 'node:fs';
import { setBeta } from '../../../../src/core/motor/beta';
import { Combat } from '../../../../src/core/combat';
import {
  grupoMano,
  peleaPrueba,
  type HeroeMano,
  type Prueba,
  AGUANTE,
} from '../../../../src/core/campo';
import { parseSave } from '../../../../src/platform/storage';
import type { ExpWeather, GameState, Hero } from '../../../../src/core/model';
import { artesExp, atrasDe, bossNow, dollOf, mandaDe } from '../../../../src/ui/jefeVisor';
import { encuadre, type Encuadre } from '../../../../src/world/visor/encuadre';
import { Visor } from '../../../../src/world/visor/escena';
import { Guion } from '../../../../src/world/visor/replay';
import type { FoeArt } from '../../../../src/art/foes';
import type { PixelBuffer } from '../../../../src/art/pixel';
setBeta(true);

const saves = new Map<string, GameState>();
/** Una partida de PARTIDAS («dia-303»…). */
function partida(n: string): GameState {
  let s = saves.get(n);
  if (!s) saves.set(n, (s = parseSave(readFileSync(`${process.env.PARTIDAS}/${n}.json`, 'utf8'))!));
  return s;
}
export interface Spec {
  pelea: Prueba;
  mano?: HeroeMano[];
  /** Héroes de una partida guardada: [partida, ids]. */
  de?: [string, string[]];
  hora?: number;
  tiempo?: ExpWeather;
  seed: string;
  aguante?: 'nadie' | 'heroes' | 'todos';
  k?: number;
  /** Rasgos de cada uno (por orden). */
  rasgos?: string[][];
}
export interface Jugada {
  f: ReturnType<typeof peleaPrueba>;
  g: Guion;
  arts: FoeArt[];
  atras: boolean[];
  T: number;
  won: boolean;
  eventos: { t: number; s: string }[];
}
export function juega(sp: Spec, max = 90): Jugada {
  const s = sp.de ? partida(sp.de[0]) : null;
  const heroes: Hero[] = sp.de
    ? sp.de[1].map((id) => {
        const h = structuredClone(s!.heroes.find((x) => x.id === id)!);
        h.status = 'ok';
        delete h.hp;
        return h;
      })
    : grupoMano(sp.mano!);
  sp.rasgos?.forEach((r, i) => {
    if (heroes[i]) Object.assign(heroes[i], { traits: r });
  });
  const f = peleaPrueba(sp.pelea, heroes, s, sp.seed);
  if (sp.hora !== undefined) f.hora = sp.hora;
  if (sp.tiempo) {
    f.tiempo = sp.tiempo;
    if (f.exp) f.exp.weather = sp.tiempo;
  }
  if (sp.aguante && sp.aguante !== 'nadie')
    for (const u of f.sim!.setup.units)
      if (sp.aguante === 'todos' || u.side === 'h') {
        u.max *= sp.k ?? AGUANTE;
        u.hp *= sp.k ?? AGUANTE;
      }
  const c = new Combat(f.sim!.setup);
  const ids = f.heroes.map((h) => h.id);
  const exp = f.exp ? artesExp(s ?? ({ heroes: [], day: 3, clock: 0 } as never), f) : null;
  const arts: FoeArt[] = [];
  const atras: boolean[] = [];
  const vez = !!f.sim!.setup.revancha;
  const add = (u: never) => {
    arts.push(exp ? exp(u) : dollOf(f.boss, u, vez));
    atras.push(atrasDe(u));
  };
  for (const u of c.foes()) add(u as never);
  const g = new Guion(
    0.1,
    ids,
    c.foes(),
    arts.length,
    ids.map((h) => c.unit(h)?.row),
  );
  const ev: Jugada['eventos'] = [];
  const nom = (id: string) => c.unit(id)?.name ?? id;
  let n = 0;
  while (!c.result && c.t < max) {
    c.tick();
    for (; n < c.events.length; n++) {
      const e = c.events[n]! as never as Record<string, unknown> & { kind: string; step: number };
      if (e.kind === 'summon' && e.nuevo) add(c.unit(e.to as string) as never);
      g.feed(e as never);
      if (e.kind === 'summon' && e.nuevo) g.rowOf(e.to as string, c.unit(e.to as string)?.row);
      const t = e.step * 0.1;
      const q = Object.entries(e)
        .filter(([k]) => !['kind', 'step'].includes(k))
        .map(
          ([k, v]) =>
            `${k}=${typeof v === 'string' && c.unit(v) ? nom(v).split(' ')[0] : typeof v === 'number' ? Math.round(v * 10) / 10 : typeof v === 'object' ? JSON.stringify(v) : v}`,
        )
        .join(' ');
      ev.push({ t, s: `${e.kind} ${q}` });
    }
    g.poll(c.units, c.t);
  }
  const T = c.result ? c.result.steps * 0.1 : c.t;
  if (c.result) g.end(c.result.won, T);
  return { f, g, arts, atras, T, won: !!c.result?.won, eventos: ev };
}
export class Camara {
  v: Visor;
  base: ReturnType<typeof bossNow>;
  constructor(
    readonly j: Jugada,
    readonly e: Encuadre,
    readonly o: { paso?: number; luna?: boolean; extra?: object; entrada?: number } = {},
  ) {
    this.v = new Visor(e);
    this.base = bossNow({ heroes: [], day: 3, clock: 0 } as never, j.f, false);
    if (o.luna) this.base.luna = true;
    if (o.extra) Object.assign(this.base, o.extra);
  }
  /** `at`: segundo de la pelea; `reloj`: segundos de verdad (nubes, agua, llamas…). */
  cuadro(at: number, reloj = at + 60, fuerza?: object): PixelBuffer {
    const { j } = this;
    const m = {
      ...this.base,
      foes: j.arts,
      vivo: {
        script: j.g.script,
        at,
        entrada: this.o.entrada ?? 2.6,
        ...mandaDe(j.f),
        atras: j.atras,
        filas: { paso: this.o.paso ?? 19, movil: false },
        ...(at >= j.T ? { fin: { won: j.won, at: j.T } } : {}),
      },
    };
    return this.v.frame(m as never, reloj, { travel: Math.min(0, at) * 16, ...fuerza } as never);
  }
}
export { encuadre };
