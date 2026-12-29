import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATAQUES, RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../../core/clases';
import {
  COLOR_ESPECIAL,
  Duelo,
  Maquina,
  deClase,
  type Bando,
  type Elegido,
} from '../../core/duelo';
import { peleadorDe } from '../../core/duelo-aspecto';
import { STEP } from '../../core/fight';
import { CLASSES } from '../../core/generate';
import { setBeta } from '../../core/motor/beta';
import { ESCRITORIO } from './encuadre';
import { Visor } from './escena';
import type { MarchNow } from './marcha';
import { Guion, enPareja, type Script } from './replay';

const otro = (b: Bando): Bando => (b === 'a' ? 'b' : 'a');

/** El duelo contado desde los dos lados; `sigue` les pasa lo que haya de nuevo. */
function contado(d: Duelo) {
  const guion = (yo: Bando) => {
    const foes = d.bando(otro(yo));
    return new Guion(
      STEP,
      d.heroesDe[yo].map((h) => h.id),
      foes,
      foes.length,
      d.bando(yo).map((u) => u.row),
    );
  };
  const g = [guion('a'), guion('b')] as const;
  const [a, b] = enPareja(...g);
  let n = 0;
  const sigue = () => {
    for (; n < d.events.length; n++) for (const x of g) x.feed(d.events[n]!);
  };
  return { guion: { a, b } as Record<Bando, Script>, sigue };
}

/** La escena en `at`, con los de `yo` a la izquierda. */
const escena = (d: Duelo, guion: Record<Bando, Script>, yo: Bando, at: number): MarchNow => ({
  seed: 'duelo',
  terrain: 'bosque',
  crew: d.heroesDe[yo].map(peleadorDe),
  mode: 'fight',
  night: false,
  home: false,
  foe: 'bandido',
  wild: 0.5,
  hour: 13,
  weather: 'claro',
  day: 1,
  vivo: {
    script: guion[yo],
    at,
    entrada: 0,
    atras: [],
    filas: { paso: 19, movil: false },
    contra: { crew: d.heroesDe[otro(yo)].map(peleadorDe), script: guion[otro(yo)] },
  },
});

describe('un duelo en el visor', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('se ve igual desde los dos lados, en espejo, y pinta todo el cuadro', () => {
    const eq = (semilla: string, cs: Elegido['cls'][]) => ({ semilla, heroes: cs.map(deClase) });
    const d = new Duelo(
      'espejo',
      eq('ana', ['guerrero', 'mago', 'clerigo', 'explorador']),
      eq('leo', ['picaro', 'guerrero', 'explorador', 'mago']),
    );
    const maquinas = [new Maquina('a', 'x', 0.9), new Maquina('b', 'y', 0.9)];
    const { guion, sigue } = contado(d);
    const v = { a: new Visor(ESCRITORIO), b: new Visor(ESCRITORIO) };
    let vistos = 0;
    while (!d.fin && d.step < 700) {
      for (const m of maquinas) for (const o of m.piensa(d)) d.ordena(m.bando, o);
      d.tick();
      sigue();
      if (d.step % 5) continue;
      const at = d.step * STEP - 0.25;
      const px = v.a.frame(escena(d, guion, 'a', at), at);
      v.b.frame(escena(d, guion, 'b', at), at);
      expect(px.data.every((c) => c >>> 24 === 255)).toBe(true);
      const [de, en] = [v.a.cajas, v.b.cajas];
      for (const [x, y] of [
        [de.heroes, en.foes],
        [de.foes, en.heroes],
      ] as const) {
        expect(x).toHaveLength(4);
        x.forEach((c, i) => {
          expect(!c).toBe(!y[i]);
          if (!c) return;
          vistos++;
          // (Los redondeos, un píxel por cada tramo del viaje.)
          expect(Math.abs(c.x + y[i]!.x - ESCRITORIO.w)).toBeLessThanOrEqual(3);
          expect(c.feet).toBe(y[i]!.feet);
        });
      }
    }
    expect(vistos).toBeGreaterThan(200);
  });

  const todas = Object.keys(RESPUESTAS) as RespuestaId[];
  it.each(todas)('%s: su dibujo, a quién protege y contra quién, en los dos sentidos', (r) => {
    const color = RESPUESTAS[r].color;
    const suyos = (Object.keys(COLOR_ESPECIAL) as AtaqueId[]).filter(
      (a) => COLOR_ESPECIAL[a] === color,
    );
    const ataque = suyos.find((a) => ATAQUES[a].a === 'uno') ?? suyos[0]!;
    const lanza = CLASSES.find((c) => delArbol(c).ataques.includes(ataque))!;
    const para = CLASSES.find((c) => delArbol(c).respuestas.includes(r))!;
    for (const b of ['a', 'b'] as Bando[]) {
      const o = otro(b);
      const eqs = {
        [o]: { semilla: 'ana', heroes: [{ ...deClase(lanza), ataque }, deClase('mago')] },
        [b]: { semilla: 'leo', heroes: [{ ...deClase(para), respuesta: r }, deClase('mago')] },
      } as Record<Bando, { semilla: string; heroes: Elegido[] }>;
      const d = new Duelo('para', eqs.a, eqs.b);
      const { guion, sigue } = contado(d);
      for (let i = 0; i < 400 && !guion[b].heroes[0]!.reacciones; i++) {
        d.ordena(o, { kind: 'skill', who: `${o}0`, to: `${b}0` });
        if (d.choices(`${b}0`).respuesta?.para.includes(`${o}0`))
          d.ordena(b, { kind: 'respond', who: `${b}0`, to: `${o}0` });
        d.tick();
        sigue();
      }
      const [re] = guion[b].heroes[0]!.reacciones!;
      expect(re).toMatchObject({ id: r, foe: 0, al: 0 });
      expect(!!re!.magia).toBe(ataque === 'rayo' || ataque === 'lanza_luz');
      expect(guion[b].heroes[0]!.parados).toMatchObject([{ color, foe: 0 }]);
      // Al que se lo paran, se le corta lo que cargaba; los dos lados cuentan lo mismo.
      expect(guion[o].heroes[0]!.cargas!.at(-1)!.lost).toBe(re!.at);
      expect(guion[o].foes).toBe(guion[b].heroes);
      const v = new Visor(ESCRITORIO);
      for (const s of [-0.2, 0, 0.1, 0.5]) v.frame(escena(d, guion, 'a', re!.at + s), 5 + s);
    }
  });
});
