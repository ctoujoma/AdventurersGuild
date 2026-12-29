import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Combat, MAX_TIME, STEP, foeUnits, heroUnit, setupCombat } from '../core/combat';
import { fightRoster } from '../core/chains';
import { newGame } from '../core/game';
import { setBeta } from '../core/motor/beta';
import type { BossFight } from '../core/model';
import { BOSSES, type BossKind } from '../data/bosses';
import { encuadreHueco } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { Guion } from '../world/visor/replay';
import { GAP, bulto, coloca, foeFrame } from '../world/visor/gente';
import { AUMENTO } from '../world/visor/encuadre';
import { aumentoQueCabe } from './lienzo';
import { stubScript } from '../world/visor/replay';
import { alpha } from '../art/pixel';
import { atrasDe, bossNow, dollOf, fichaBarra, nombreDe, recorteCara } from './jefeVisor';

const PLACE: Record<BossKind, string> = {
  bestia: 'el vado',
  ahogado: 'la laguna Negra',
  sierpe: 'la cueva de la Sierpe',
  jabali: 'la loma de Ceniza',
  reina: 'la cripta de la Reina',
  dragona: 'la Corona Blanca',
  archivero: 'la torre caída',
};

describe('los jefes pelean en el visor (T3.4)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('cada jefe, de la entrada al final, en escritorio y en el móvil', { timeout: 60000 }, () => {
    for (const boss of Object.keys(BOSSES) as BossKind[]) {
      const s = newGame(`v-${boss}`);
      const heroes = s.heroes.map((h) => heroUnit(h));
      const setup = setupCombat(`v-${boss}`, boss, heroes, foeUnits(boss, 3, heroes.length));
      const fight: BossFight = {
        boss,
        place: PLACE[boss],
        won: false,
        heroes: fightRoster(s.heroes),
        sim: { setup, orders: [] },
      };
      for (const wide of [true, false]) {
        const c = new Combat(setup, [], true);
        const arts = c.foes().map((u) => dollOf(boss, u));
        const atras = c.foes().map(atrasDe);
        const g = new Guion(
          STEP,
          fight.heroes.map((h) => h.id),
          c.foes(),
          c.foes().length,
        );
        const base = bossNow(s, fight, false);
        const v = new Visor(encuadreHueco(wide ? 1280 : 420, wide ? 540 : 620, wide ? 5 : 3, wide));
        let seen = 0;
        let ended = false;
        for (let at = -2.6; at < MAX_TIME + 6; at += 0.25) {
          while (!c.result && c.t < at + 0.4) {
            c.tick();
            for (; seen < c.events.length; seen++) {
              const e = c.events[seen]!;
              if (e.kind === 'summon' && e.nuevo) {
                const u = c.unit(e.to)!;
                arts.push(dollOf(boss, u));
                atras.push(atrasDe(u));
              }
              g.feed(e);
            }
            g.poll(c.units, c.t);
          }
          const T = c.result ? c.result.steps * STEP : Infinity;
          if (c.result && !ended) ended = !!g.end(c.result.won, T);
          const b = v.frame(
            {
              ...base,
              foes: arts,
              vivo: {
                script: g.script,
                at,
                entrada: 2.6,
                jefe: boss,
                atras,
                ...(at >= T ? { fin: { won: c.result!.won, at: T } } : {}),
              },
            },
            10 + at,
            { travel: Math.min(0, at) * 16 },
          );
          expect(b.w).toBeGreaterThan(0);
          if (at > T + 5) break;
        }
        expect(c.result).not.toBeNull();
        // Un muñeco por enemigo y cada uno con su caja mientras está en pie.
        expect(arts.length).toBe(c.foes().length);
      }
    }
  });

  it('la Reina va detrás de sus esqueletos; los esbirros, delante', () => {
    const r = foeUnits('reina', 3, 3);
    expect(r.map(atrasDe)).toEqual([true, false, false, false]);
    expect(
      foeUnits('ahogado', 3, 3)
        .map(atrasDe)
        .every((x) => !x),
    ).toBe(true);
  });

  it('la hora (J5): vista al llegar el aviso, la del juego; resuelta sola, de noche con más luna', () => {
    const s = newGame('hora');
    const f: BossFight = {
      boss: 'dragona',
      place: 'la Corona Blanca',
      won: true,
      heroes: fightRoster(s.heroes),
    };
    const sola = bossNow(s, f, false);
    expect(sola.luna).toBe(true);
    expect(sola.night).toBe(true);
    expect(sola.weather).toBe('nieve');
    const vista = bossNow({ ...s, clock: 0 }, { ...f, clock: 0 }, false);
    expect(vista.luna).toBeUndefined();
    expect(vista.night).toBe(false);
    expect(bossNow(s, { ...f, boss: 'bestia', place: 'el vado' }, false).lugar).toBe('vado');
  });

  it('la ficha de cada enemigo es su cabeza, no un cuadro vacío', () => {
    for (const boss of Object.keys(BOSSES) as BossKind[])
      for (const u of [
        { id: 'jefe', kind: 'jefe' as const },
        { id: 'esbirro-0', kind: 'esbirro' as const },
      ]) {
        const art = dollOf(boss, u);
        const img = foeFrame(art, 'idle', 0, 0);
        const r = recorteCara(img, art.big)!;
        let full = 0;
        for (let y = r.y; y < r.y + r.h; y++)
          for (let x = r.x; x < r.x + r.w; x++) if (alpha(img.get(x, y))) full++;
        expect(full / (r.w * r.h), `${boss} ${u.kind}`).toBeGreaterThan(0.2);
      }
  });

  it('los esbirros, en la barra, con el nombre de su clase', () => {
    const esb = { kind: 'esbirro' as const, name: 'Esbirro' };
    expect(nombreDe({ ...esb, foe: 'esbirro_esqueleto' })).toBe('Esqueleto');
    expect(nombreDe({ ...esb, foe: 'esbirro_lobo_gris' })).toBe('Lobo gris');
    expect(nombreDe(esb, 'ahogado')).toBe('Ahogado');
    expect(nombreDe(esb)).toBe('Esbirro');
    expect(nombreDe({ kind: 'jefe', name: 'La Reina' }, 'esqueleto')).toBe('La Reina');
  });

  it('la cámara se aleja hasta que caben todos en su sitio (nada se aprieta)', () => {
    const vistos: string[] = [];
    for (const boss of Object.keys(BOSSES) as BossKind[]) {
      const s = newGame(`k-${boss}`);
      const fight: BossFight = {
        boss,
        place: PLACE[boss],
        won: false,
        heroes: fightRoster(s.heroes),
      };
      const units = foeUnits(boss, 3, 4);
      // Con dos más invocados (lo más que se junta en pantalla).
      const extra = [...units, ...units.filter((u) => u.kind === 'esbirro').slice(0, 2)];
      for (const us of [units, extra]) {
        const arts = us.map((u) => dollOf(boss, u));
        const atras = us.map(atrasDe);
        const m = {
          ...bossNow(s, fight, false),
          foes: arts,
          vivo: { script: stubScript(4, arts.length, true, 1), at: 0, entrada: 2.6, atras },
        };
        for (const [W, H, wide] of [
          [1280, 540, true],
          [420, 620, false],
          [360, 560, false],
        ] as const) {
          const ks = wide ? AUMENTO.jefe : AUMENTO.movil;
          const k = aumentoQueCabe(ks, W, H, wide, (e) => coloca(e, m, arts, 4).cabe);
          const e = encuadreHueco(W, H, k, wide);
          const pos = coloca(e, m, arts, 4);
          expect(pos.cabe, `${boss} ${us.length} ${W}x${H} ×${k}`).toBe(true);
          // Ninguno se sale y el grupo tampoco.
          arts.forEach((f, j) => {
            expect(pos.xs[j]! + bulto(f).espalda).toBeLessThanOrEqual(e.w - 2);
          });
          expect(pos.lead - 3 * (GAP + 2) - 7).toBeGreaterThanOrEqual(0);
          vistos.push(`${boss}${us.length}:${W}:${k}`);
        }
      }
    }
    // Con el jefe solo, en escritorio de cerca (×5).
    expect(vistos).toContain('bestia1:1280:5');
  });

  it('la barra: grande solo un jefe suelto; en manada, pequeños y cada uno con su nombre', () => {
    const lobo = { kind: 'jefe', foe: 'lobos', name: 'x' } as const;
    const acecha = { ...lobo, foe: 'lobo_acechador' } as const;
    expect(fichaBarra(lobo, 1, 'La bestia')).toEqual({ name: 'La bestia', big: true });
    expect(fichaBarra(lobo, 3, 'Una manada')).toEqual({ name: 'Lobo', big: false });
    expect(fichaBarra(acecha, 3, 'Una manada').name).toBe('Acechador');
  });
});
