import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { reglasDeSerie } from '../core/clases';
import { Duelo, EQUIPO_SERIE, Maquina, type Equipo } from '../core/duelo';
import { conFichas } from '../core/duelo-ficha';
import { setBeta } from '../core/motor/beta';
import { leeGrupoDuelo, quienesSon, type GrupoDuelo } from './grupo';
import { Repeticion, practicaContra } from './partida';
import { enPie, leePelea, repasa, type Pelea } from './pelea-guardada';
import { Conductor, tacticasValidas } from './tacticas';

const equipo = (semilla: string): Equipo => ({
  semilla,
  heroes: conFichas(EQUIPO_SERIE, null, 10),
});
const GRUPO: GrupoDuelo = {
  equipo: equipo('bea'),
  tacticas: EQUIPO_SERIE.map((e) => reglasDeSerie(e.cls, e.ataque)),
};

describe('practicar contra el grupo de un amigo', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** Una pelea entera; `rinde`: en qué vuelta. */
  async function juega(rinde = Infinity) {
    const p = practicaContra('Ana', 'El grupo de Bea', 'v1', GRUPO);
    await vi.advanceTimersByTimeAsync(1);
    p.listo(equipo('ana'));
    await vi.advanceTimersByTimeAsync(1);
    expect(p.fase).toBe('pelea');
    const yo = new Maquina('a', 'manos');
    for (let i = 0; i < 4000 && p.fase === 'pelea'; i++) {
      await vi.advanceTimersByTimeAsync(50);
      p.mueve(performance.now());
      if (i === rinde) p.pide({ kind: 'rendir', who: '' });
      else if (i % 2 && p.duelo) for (const o of yo.piensa(p.duelo)) p.pide(o);
    }
    const d = p.duelo!;
    const pelea: Pelea = { ...p.montada!, o: p.ordenes, fin: [d.step, d.huella()] };
    p.sal();
    return { p, d, pelea };
  }

  it('es a una pelea, y guardada sale igual', async () => {
    const { p, d, pelea } = await juega();
    expect([p.fase === 'pelea', p.campeon]).toEqual([false, d.fin!.gana]);
    expect(pelea.o.some(([, de]) => de === 'b')).toBe(true);
    const leida = leePelea(JSON.stringify(pelea))!;
    const otra = repasa(leida)!;
    expect(otra.fin).toEqual(d.fin);
    expect(enPie(otra)).toBe(enPie(d));
    // Si no acaba como dice (otra versión del juego), no se enseña.
    expect(repasa({ ...leida, fin: [leida.fin[0], leida.fin[1] + 1] })).toBeNull();
    expect(repasa({ ...leida, o: [] })).toBeNull();
  });

  it('también si se rinde, y se vuelve a ver hasta el final', async () => {
    const { d, pelea } = await juega(300);
    expect(d.fin!.gana).toBe('b');
    expect(repasa(leePelea(JSON.stringify(pelea))!)?.fin).toEqual(d.fin);
    const r = new Repeticion(pelea, 'b', 'Bea', 'Ana');
    for (let i = 0; i < 4000 && r.fase === 'pelea'; i++) {
      await vi.advanceTimersByTimeAsync(50);
      r.mueve(performance.now());
    }
    expect([r.fase, r.duelo!.huella()]).toEqual(['fin', d.huella()]);
  });

  it('una pelea o un grupo que no valen no entran', () => {
    for (const x of ['', 'null', '{}', '[]', '{"a":1,"o":[]}']) {
      expect(leePelea(x)).toBeNull();
      expect(leeGrupoDuelo(x)).toBeNull();
    }
    expect(leeGrupoDuelo(JSON.stringify(GRUPO))).toEqual(GRUPO);
    expect(leeGrupoDuelo(JSON.stringify({ ...GRUPO, tacticas: [] }))).toBeNull();
    expect(tacticasValidas([{ usa: 'ataque', cuando: { si: 'nunca' } }])).toBeNull();
    expect(tacticasValidas([{ usa: 'ataque', cuando: { si: 'aliado_bajo', bajo: 7 } }])).toBeNull();
    expect(
      tacticasValidas([{ usa: 'respuesta', cuando: { si: 'intencion', mov: 'constructor' } }]),
    ).toBeNull();
  });

  it('es otro grupo si cambia alguien, no si sube de nivel', () => {
    const sube = { ...GRUPO, equipo: { semilla: 'x', heroes: conFichas(EQUIPO_SERIE, null, 15) } };
    expect(quienesSon(sube)).toBe(quienesSon(GRUPO));
    const cambia = { ...GRUPO.equipo, heroes: GRUPO.equipo.heroes.slice(0, 3) };
    expect(quienesSon({ ...GRUPO, equipo: cambia })).not.toBe(quienesSon(GRUPO));
  });

  it('cada héroe sigue sus tácticas', () => {
    const lanza = (tacticas: GrupoDuelo['tacticas']) => {
      const d = new Duelo('t', equipo('a'), equipo('b'), true);
      const c = new Conductor('b', 'c', tacticas);
      const el = new Maquina('a', 'manos');
      const usan = new Set<string>();
      for (let i = 0; i < 400 && !d.fin; i++) {
        for (const o of el.piensa(d)) d.ordena('a', o);
        for (const o of c.piensa(d)) {
          usan.add(`${o.kind}:${'who' in o ? o.who : ''}`);
          d.ordena('b', o);
        }
        d.tick();
      }
      return [...usan];
    };
    expect(lanza([[], [], [], []])).toEqual([]);
    const listo = [{ usa: 'ataque' as const, cuando: { si: 'listo' as const } }];
    expect(lanza([listo, [], [], []])).toEqual(['skill:b0']);
    expect(lanza(GRUPO.tacticas).some((x) => x.startsWith('respond:'))).toBe(true);
  });
});
