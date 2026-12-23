/** R3 4d-1b: lo que la sala del árbol lee y escribe (umbrales, alcanzado, investigar, maestría). */
import { describe, expect, it } from 'vitest';
import {
  ARBOLES,
  alcanza,
  alcanzadoDe,
  investiga,
  investigable,
  llegado,
  nodo,
  puede,
  vista,
  type ArbolState,
  type Nodo,
} from './arboles';
import { kitDe, limpiaKit } from './clases';
import { newGame, reduce } from './game';
import { generateHero } from './generate';
import { Rng } from './rng';

const VACIO: ArbolState = { investigado: {}, pergaminos: [] };
const n = (id: string) => nodo(id) as Nodo;

describe('umbrales: ver, investigar, llevar', () => {
  it('el gremio ve un nodo cuando un héroe de la clase ha llegado a su nivel', () => {
    const escudazo = n('escudazo'); // nivel 8, muralla
    expect(llegado(escudazo, VACIO)).toBe(false);
    expect(vista(escudazo, { ...VACIO, alcanzado: { guerrero: 7 } })).toBe(false);
    expect(vista(escudazo, { ...VACIO, alcanzado: { guerrero: 8 } })).toBe(true);
    // Otra clase no cuenta.
    expect(vista(escudazo, { ...VACIO, alcanzado: { mago: 15 } })).toBe(false);
    // El nodo inicial, siempre.
    expect(vista(n('golpe_brutal'), VACIO)).toBe(true);
  });

  it('se investiga si se ve y no está; el nodo inicial no se investiga', () => {
    const st: ArbolState = { ...VACIO, alcanzado: { guerrero: 8 } };
    expect(investigable(n('escudazo'), st)).toBe(true);
    expect(investigable(n('desviar'), st)).toBe(false); // nivel 12
    expect(investigable(n('golpe_brutal'), st)).toBe(false);
    const st2 = investiga(st, 'escudazo');
    expect(st2.investigado.guerrero).toEqual(['escudazo']);
    expect(investigable(n('escudazo'), st2)).toBe(false);
    expect(investiga(st2, 'escudazo')).toBe(st2);
    expect(investiga(st2, 'no_existe')).toBe(st2);
  });

  it('investigado y visto, solo lo lleva quien tiene el nivel (y la rama)', () => {
    const st = investiga({ ...VACIO, alcanzado: { guerrero: 12 } }, 'escudazo');
    expect(puede(n('escudazo'), { cls: 'guerrero', lvl: 12, rama: 'muralla' }, st)).toBe(true);
    expect(puede(n('escudazo'), { cls: 'guerrero', lvl: 7, rama: 'muralla' }, st)).toBe(false);
    expect(puede(n('escudazo'), { cls: 'guerrero', lvl: 12, rama: 'rompedor' }, st)).toBe(false);
  });

  it('varios nodos por umbral: todos se ven a la vez', () => {
    const doce = ARBOLES.guerrero.filter((x) => x.rama === 'muralla' && x.nivel === 12);
    expect(doce.length).toBeGreaterThan(1);
    const st: ArbolState = { ...VACIO, alcanzado: { guerrero: 12 } };
    expect(doce.every((x) => vista(x, st) && investigable(x, st))).toBe(true);
  });
});

describe('alcanzado', () => {
  it('sube con los héroes y no baja', () => {
    const st = alcanza(undefined, [
      { cls: 'guerrero', lvl: 6 },
      { cls: 'guerrero', lvl: 9 },
      { cls: 'mago', lvl: 3 },
    ]);
    expect(st?.alcanzado).toEqual({ guerrero: 9, mago: 3 });
    // Sin el de nivel 9 (se fue), sigue en 9: el mismo estado.
    expect(alcanza(st, [{ cls: 'guerrero', lvl: 6 }])).toBe(st);
    expect(alcanzadoDe('guerrero', alcanza(st, [{ cls: 'guerrero', lvl: 11 }]))).toBe(11);
    expect(alcanza(undefined, [])).toBeUndefined();
  });

  it('la partida lo apunta tras cada acción', () => {
    let s = newGame('arbol');
    const h = generateHero(new Rng('4d1b'), 'h-arbol', { rank: 1, tab: 2, cls: 'picaro' });
    h.lvl = 8;
    s = { ...s, heroes: [...s.heroes, h] };
    s = reduce(s, { type: 'renameHero', id: h.id, name: 'Rata' });
    expect(alcanzadoDe('picaro', s.arbol)).toBe(8);
    // Si se va, lo visto sigue visto.
    s = reduce({ ...s, heroes: s.heroes.filter((x) => x.id !== h.id) }, { type: 'tip', id: 'x' });
    expect(alcanzadoDe('picaro', s.arbol)).toBe(8);
  });
});

describe('maestría de arma (reservada)', () => {
  it('sin nodos: el kit no la guarda', () => {
    expect(kitDe('guerrero', 15, { maestria: 'espada' }, VACIO).maestria).toBeUndefined();
    expect(limpiaKit({ cls: 'guerrero', lvl: 15 }, { maestria: 'espada' }, VACIO)).toBeUndefined();
  });
});
