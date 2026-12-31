import { describe, expect, it } from 'vitest';
import { buildCapas, stripLen } from './capas';
import { ESCRITORIO, MOVIL, encuadre } from './encuadre';
import { cubierto } from './cielo';
import { Visor } from './escena';
import { fightSpan, foesOf } from './gente';
import type { MarchNow } from './marcha';
import { biomaOf } from './bioma';
import { sucesoFocus } from './sucesos';
import { EXP_EVENTS } from '../../data/expEvents';

const crew: MarchNow['crew'] = [
  { id: 'a', name: 'A', seed: 'a-1', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'B', seed: 'b-2', cls: 'explorador', sex: 'm', fate: 'herido' },
];
const base: MarchNow = {
  seed: 'prueba',
  terrain: 'bosque',
  crew,
  mode: 'walk',
  night: false,
  home: false,
  foe: 'bestia',
  wild: 0.4,
  hour: 12,
  weather: 'claro',
  day: 1,
};

describe('visor de las expediciones', () => {
  it('pinta todo el cuadro, sin huecos, en cada momento y encuadre', () => {
    const cases: Partial<MarchNow>[] = [
      { mode: 'walk', wild: 0 },
      { mode: 'walk', wild: 1, hour: 18.5, home: true },
      { mode: 'fight', foe: 'bandido' },
      { mode: 'camp', hour: 23, wild: 0.9 },
      { mode: 'camp', hour: 6, weather: 'niebla' },
      { mode: 'walk', weather: 'lluvia' },
    ];
    for (const enc of [MOVIL, ESCRITORIO, encuadre(200, 120, 0.5, 0.66)])
      for (const c of cases) {
        const v = new Visor(enc);
        const m = { ...base, ...c };
        v.frame(m, 0);
        const b = v.frame(m, 1.3);
        expect(b.w).toBe(enc.w);
        expect(b.data.every((px) => px >>> 24 === 255)).toBe(true);
      }
  });

  it('con un espectro delante el cielo se nubla poco a poco', () => {
    const rival = { heading: 'ruinas' as const, idx: 5, guardian: false };
    const m: MarchNow = { ...base, terrain: 'ruina', mode: 'fight', rival };
    const claro = new Visor(MOVIL).luz(m, {}, true).clima.cloud;
    expect(new Visor(MOVIL).luz(m).clima.cloud).toBeGreaterThan(0.9);
    expect(new Visor(MOVIL).luz({ ...m, rival: { ...rival, idx: 0 } }).clima.cloud).toBe(claro);
    // El primer fotograma, el cielo de antes; luego cambia sin saltos.
    const v = new Visor(MOVIL);
    const sin = new Visor(MOVIL);
    const cielo = (b: { data: Uint32Array }) => [...b.data.slice(0, 40)];
    const uno = cielo(v.frame(m, 0));
    expect(uno).toEqual(cielo(sin.frame({ ...m, rival: { ...rival, idx: 0 } }, 0)));
    for (let t = 0.1; t < 8; t += 0.1) v.frame(m, t);
    expect(cielo(v.frame(m, 8))).not.toEqual(uno);
  });

  it('con lluvia los nubarrones tapan el cielo; despejado, no hay', () => {
    expect(cubierto(new Visor(MOVIL).luz(base).clima)).toBe(0);
    expect(cubierto(new Visor(MOVIL).luz({ ...base, weather: 'lluvia' }).clima)).toBe(1);
  });

  it('cada rumbo tiene su paisaje y su tiempo, sin huecos', () => {
    const rumbos: [MarchNow['terrain'], MarchNow['weather'][]][] = [
      ['monte', ['nieve', 'viento']],
      ['pantano', ['niebla', 'lluvia']],
      ['ruina', ['polvo', 'tormenta']],
    ];
    const bosque = new Visor(MOVIL).frame(base, 2, { travel: 120 }).data.slice();
    for (const [terrain, ws] of rumbos)
      for (const weather of ['claro', ...ws] as MarchNow['weather'][])
        for (const wild of [0, 0.6, 1]) {
          const m = { ...base, terrain, weather, wild };
          const v = new Visor(MOVIL);
          v.frame(m, 0);
          const b = v.frame(m, 2, { travel: 120 });
          expect(b.data.every((px) => px >>> 24 === 255)).toBe(true);
          if (weather === 'claro' && wild === 0.6)
            expect(Buffer.from(b.data.buffer).equals(Buffer.from(bosque.buffer))).toBe(false);
        }
    // Las capas empalman también en los rumbos nuevos.
    for (const t of ['monte', 'pantano', 'ruina'] as const)
      for (const c of buildCapas(MOVIL, 0.5, 3, biomaOf(t).paisaje))
        expect(c.t.w).toBe(stripLen(MOVIL.w));
  });

  it('un visor nuevo a media pelea sigue por donde iba (`fightU`), no la empieza de cero', () => {
    // El repetido cambia de visor cuando cambia el hueco (al salir el cartel del final): con
    // `fightU`, el nuevo ve caídos a los que ya cayeron (antes reaparecían y caían otra vez).
    const m: MarchNow = { ...base, mode: 'fight', foe: 'bandido', won: true, pace: 1 };
    const span = fightSpan(m);
    const at = span - 0.1;
    const visto = new Visor(MOVIL);
    for (let t = 0; t <= at; t += 0.25) visto.frame(m, t);
    visto.frame(m, at);
    const caidos = visto.cajas.foes.filter((c) => c === null).length;
    expect(caidos).toBeGreaterThan(0);
    const nuevo = new Visor(MOVIL);
    nuevo.frame({ ...m, fightU: at / span }, at);
    expect(nuevo.cajas.foes.filter((c) => c === null).length).toBe(caidos);
  });

  it('la emboscada: un muñeco por unidad de la pelea (no los de siempre)', () => {
    const lobos = (n: number) =>
      ({
        units: Array.from({ length: n }, (_, i) => ({ id: `l${i}`, side: 'e', kind: 'rival' })),
      }) as unknown as NonNullable<MarchNow['sim']>;
    const rival = { heading: 'bosque' as const, idx: 0, guardian: false };
    expect(foesOf({ ...base, mode: 'fight', rival }).length).toBe(3);
    expect(foesOf({ ...base, mode: 'fight', rival, sim: lobos(5) }).length).toBe(5);
  });

  it('es determinista: lo mismo al mismo tiempo', () => {
    const a = new Visor(MOVIL).frame(base, 2, { travel: 120 }).data.slice();
    const b = new Visor(MOVIL).frame(base, 2, { travel: 120 }).data;
    expect(Buffer.from(a.buffer).equals(Buffer.from(b.buffer))).toBe(true);
  });

  it('las tiras empalman y lo salvaje cambia el paisaje poco a poco', () => {
    const L = stripLen(MOVIL.w);
    const capas = buildCapas(MOVIL, 0.5, 3);
    for (const c of capas) expect(c.t.w).toBe(L);
    // Un poco más de lejanía cambia poco; mucha, mucho.
    const diff = (w1: number, w2: number) => {
      const a = buildCapas(MOVIL, w1, 3).find((c) => c.id === 'cerca')!.t.d;
      const b = buildCapas(MOVIL, w2, 3).find((c) => c.id === 'cerca')!.t.d;
      let n = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
      return n / a.length;
    };
    expect(diff(0.5, 0.54)).toBeLessThan(diff(0, 1));
  });

  it('pinta deprisa (precalcula las capas)', () => {
    const v = new Visor(ESCRITORIO);
    v.frame(base, 0);
    const t0 = performance.now();
    for (let k = 1; k <= 24; k++) v.frame(base, k / 12);
    // Holgado: en un móvil va unas veces más lento que aquí.
    expect((performance.now() - t0) / 24).toBeLessThan(40);
  });

  it('la carta encuentra en el cuadro lo que pide cada decisión, de ida y de vuelta', () => {
    for (const home of [false, true])
      for (const kind of Object.keys(EXP_EVENTS) as (keyof typeof EXP_EVENTS)[]) {
        const m: MarchNow = { ...base, mode: 'wait', home, event: { kind, foe: 0 } };
        const at = sucesoFocus(ESCRITORIO, m);
        expect(at, kind).not.toBeNull();
        expect(at!.x).toBeGreaterThan(0);
        expect(at!.x).toBeLessThan(ESCRITORIO.w);
        expect(at!.y).toBeGreaterThan(0);
        expect(at!.y).toBeLessThan(ESCRITORIO.h);
      }
    expect(sucesoFocus(ESCRITORIO, { ...base, mode: 'walk' })).toBeNull();
  });
});
